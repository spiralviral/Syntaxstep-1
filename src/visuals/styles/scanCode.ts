import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

function drawFinderSquare(
  fg: Path2D,
  red: Path2D,
  x: number,
  y: number,
  cell: number,
  hot: boolean
): void {
  const s = cell * 7;
  const target = hot ? red : fg;
  target.rect(x, y, s, cell);
  target.rect(x, y + s - cell, s, cell);
  target.rect(x, y + cell, cell, s - cell * 2);
  target.rect(x + s - cell, y + cell, cell, s - cell * 2);
  red.rect(x + cell * 2, y + cell * 2, cell * 3, cell * 3);
}

/** 07: QR Telemetry Matrix — finder squares + live FFT data grid + read head */
export function drawQrTelemetry(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const size = Math.min(w, h) * 0.9;
  const cols = Math.round(25 + complexity * 14);
  const cell = size / cols;
  const ox = mx + (w - cols * cell) * 0.5;
  const oy = my + (h - cols * cell) * 0.5;

  const fg = new Path2D();
  const red = new Path2D();
  const hot = frame.subPulse > 0.55 || frame.bytePulse > 0.45;
  drawFinderSquare(fg, red, ox, oy, cell, hot);
  drawFinderSquare(fg, red, ox + (cols - 7) * cell, oy, cell, hot);
  drawFinderSquare(fg, red, ox, oy + (cols - 7) * cell, cell, false);

  const scanRow = Math.floor(((phase * 2.4) % 1) * cols);
  for (let r = 0; r < cols; r++) {
    for (let c = 0; c < cols; c++) {
      const inTL = r < 8 && c < 8;
      const inTR = r < 8 && c >= cols - 8;
      const inBL = r >= cols - 8 && c < 8;
      if (inTL || inTR || inBL) continue;
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) fg.rect(ox + c * cell, oy + r * cell, cell - 0.5, cell - 0.5);
        continue;
      }
      const dist = Math.hypot(c - cols * 0.5, r - cols * 0.5) / (cols * 0.72);
      const sp = specAt(frame, dist);
      const n = hash2(c, r, Math.floor(seedOffset + phase * 3));
      if (sp + n * 0.35 > 0.58) {
        const target = r === scanRow || sp > 0.68 ? red : fg;
        target.rect(ox + c * cell, oy + r * cell, Math.max(1, cell - 1), Math.max(1, cell - 1));
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);

  // Laser read beam
  ctx.fillStyle = pal.accent;
  ctx.fillRect(ox - 10 * s, oy + scanRow * cell, cols * cell + 20 * s, Math.max(2, 2.5 * s));
}

