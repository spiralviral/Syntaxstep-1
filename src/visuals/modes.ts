import { AudioFrameData, StudioPatch } from '../types';
import { drawWaveformHorizon } from './barcode';
import { VisualPalette } from './types';

export function drawCornerTicks(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  fg: string,
  s: number,
  subPulse: number
): void {
  const len = Math.max(10, Math.round((18 + subPulse * 14) * s));
  ctx.strokeStyle = fg;
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.beginPath();
  ctx.moveTo(mx, my + len); ctx.lineTo(mx, my); ctx.lineTo(mx + len, my);
  ctx.moveTo(mx + w - len, my); ctx.lineTo(mx + w, my); ctx.lineTo(mx + w, my + len);
  ctx.moveTo(mx, my + h - len); ctx.lineTo(mx, my + h); ctx.lineTo(mx + len, my + h);
  ctx.moveTo(mx + w - len, my + h); ctx.lineTo(mx + w, my + h); ctx.lineTo(mx + w, my + h - len);
  ctx.stroke();
}

export function drawSpectrogramWaterfall(
  ctx: CanvasRenderingContext2D,
  specCanvas: HTMLCanvasElement,
  specCols: number,
  specBins: number,
  centroidHistory: Float32Array,
  centroidPtr: number,
  peakHoldBins: Float32Array,
  mx: number,
  my: number,
  w: number,
  h: number,
  frame: AudioFrameData,
  pal: VisualPalette,
  s: number,
  complexity: number
): void {
  const waterH = h * 0.72;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(specCanvas, mx, my, w, waterH);
  ctx.imageSmoothingEnabled = true;

  // Separator rule
  ctx.fillStyle = pal.fg;
  ctx.fillRect(mx, Math.round(my + waterH), w, Math.max(1, Math.round(s)));

  // Peak hold curve (right edge)
  ctx.strokeStyle = pal.fgHigh;
  ctx.lineWidth = Math.max(1, 1.6 * s);
  ctx.beginPath();
  const binH = waterH / specBins;
  for (let b = 0; b < specBins; b++) {
    const y = my + waterH - (b + 0.5) * binH;
    const x = mx + w - peakHoldBins[b] * Math.min(w * 0.2, 180 * s);
    if (b === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Spectral centroid trace in pure red
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2 * s);
  ctx.beginPath();
  const colW = w / specCols;
  for (let i = 0; i < specCols; i++) {
    const idx = (centroidPtr + i) % specCols;
    const x = mx + i * colW;
    const y = my + waterH * (1 - centroidHistory[idx]);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const waveY = my + h * 0.86;
  const waveAmp = h * 0.11 * (0.75 + complexity * 0.55);
  ctx.fillStyle = pal.fg;
  ctx.fillRect(mx, Math.round(waveY), w, Math.max(1, Math.round(s * 0.8)));
  drawWaveformHorizon(ctx, mx, waveY, w, waveAmp, frame, pal.fgHigh, pal.accent, s);
}

export function drawHelixField(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  frame: AudioFrameData,
  patch: StudioPatch,
  currentStep: number,
  phase: number,
  pal: VisualPalette,
  s: number,
  complexity: number,
  glow: number
): void {
  const cy = my + h * 0.48;
  const strandCount = Math.round(48 + complexity * 44);
  const amp = h * (0.26 + frame.subEnergy * 0.16);
  const freqFactor = 2.6 + frame.lastRatio * 1.1;

  drawWaveformHorizon(ctx, mx, cy, w, h * 0.1 * (0.7 + frame.rmsLevel), frame, pal.fg, pal.accent, s);

  const fgLines = new Path2D();
  const redLines = new Path2D();
  const fgNodes = new Path2D();
  const redNodes = new Path2D();
  let hasRedLine = false;
  let hasRedNode = false;

  for (let i = 0; i < strandCount; i++) {
    const t = i / (strandCount - 1);
    const x = mx + 24 * s + t * (w - 48 * s);
    const angle = t * Math.PI * freqFactor + phase * 1.5;
    const z = Math.cos(angle);
    const binIdx = Math.floor(t * (frame.spectrum.length * 0.78));
    const binVal = frame.spectrum[binIdx] / 255;
    const waveDisp = frame.leftTime[Math.floor(t * (frame.leftTime.length - 1))] * h * 0.05;

    const y1 = cy + Math.sin(angle) * amp + waveDisp;
    const y2 = cy + Math.sin(angle + Math.PI) * amp - waveDisp;
    const isActiveStep = currentStep >= 0 && Math.floor(t * patch.stepCount) === currentStep;

    if (isActiveStep || binVal > 0.68) {
      redLines.moveTo(x, y1);
      redLines.lineTo(x, y2);
      hasRedLine = true;
    } else {
      fgLines.moveTo(x, y1);
      fgLines.lineTo(x, y2);
    }

    const depthScale = 0.65 + (z + 1) * 0.35;
    const nSz = (2.5 + binVal * 6) * depthScale * Math.max(0.85, s);
    if (isActiveStep || binVal > 0.62) {
      redNodes.rect(x - nSz * 0.5, y1 - nSz * 0.5, nSz, nSz);
      redNodes.rect(x - nSz * 0.5, y2 - nSz * 0.5, nSz, nSz);
      hasRedNode = true;
    } else {
      fgNodes.rect(x - nSz * 0.5, y1 - nSz * 0.5, nSz, nSz);
      fgNodes.rect(x - nSz * 0.5, y2 - nSz * 0.5, nSz, nSz);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(fgLines);
  if (hasRedLine) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.stroke(redLines);
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(fgNodes);
  if (hasRedNode) {
    ctx.fillStyle = pal.accent;
    ctx.fill(redNodes);
  }

  // Intertwined helix carrier sine ribbons
  const strands = complexity > 0.55 ? 3 : 2;
  for (let strand = 0; strand < strands; strand++) {
    const offset = (strand * Math.PI * 2) / strands;
    const path = new Path2D();
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const x = mx + 24 * s + t * (w - 48 * s);
      const angle = t * Math.PI * freqFactor + phase * 1.5 + offset;
      const y = cy + Math.sin(angle) * amp * (strand === 2 ? 0.62 : 1);
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    if (glow > 0.3 && strand === 0) {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = Math.max(2, (2.2 + glow * 2.6) * s);
      ctx.stroke(path);
    }
    ctx.strokeStyle = strand === 2 ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1, (strand === 2 ? 1.2 : 1.8 + frame.subPulse * 0.7) * s);
    ctx.stroke(path);
  }

  // Bottom spectrum rail
  const bars = Math.min(112, frame.spectrum.length);
  const barW = (w - 48 * s) / bars;
  const barH = Math.round(42 * s);
  const fgBars = new Path2D();
  const redBars = new Path2D();
  let hasRedBar = false;
  for (let i = 0; i < bars; i++) {
    const v = frame.spectrum[i] / 255;
    const bh = Math.max(1, v * barH);
    const bx = mx + 24 * s + i * barW;
    const by = my + h - 18 * s - bh;
    const bw = Math.max(1, barW - 1.2 * s);
    if (v > 0.68) {
      redBars.rect(bx, by, bw, bh);
      hasRedBar = true;
    } else {
      fgBars.rect(bx, by, bw, bh);
    }
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(fgBars);
  if (hasRedBar) {
    ctx.fillStyle = pal.accent;
    ctx.fill(redBars);
  }
}

export function drawSideMeters(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  frame: AudioFrameData,
  pal: VisualPalette,
  s: number
): void {
  const barCount = 36;
  const stepY = h / barCount;
  const maxLen = Math.round(74 * Math.max(0.8, s));
  const fgPath = new Path2D();
  const redPath = new Path2D();
  let hasRed = false;

  for (let i = 0; i < barCount; i++) {
    const binL = frame.spectrum[i * 2] / 255;
    const binR = frame.spectrum[Math.min(255, i * 2 + 1)] / 255;
    const y = my + i * stepY + 1;
    const bh = Math.max(1, stepY - 2.5 * s);
    const lenL = Math.max(2 * s, Math.round(binL * maxLen));
    const lenR = Math.max(2 * s, Math.round(binR * maxLen));

    if (binL > 0.68) {
      redPath.rect(mx + 8 * s, y, lenL, bh);
      hasRed = true;
    } else {
      fgPath.rect(mx + 8 * s, y, lenL, bh);
    }
    if (binR > 0.68) {
      redPath.rect(mx + w - 8 * s - lenR, y, lenR, bh);
      hasRed = true;
    } else {
      fgPath.rect(mx + w - 8 * s - lenR, y, lenR, bh);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fgPath);
  if (hasRed) {
    ctx.fillStyle = pal.accent;
    ctx.fill(redPath);
  }
}

export function drawStepRail(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  stepCount: number,
  currentStep: number,
  frame: AudioFrameData,
  pal: VisualPalette,
  s: number
): void {
  const fs = Math.max(8, Math.round(10 * s));
  ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  const cellW = w / stepCount;

  const fgTicks = new Path2D();
  const redTicks = new Path2D();
  let hasRed = false;

  for (let i = 0; i < stepCount; i++) {
    const x = mx + i * cellW;
    const active = i === currentStep;
    const major = i % 4 === 0;
    const barH = Math.max(2, (active ? 7 + frame.subPulse * 4 : major ? 4 : 2) * s);
    const target = active ? redTicks : fgTicks;
    if (active) hasRed = true;
    target.rect(x + 1, my - Math.round(10 * s) - (active ? 2 * s : 0), Math.max(1, cellW - 2), barH);
    target.rect(x + 1, my + h + Math.round(4 * s), Math.max(1, cellW - 2), barH);

    if (major || active) {
      ctx.fillStyle = active ? pal.accent : pal.fg;
      ctx.fillText(String(i).padStart(2, '0'), x + cellW * 0.5, my - Math.round(16 * s));
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fgTicks);
  if (hasRed) {
    ctx.fillStyle = pal.accent;
    ctx.fill(redTicks);
  }
}

export function drawFrameOverlay(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  frame: AudioFrameData,
  patch: StudioPatch,
  pal: VisualPalette,
  s: number,
  exportLabel?: string
): void {
  const isNarrow = w < h * 0.72;
  const fs = Math.max(9, Math.round((isNarrow ? 12 : 14) * s));
  ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'right';
  ctx.fillText(
    isNarrow ? `${patch.seed}` : `SEED ${patch.seed}  ·  ${patch.bpm} BPM`,
    mx + w - Math.round(14 * s),
    my + Math.round(12 * s)
  );

  ctx.textBaseline = 'bottom';
  ctx.fillStyle = pal.fg;
  ctx.textAlign = 'left';
  ctx.fillText(
    isNarrow
      ? `C ${frame.spectralCentroid.toFixed(2)}  Φ ${frame.phaseCorrelation.toFixed(2)}`
      : `C ${frame.spectralCentroid.toFixed(2)}  F ${frame.spectralFlatness.toFixed(2)}  Z ${frame.zeroCrossingRate.toFixed(2)}  Φ ${frame.phaseCorrelation.toFixed(2)}`,
    mx + Math.round(14 * s),
    my + h - Math.round(12 * s)
  );

  if (exportLabel) {
    ctx.fillStyle = pal.accent;
    ctx.textAlign = 'right';
    ctx.fillText(exportLabel, mx + w - Math.round(14 * s), my + h - Math.round(12 * s));
  }
}
