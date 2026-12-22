import { AudioFrameData, StudioPatch } from '../types';
import { seededHash2 } from '../utils/prng';
import { sampleNoiseLut } from './noise';
import { BarcodeSlice, HEX_CHARS, VisualPalette } from './types';

export interface BarcodeDrawCtx {
  ctx: CanvasRenderingContext2D;
  mx: number;
  my: number;
  w: number;
  h: number;
  frame: AudioFrameData;
  patch: StudioPatch;
  slices: BarcodeSlice[];
  noiseLut: Float32Array;
  phase: number;
  horizontalShake: number;
  seedOffset: number;
  pal: VisualPalette;
  density: number;
  s: number;
  complexity: number;
  fullBleedMode: boolean;
  currentStep: number;
}

/**
 * Single-pass batched audio-reactive barcode matrix:
 * Uses only 3 Path2D flushes total (fg / inverted-bg / red) instead of per-slice flushes,
 * eliminating GC & GPU stalls at 4K 60fps while keeping strictly #000 / #FFF / #F00 pixels.
 */
export function drawBarcodeMatrix(args: BarcodeDrawCtx): void {
  const {
    ctx,
    mx,
    my,
    w,
    h,
    frame,
    patch,
    slices,
    noiseLut,
    phase,
    horizontalShake,
    seedOffset,
    pal,
    density,
    s,
    complexity,
    fullBleedMode,
    currentStep,
  } = args;

  const activeSlices = Math.max(10, Math.floor(slices.length * (0.52 + complexity * 0.48)));
  const shakePx = horizontalShake * 18 * s;
  const resScale = Math.max(1, s * (fullBleedMode ? 1.25 : 1.55));

  const fgPath = new Path2D();
  const invPath = new Path2D();
  const redPath = new Path2D();
  const rulePath = new Path2D();
  let hasInv = false;
  let hasRed = false;

  // Hot full-width bands first
  for (let i = 0; i < activeSlices; i++) {
    const slice = slices[i];
    const binEnergy = frame.spectrum[slice.bandBin] / 255;
    const tierPulse =
      slice.tier === 'sub'
        ? frame.subPulse
        : slice.tier === 'mid'
        ? frame.clickPulse + frame.noisePulse * 0.6
        : frame.tonePulse + frame.highEnergy + frame.bytePulse * 0.7;

    const y = my + slice.yFrac * h;
    const sh = Math.max(2, slice.hFrac * h);
    const isBandHot = binEnergy > 0.56 || tierPulse > 0.66;
    const sliceFillBand =
      fullBleedMode && isBandHot && slice.invertBias > 0.76 - complexity * 0.22;

    if (sliceFillBand) {
      if (binEnergy > 0.82 && slice.tier === 'sub') {
        redPath.rect(mx, y, w, Math.max(1, sh - 1));
        hasRed = true;
      } else {
        fgPath.rect(mx, y, w, Math.max(1, sh - 1));
      }
    }

    const basePitch =
      slice.tier === 'sub'
        ? 16 - density * 5
        : slice.tier === 'mid'
        ? 11 - density * 4
        : 8 - density * 2.5;
    const stripStep = Math.max(
      4,
      basePitch * resScale * (1 - Math.min(0.24, binEnergy * 0.2))
    );
    const cols = complexity > 0.35 ? slice.subColumns : 1;
    const trackW = w / cols;

    for (let colIdx = 0; colIdx < cols; colIdx++) {
      const tx = mx + colIdx * trackW;
      const dir = colIdx % 2 === 0 ? 1 : -1;
      const jitter = dir * shakePx * (tierPulse * 0.8);
      const phaseOffset =
        phase * slice.speed * dir +
        binEnergy * (tierPulse + 0.45) * 18 * dir +
        frame.zeroCrossingRate * 8 * dir +
        colIdx * 37;

      // In composite mode keep sparser structural bars so central scope stays razor-clear
      const modeBias = fullBleedMode ? 0 : 0.14;
      const dynamicThresh =
        slice.threshold +
        modeBias -
        binEnergy * 0.28 -
        tierPulse * 0.13 -
        frame.noisePulse * 0.08 -
        frame.spectralCentroid * 0.05;

      const barHFull = Math.max(1, sh - 1);
      for (let lx = 0; lx < trackW; lx += stripStep) {
        const nx = (lx / trackW) * slice.scaleX + phaseOffset;
        const n = sampleNoiseLut(noiseLut, nx, slice.seedRow + colIdx);
        if (n <= dynamicThresh) continue;

        const strong = n > dynamicThresh + 0.15;
        const barW = strong ? stripStep * (0.78 + binEnergy * 0.22) : stripStep * 0.44;
        const drawX = Math.max(mx, Math.min(mx + w - barW, tx + lx + jitter));

        if (sliceFillBand) {
          if (strong) {
            invPath.rect(drawX, y, barW, barHFull);
            hasInv = true;
          }
        } else if (
          strong &&
          (binEnergy > 0.78 || (slice.tier === 'high' && frame.bytePulse > 0.38))
        ) {
          redPath.rect(drawX, y, barW, barHFull);
          hasRed = true;
        } else if (strong) {
          fgPath.rect(drawX, y, barW, barHFull);
        } else {
          const bh = Math.max(1, barHFull * (0.35 + binEnergy * 0.55));
          fgPath.rect(drawX, y + (sh - bh) * 0.5, Math.max(1, barW * 0.55), bh);
        }
      }
    }

    if (isBandHot || i % 2 === 0) {
      rulePath.rect(mx, Math.round(y), w, Math.max(1, Math.round(s * 0.75)));
    }
  }

  // Only 3–4 GPU flushes for the entire matrix
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(fgPath);
  if (hasRed) {
    ctx.fillStyle = pal.accent;
    ctx.fill(redPath);
  }
  if (hasInv) {
    ctx.fillStyle = pal.bg;
    ctx.fill(invPath);
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(rulePath);

  // Audio-reactive horizontal scanline flecks
  if ((frame.noisePulse > 0.38 || frame.clickPulse > 0.52) && complexity > 0.45) {
    const specks = Math.round(8 + complexity * 18);
    ctx.fillStyle = frame.noisePulse > 0.62 ? pal.accent : pal.fgHigh;
    const spH = Math.max(1, Math.round(s * 1.4));
    for (let sp = 0; sp < specks; sp++) {
      const sx = mx + seededHash2(sp, Math.floor(phase * 22), seedOffset) * w;
      const sy = my + seededHash2(sp + 9, Math.floor(phase * 13), seedOffset + 4) * h;
      ctx.fillRect(sx, sy, Math.max(4, (6 + frame.noisePulse * 28) * s), spH);
    }
  }

  // Vertical & horizontal precision scan cursors
  const cursorCount = complexity > 0.55 ? 3 : 1;
  for (let c = 0; c < cursorCount; c++) {
    const speed = c === 0 ? 0.24 : c === 1 ? -0.41 : 0.72;
    const cx = mx + ((((phase * speed + frame.spectralCentroid * c * 0.3) % 1) + 1) % 1) * w;
    ctx.fillStyle = c === 0 || frame.clickPulse > 0.45 ? pal.accent : pal.fgHigh;
    ctx.fillRect(cx, my, Math.max(1, Math.round((c === 0 ? 2 + frame.clickPulse * 3 : 1) * s)), h);
  }

  const cursorY = my + (((phase * 0.14 + frame.spectralCentroid * 0.45) % 1) * h);
  ctx.fillStyle = frame.tonePulse > 0.42 ? pal.accent : pal.fgHigh;
  ctx.fillRect(mx, cursorY, w, Math.max(1, Math.round((1.5 + frame.tonePulse * 2) * s)));

  // Quantized step column outline (solid red, no translucent grey blend)
  if (patch.stepCount > 0 && fullBleedMode && currentStep >= 0) {
    const colW = w / patch.stepCount;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(1, Math.round(2 * s));
    ctx.strokeRect(mx + currentStep * colW, my, colW, h);
  }
}

export function drawWaveformHorizon(
  ctx: CanvasRenderingContext2D,
  mx: number,
  cy: number,
  w: number,
  amp: number,
  frame: AudioFrameData,
  fg: string,
  accent: string,
  s: number
): void {
  const n = frame.leftTime.length;
  ctx.strokeStyle = frame.subPulse > 0.55 ? accent : fg;
  ctx.lineWidth = Math.max(1, (1.4 + frame.rmsLevel * 1.4) * s);
  ctx.beginPath();
  for (let i = 0; i < n; i += 4) {
    const x = mx + (i / n) * w;
    const y = cy + frame.leftTime[i] * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1, 0.9 * s);
  ctx.beginPath();
  for (let i = 0; i < n; i += 8) {
    const x = mx + (i / n) * w;
    const y = cy - frame.rightTime[i] * amp * 0.85;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function drawHexMatrixGutter(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  frame: AudioFrameData,
  currentStep: number,
  phase: number,
  energyFlux: number,
  seedOffset: number,
  pal: VisualPalette,
  s: number,
  intensity: number
): void {
  if (intensity < 0.25) return;
  const fs = Math.max(9, Math.round(11 * s));
  ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const rows = Math.min(14, Math.round(6 + intensity * 8));
  const step = Math.floor(phase * 10) + Math.max(0, currentStep);
  const leftX = mx + Math.round(12 * s);
  const rightX = mx + w - Math.round(62 * s);

  for (let r = 0; r < rows; r++) {
    const bin = frame.spectrum[(r * 11) % 180] / 255;
    if (bin < 0.2 && energyFlux < 0.32) continue;
    const y = my + Math.round(52 * s) + r * Math.round((h - 104 * s) / rows);

    let hexL = '';
    let hexR = '';
    for (let k = 0; k < 4; k++) {
      hexL += HEX_CHARS[Math.floor(seededHash2(r + k, step, seedOffset) * 16)];
      hexR += HEX_CHARS[Math.floor(seededHash2(r + 20, step + k, seedOffset + 5) * 16)];
    }

    ctx.fillStyle = bin > 0.58 ? pal.accent : pal.fgHigh;
    ctx.fillText(hexL, leftX, y);
    ctx.fillText(hexR, rightX, y);
  }
}

export function drawBytebeatBlocks(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  frame: AudioFrameData,
  phase: number,
  energyFlux: number,
  seedOffset: number,
  pal: VisualPalette,
  complexity: number
): void {
  const count = Math.round(4 + complexity * 6);
  for (let i = 0; i < count; i++) {
    const hVal = seededHash2(i, Math.floor(phase * 14), seedOffset);
    if (hVal < 0.58 - frame.bytePulse * 0.42 - energyFlux * 0.16) continue;
    const bx = mx + seededHash2(i * 3, Math.floor(phase * 9), seedOffset + 9) * w * 0.88;
    const by = my + seededHash2(i * 5, Math.floor(phase * 7), seedOffset + 19) * h * 0.9;
    const bw = (0.04 + seededHash2(i, 7.1, seedOffset) * 0.18) * w;
    const bh = (0.008 + seededHash2(i, 13.7, seedOffset) * 0.028) * h;

    if (i % 3 === 0) {
      ctx.fillStyle = pal.accent;
      ctx.fillRect(bx, by, bw, bh);
    } else if (i % 2 === 0) {
      ctx.fillStyle = pal.fgHigh;
      ctx.fillRect(bx, by, bw, bh);
    } else {
      ctx.strokeStyle = pal.fgHigh;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }
}