/** 08: Rotary Radar Sweep — polar graticule, sweeping beam & onset blips */
export function drawRadarScanline(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.46;

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 1; i <= 5; i++) {
    const r = (maxR * i) / 5;
    fg.moveTo(cx + r, cy);
    fg.arc(cx, cy, r, 0, Math.PI * 2);
  }
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    fg.moveTo(cx, cy);
    fg.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(fg);

  // Sweeping angular fan wedge (stepped crisp blades — zero alpha!)
  const sweep = phase * 1.45;
  const blades = 8;
  for (let b = 0; b < blades; b++) {
    const a = sweep - b * 0.045;
    const len = maxR * (1 - b * 0.04);
    const target = b < 2 ? red : fg;
    target.moveTo(cx, cy);
    target.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
  }
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * maxR, cy + Math.sin(sweep) * maxR);
  ctx.stroke();

  // Spectrum target blips
  const blips = Math.round(18 + complexity * 36);
  const blipFg = new Path2D();
  const blipRed = new Path2D();
  for (let i = 0; i < blips; i++) {
    const ang = hash2(i, 1, seedOffset) * Math.PI * 2;
    const sp = specAt(frame, i / blips);
    const rad = maxR * (0.14 + hash2(i, 2, seedOffset) * 0.8);
    if (sp < 0.16 && hash2(i, 3, seedOffset) > 0.3) continue;
    const bx = cx + Math.cos(ang) * rad;
    const by = cy + Math.sin(ang) * rad;
    const delta = ((sweep - ang) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const sz = Math.max(2, (3 + sp * 9) * s);
    if (delta < 0.55 || sp > 0.62) {
      blipRed.rect(bx - sz * 0.5, by - sz * 0.5, sz, sz);
      if (delta < 0.25) {
        blipRed.rect(bx - sz * 1.4, by - 0.5, sz * 2.8, 1);
        blipRed.rect(bx - 0.5, by - sz * 1.4, 1, sz * 2.8);
      }
    } else {
      blipFg.rect(bx - sz * 0.35, by - sz * 0.35, sz * 0.7, sz * 0.7);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(blipFg);
  ctx.fillStyle = pal.accent;
  ctx.fill(blipRed);
}

/** 09: Slit-Scan Optical Ribbon — scrolling compressed time-slice strata */
export function drawSlitScan(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, currentStep, pal, s, slitCanvas } = rc;
  const sc = slitCanvas.getContext('2d');
  if (sc) {
    const sw = slitCanvas.width;
    const sh = slitCanvas.height;
    sc.drawImage(slitCanvas, 2, 0, sw - 2, sh, 0, 0, sw - 2, sh);
    sc.fillStyle = pal.bg;
    sc.fillRect(sw - 2, 0, 2, sh);
    if (currentStep % 4 === 0 && frame.subPulse > 0.45) {
      sc.fillStyle = pal.accent;
      sc.fillRect(sw - 2, 0, 2, 8);
      sc.fillRect(sw - 2, sh - 8, 2, 8);
    }
    for (let y = 0; y < sh; y += 2) {
      const t = y / sh;
      const wl = Math.abs(waveAt(frame.leftTime, t));
      const sp = specAt(frame, 1 - t);
      const val = Math.max(wl * 0.7, sp);
      if (val > 0.22) {
        sc.fillStyle = val > 0.64 || frame.bytePulse > 0.6 ? pal.accent : pal.fg;
        sc.fillRect(sw - 2, y, 2, 2);
      }
    }
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(slitCanvas, mx, my, w, h);
  ctx.imageSmoothingEnabled = true;

  // Live sampling slit cursor
  const slitX = mx + w - 18 * s;
  ctx.fillStyle = pal.accent;
  ctx.fillRect(slitX, my, Math.max(2, 3 * s), h);
}

/** 10: Harmonic Piano Roll — quantized spectrum event bars with red attack heads */
export function drawPianoRollBars(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr, s } = rc;
  const rows = 36;
  const cols = Math.min(72, specHistoryCols);
  const cellW = w / cols;
  const cellH = h / rows;

  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    if (r % 6 === 0) {
      fg.rect(mx, my + r * cellH, w, 1);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);

  const barFg = new Path2D();
  const barRed = new Path2D();
  for (let c = 0; c < cols; c++) {
    const hCol = (specHistoryPtr - cols + c + specHistoryCols * 2) % specHistoryCols;
    for (let r = 0; r < rows; r++) {
      const bin = Math.floor(((rows - 1 - r) / rows) * (specHistoryBins - 1));
      const v = specHistory[hCol * specHistoryBins + bin] ?? 0;
      if (v < 0.24) continue;
      const x = mx + c * cellW;
      const y = my + r * cellH + 1;
      const bh = Math.max(1, cellH - 2);
      if (c === cols - 1 || v > 0.68) {
        barRed.rect(x + 1, y, Math.max(1, cellW - 2), bh);
      } else {
        barFg.rect(x + 1, y, Math.max(1, cellW - 2), bh);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(barFg);
  ctx.fillStyle = pal.accent;
  ctx.fill(barRed);

  // Beat marker bar
  ctx.fillStyle = frame.subPulse > 0.5 ? pal.accent : pal.fg;
  ctx.fillRect(mx + w - cellW, my, Math.max(2, 3 * s), h);
}

/** 11: Punched Telegraph Tape — scrolling perforated multi-channel punch strips */
export function drawTelegraphTape(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const lanes = Math.round(5 + complexity * 5);
  const laneH = h / lanes;
  const holeSpacing = Math.max(12, 22 * s);
  const cols = Math.floor(w / holeSpacing);
  const scroll = Math.floor(phase * 18);

  const fg = new Path2D();
  const red = new Path2D();
  for (let l = 0; l < lanes; l++) {
    const cy = my + (l + 0.5) * laneH;
    const band = specAt(frame, l / lanes);
    const bandH = laneH * 0.72;
    fg.rect(mx, cy - bandH * 0.5, w, 1);
    fg.rect(mx, cy + bandH * 0.5, w, 1);

    for (let c = 0; c < cols; c++) {
      const cx = mx + (c + 0.5) * holeSpacing;
      // Sprocket feed hole
      fg.rect(cx - 1.5 * s, cy - 1.5 * s, 3 * s, 3 * s);
      // 4 punch bits per column
      for (let b = 0; b < 4; b++) {
        const py = cy + (b - 1.5) * (bandH * 0.22);
        const hVal = hash2(c + scroll, l * 4 + b, seedOffset);
        if (hVal < band * 0.85 + (b === 0 ? frame.subPulse * 0.4 : 0)) {
          const rSz = Math.max(2.5, 4.5 * s);
          const hot = b === 0 && (c + scroll) % 8 === 0;
          const target = hot || band > 0.65 ? red : fg;
          target.rect(cx - rSz * 0.5, py - rSz * 0.5, rSz, rSz);
        }
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 12: Vernier Caliper Array — sliding precision measurement scales */
export function drawVernierGauge(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const rows = Math.round(7 + complexity * 7);
  const rowH = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    const cy = my + (r + 0.5) * rowH;
    const sp = specAt(frame, r / rows);
    const shift =
      (r % 2 === 0 ? 1 : -1) *
      ((frame.phaseCorrelation * 0.5 + Math.sin(phase * 1.4 + r * 0.6) * 0.5) * w * 0.18 +
        sp * w * 0.12);
    const stepPx = Math.max(8, (r % 3 === 0 ? 14 : 9) * s);
    fg.rect(mx, cy, w, 1);

    const tickCount = Math.ceil(w / stepPx) + 6;
    for (let i = -3; i < tickCount; i++) {
      const tx = mx + ((i * stepPx + shift) % (w + stepPx * 2) + (w + stepPx * 2)) % (w + stepPx * 2) - stepPx;
      if (tx < mx || tx > mx + w) continue;
      const major = Math.abs(i) % 5 === 0;
      const th = (major ? rowH * 0.34 : rowH * 0.16) * (0.7 + sp * 0.8);
      fg.rect(tx, cy - th, major ? Math.max(1.5, 2 * s) : 1, th * 2);
    }

    // Sliding red indicator pointer locked to frequency peak
    const needleX = mx + w * (0.12 + 0.76 * (0.5 + 0.5 * Math.sin(phase * 0.9 + r * 0.8 + sp * 2.2)));
    red.rect(needleX - 1.5 * s, cy - rowH * 0.42, Math.max(2, 3 * s), rowH * 0.84);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 13: Morse Burst Cascade — stacked dot/dash telemetry streams */
export function drawMorseCascade(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const rows = Math.round(14 + complexity * 20);
  const rowH = h / rows;
  const scroll = phase * 90;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    const y = my + r * rowH + rowH * 0.25;
    const bh = Math.max(2, rowH * 0.48);
    const sp = specAt(frame, r / rows);
    const speed = (r % 2 === 0 ? 1 : -1) * (0.6 + (r % 5) * 0.28);
    let x = -((scroll * speed) % 80 + 80) % 80;
    let idx = 0;
    while (x < w) {
      const hVal = hash2(idx + Math.floor(scroll * 0.04), r, seedOffset);
      const isDash = hVal > 0.55;
      const segW = (isDash ? 28 + sp * 52 : 7 + sp * 10) * s;
      const gap = (6 + (1 - sp) * 18) * s;
      if (hVal > 0.22 - frame.clickPulse * 0.2) {
        const rx = mx + Math.max(0, x);
        const rw = Math.min(mx + w - rx, segW);
        if (rw > 1) {
          const hot = sp > 0.65 || (r % 7 === 0 && frame.subPulse > 0.55);
          (hot ? red : fg).rect(rx, y, rw, bh);
        }
      }
      x += segW + gap;
      idx++;
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 14: Laser Curtain — collimated vertical gates flaring on peaks */
export function drawLaserCurtain(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const beams = Math.round(28 + complexity * 48);
  const spacing = w / beams;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < beams; i++) {
    const t = i / beams;
    const sp = specAt(frame, Math.abs(t - 0.5) * 2);
    const sway = Math.sin(phase * 1.6 + i * 0.25) * 18 * s * frame.midEnergy;
    const x = mx + (i + 0.5) * spacing + sway;
    const bw = Math.max(1, (1 + sp * spacing * 0.72) * (0.7 + frame.subPulse * 0.45));
    const gateH = h * Math.min(1, 0.28 + sp * 0.92 + frame.subPulse * 0.15);
    const topY = my + (h - gateH) * 0.5;
    const hot = sp > 0.64 || (frame.bytePulse > 0.55 && i % 4 === 0);
    (hot ? red : fg).rect(x - bw * 0.5, topY, bw, gateH);
    // Emitter nodes top/bottom
    fg.rect(x - 2 * s, my, 4 * s, 4 * s);
    fg.rect(x - 2 * s, my + h - 4 * s, 4 * s, 4 * s);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
