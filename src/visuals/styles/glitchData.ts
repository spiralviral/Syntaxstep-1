import { HEX_CHARS } from '../types';
import { StyleRenderCtx, hash2, specAt } from './types';

/** 51: Live Hex Dump Wall — monospace memory wall driven by live audio bytes */
export function drawHexDumpWall(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s } = rc;
  const fs = Math.max(9, Math.round(13 * s));
  ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const rowH = fs * 1.42;
  const rows = Math.floor(h / rowH);
  const cols = Math.max(6, Math.floor((w - fs * 8) / (fs * 2.2)));
  const scroll = Math.floor(phase * 12);

  for (let r = 0; r < rows; r++) {
    const y = my + r * rowH;
    const addr = ((r + scroll) * 16 + Math.floor(seedOffset)) & 0xffff;
    ctx.fillStyle = pal.accent;
    ctx.fillText(addr.toString(16).toUpperCase().padStart(4, '0'), mx + 4 * s, y);

    let line = '';
    let maxVal = 0;
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c + scroll * 3) % frame.spectrum.length;
      const b = frame.spectrum[idx];
      if (b > maxVal) maxVal = b;
      line += HEX_CHARS[(b >> 4) & 15] + HEX_CHARS[b & 15] + ' ';
    }
    ctx.fillStyle = maxVal > 180 || (r === rows >> 1 && frame.subPulse > 0.55) ? pal.accent : pal.fg;
    ctx.fillText(line, mx + fs * 4.5, y);
  }
}

/** 52: CRT Raster Sync — horizontal retrace beam, blanking bars & h-sync jitter */
export function drawCrtRasterSync(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const lines = Math.round(48 + complexity * 48);
  const lh = h / lines;
  const beamY = ((phase * 0.72) % 1) * h;

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < lines; i++) {
    const y = my + i * lh;
    const sp = specAt(frame, i / lines);
    const jitter = (sp - 0.3) * 42 * s * (frame.noisePulse + frame.subPulse + 0.3);
    const segW = Math.max(24 * s, w * (0.28 + sp * 0.72));
    const x = mx + Math.max(0, (w - segW) * 0.5 + jitter);
    const nearBeam = Math.abs(i * lh - beamY) < lh * 3.5;
    (nearBeam || sp > 0.68 ? red : fg).rect(x, y, segW, Math.max(1, lh * 0.52));
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);

  // Horizontal blanking bar
  ctx.fillStyle = pal.accent;
  ctx.fillRect(mx, my + beamY, w, Math.max(3, 5 * s));
}

/** 53: Binary Bitstream Bus — high-speed parallel serial lanes with packet brackets */
export function drawBitstreamLanes(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const lanes = Math.round(12 + complexity * 14);
  const lh = h / lanes;
  const bw = Math.max(6, 12 * s);
  const cols = Math.floor(w / bw);
  const scroll = Math.floor(phase * 28);

  const fg = new Path2D();
  const red = new Path2D();
  for (let l = 0; l < lanes; l++) {
    const y = my + l * lh + lh * 0.2;
    const bh = Math.max(2, lh * 0.58);
    const sp = specAt(frame, l / lanes);
    const laneSpeed = scroll * (l % 2 === 0 ? 1 : -1) + l * 7;
    for (let c = 0; c < cols; c++) {
      const bit = hash2(c + laneSpeed, l, seedOffset);
      if (bit < 0.42 + sp * 0.35) {
        const isFrame = (c + laneSpeed) % 16 === 0;
        const target = isFrame || sp > 0.66 ? red : fg;
        target.rect(mx + c * bw, y, isFrame ? bw - 1 : Math.max(2, bw * 0.72), bh);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 54: Pixel-Sort / Block-Shift Signal Corrupt — displaced binary bands */
export function drawSignalCorrupt(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const rows = Math.round(18 + complexity * 26);
  const rh = h / rows;
  const shiftSeed = Math.floor(phase * 5);

  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    const y = my + r * rh;
    const sp = specAt(frame, r / rows);
    const blocks = 3 + Math.floor(hash2(r, 1, seedOffset + shiftSeed) * 6);
    const disp = (hash2(r, 2, seedOffset + shiftSeed) - 0.5) * w * (0.2 + frame.bytePulse * 0.4);
    for (let b = 0; b < blocks; b++) {
      const bx = mx + ((hash2(r, b + 10, seedOffset) * w + disp) % w + w) % w;
      const bw = Math.max(6 * s, (w / blocks) * (0.2 + sp * 0.75));
      const clampedW = Math.min(mx + w - bx, bw);
      if (clampedW <= 2) continue;
      const hot = hash2(r, b + 30, seedOffset + shiftSeed) > 0.72 || sp > 0.64;
      (hot ? red : fg).rect(bx, y + 1, clampedW, Math.max(1, rh - 2));
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 55: Broadcast Telemetry Ticker Wall — scrolling real-time signal readout */
export function drawTickerMatrix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, patch, currentStep, pal, s } = rc;
  const fs = Math.max(10, Math.round(18 * s));
  ctx.font = `600 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const rowH = fs * 1.65;
  const rows = Math.floor(h / rowH);
  const ticker = [
    `BPM ${patch.bpm}`,
    `RMS ${frame.rmsLevel.toFixed(3)}`,
    `PK ${frame.peakLevel.toFixed(3)}`,
    `SUB ${frame.subEnergy.toFixed(2)}`,
    `MID ${frame.midEnergy.toFixed(2)}`,
    `HI ${frame.highEnergy.toFixed(2)}`,
    `CENT ${frame.spectralCentroid.toFixed(2)}`,
    `ZCR ${frame.zeroCrossingRate.toFixed(2)}`,
    `PHI ${frame.phaseCorrelation.toFixed(2)}`,
    `STP ${String(Math.max(0, currentStep)).padStart(2, '0')}`,
  ];

  for (let r = 0; r < rows; r++) {
    const y = my + r * rowH;
    const isHot = r % 3 === 0 && frame.subPulse > 0.5;
    ctx.fillStyle = isHot ? pal.accent : pal.fg;
    const dir = r % 2 === 0 ? 1 : -1;
    const off = ((rc.phase * 70 * dir) % 240 + 240) % 240;
    const text = `${ticker[r % ticker.length]}  ·  ${ticker[(r + 3) % ticker.length]}  ·  ${ticker[(r + 6) % ticker.length]}  ·  `;
    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, y, w, rowH);
    ctx.clip();
    for (let x = mx - 240; x < mx + w + 240; x += ctx.measureText(text).width) {
      ctx.fillText(text, x + off, y);
    }
    ctx.restore();
    ctx.fillStyle = isHot ? pal.accent : pal.fg;
    ctx.fillRect(mx, y + rowH - 2, w, 1);
  }
}

/** 56: Mechanical Shutter Blade Array — interlocking iris blades & red beat slits */
export function drawDropFrameShutter(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const blades = Math.round(8 + complexity * 8);
  const maxR = Math.hypot(w, h) * 0.55;
  const openR = Math.min(w, h) * (0.08 + frame.subEnergy * 0.25 + frame.subPulse * 0.14);

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + phase * 0.35;
    const nextA = ((i + 1) / blades) * Math.PI * 2 + phase * 0.35;
    const x0 = cx + Math.cos(a) * openR;
    const y0 = cy + Math.sin(a) * openR;
    const x1 = cx + Math.cos(a + 0.52) * maxR;
    const y1 = cy + Math.sin(a + 0.52) * maxR;
    const x2 = cx + Math.cos(nextA + 0.52) * maxR;
    const y2 = cy + Math.sin(nextA + 0.52) * maxR;

    ctx.fillStyle = i % 2 === 0 ? pal.fg : pal.bg;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = frame.subPulse > 0.58 || i % 4 === 0 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1.5, 2.5 * s);
    ctx.stroke();
  }
  ctx.restore();
}
