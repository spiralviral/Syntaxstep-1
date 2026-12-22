import { StyleRenderCtx, specAt, waveAt } from './types';

/** 44: Archimedean Spiral FFT — low-to-high spectrum mapped outward in radial wedges */
export function drawSpiralFft(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.43 * vectorScale;
  const count = 128;

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const ang = t * Math.PI * 10 + phase * 0.65;
    const rBase = maxR * (0.08 + t * 0.86);
    const sp = specAt(frame, t);
    const spike = sp * maxR * 0.16;
    const target = sp > 0.62 || i % 16 === 0 ? red : fg;
    target.moveTo(cx + Math.cos(ang) * rBase, cy + Math.sin(ang) * rBase);
    target.lineTo(cx + Math.cos(ang) * (rBase + spike + 4 * s), cy + Math.sin(ang) * (rBase + spike + 4 * s));
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 3 * s);
  ctx.stroke(red);
}

/** 45: Broadcast LED VU Wall — 32-band segmented analyzer with red clip rows */
export function drawLedVuWall(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const bands = 32;
  const segs = 22;
  const gapX = Math.max(3, 6 * s);
  const gapY = Math.max(2, 4 * s);
  const bw = (w - gapX * (bands + 1)) / bands;
  const bh = (h - gapY * (segs + 1)) / segs;

  const fg = new Path2D();
  const red = new Path2D();
  for (let b = 0; b < bands; b++) {
    const v = specAt(frame, b / bands);
    const lit = Math.round(v * segs);
    const bx = mx + gapX + b * (bw + gapX);
    for (let k = 0; k < lit; k++) {
      const by = my + h - gapY - (k + 1) * (bh + gapY);
      const isClip = k >= segs - 5;
      (isClip ? red : fg).rect(bx, by, Math.max(1, bw), Math.max(1, bh));
    }
    // Peak cap
    const capY = my + h - gapY - Math.min(segs, lit + 1) * (bh + gapY);
    red.rect(bx, capY, Math.max(1, bw), Math.max(2, bh * 0.65));
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 46: Radial EQ Crown — circular equalizer crown fusing bass ring & spikes */
export function drawRadialEqBurst(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const rInner = Math.min(w, h) * (0.2 + frame.subPulse * 0.05) * vectorScale;
  const maxBar = Math.min(w, h) * 0.23 * vectorScale;
  const count = 96;

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + phase * 0.22;
    const sp = specAt(frame, Math.abs(((i * 2) / count) - 1));
    const len = 8 * s + sp * maxBar;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const target = sp > 0.58 || i % 8 === 0 ? red : fg;
    target.moveTo(cx + cos * rInner, cy + sin * rInner);
    target.lineTo(cx + cos * (rInner + len), cy + sin * (rInner + len));
    if (sp > 0.35) {
      fg.moveTo(cx + cos * (rInner - 4 * s), cy + sin * (rInner - 4 * s));
      fg.lineTo(cx + cos * (rInner - 4 * s - len * 0.28), cy + sin * (rInner - 4 * s - len * 0.28));
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.8 * s);
  ctx.stroke(red);

  ctx.strokeStyle = frame.subPulse > 0.55 ? pal.accent : pal.fg;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.beginPath();
  ctx.arc(cx, cy, rInner * 0.85, 0, Math.PI * 2);
  ctx.stroke();
}

/** 47: Polar Sonogram Ring — circular horizon tracing centroid & history */
export function drawSonogramPolar(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const minR = maxR * 0.16;
  const angSteps = 72;
  const radSteps = 20;

  const fg = new Path2D();
  const red = new Path2D();
  for (let aIdx = 0; aIdx < angSteps; aIdx++) {
    const col = (specHistoryPtr - angSteps + aIdx + specHistoryCols * 2) % specHistoryCols;
    const a = (aIdx / angSteps) * Math.PI * 2 - Math.PI * 0.5;
    for (let rIdx = 0; rIdx < radSteps; rIdx++) {
      const bin = Math.floor((rIdx / radSteps) * (specHistoryBins - 1));
      const v = specHistory[col * specHistoryBins + bin] ?? 0;
      if (v < 0.25) continue;
      const r = minR + (rIdx / radSteps) * (maxR - minR);
      const sz = Math.max(2, (3 + v * 6) * s);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      (v > 0.62 || aIdx === angSteps - 1 ? red : fg).rect(px - sz * 0.5, py - sz * 0.5, sz, sz);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);

  // Centroid ring
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.beginPath();
  ctx.arc(cx, cy, minR + frame.spectralCentroid * (maxR - minR), 0, Math.PI * 2);
  ctx.stroke();
}

/** 48: Formant Cross-Filter — intersecting dual-axis FFT projections */
export function drawFormantCross(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const bins = 48;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < bins; i++) {
    const t = i / bins;
    const sp = specAt(frame, t);
    if (sp < 0.16) continue;
    const vx = mx + t * w;
    const hy = my + (1 - t) * h;
    const thick = Math.max(1, sp * 6 * s);
    const target = sp > 0.62 ? red : fg;
    target.rect(vx - thick * 0.5, my, thick, h);
    if (i % 2 === 0) target.rect(mx, hy - thick * 0.5, w, thick);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);

  // Dominant formant crosshair
  const fx = mx + frame.spectralCentroid * w;
  const fy = my + (1 - frame.rmsLevel) * h;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(fx - 18 * s, fy - 18 * s, 36 * s, 36 * s);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.strokeRect(fx - 18 * s, fy - 18 * s, 36 * s, 36 * s);
}

/** 49: Isometric 3D Waterfall — tilted receding frequency terrain */
export function drawWaterfallIsometric(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, pal, s, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr, complexity } = rc;
  const slices = Math.round(22 + complexity * 16);
  const cols = 48;
  const xBase = mx + w * 0.12;
  const yBase = my + h * 0.84;

  for (let row = 0; row < slices; row++) {
    const depth = row / slices;
    const hCol = (specHistoryPtr - slices + row + specHistoryCols * 2) % specHistoryCols;
    const ox = xBase + (1 - depth) * w * 0.24;
    const oy = yBase - (1 - depth) * h * 0.56;
    const spanX = w * (0.58 + depth * 0.24);
    const line = new Path2D();
    let hotRow = false;
    for (let c = 0; c <= cols; c++) {
      const t = c / cols;
      const bin = Math.floor(t * (specHistoryBins - 1));
      const v = specHistory[hCol * specHistoryBins + bin] ?? 0;
      if (v > 0.72) hotRow = true;
      const px = ox + t * spanX;
      const py = oy - v * h * 0.22;
      if (c === 0) line.moveTo(px, py);
      else line.lineTo(px, py);
    }
    ctx.strokeStyle = row === slices - 1 || hotRow ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1, (row === slices - 1 ? 2.2 : 1.1) * s);
    ctx.stroke(line);
  }
}

/** 50: Bit-Depth Quantizer Staircase — continuous vs sample-and-hold trace */
export function drawBitDepthStairs(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, patch, pal, s } = rc;
  const cy = my + h * 0.5;
  const amp = h * 0.38;
  const bits = Math.max(2, Math.min(8, Math.round(patch.synth.fx.bitcrushBits * 0.5)));
  const levels = Math.pow(2, bits);
  const hold = Math.max(4, Math.round(28 - frame.zeroCrossingRate * 18));

  const smooth = new Path2D();
  const stair = new Path2D();
  const pts = 240;
  let heldY = cy;
  for (let i = 0; i <= pts; i++) {
    const t = i / pts;
    const v = waveAt(frame.leftTime, t);
    const px = mx + t * w;
    const py = cy - v * amp;
    if (i === 0) smooth.moveTo(px, py);
    else smooth.lineTo(px, py);

    const qv = Math.round(v * levels) / levels;
    if (i % hold === 0) heldY = cy - qv * amp;
    if (i === 0) stair.moveTo(px, heldY);
    else {
      stair.lineTo(px, heldY);
      stair.lineTo(px, cy - qv * amp);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(smooth);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 2.8 * s);
  ctx.stroke(stair);

  // Quantization level rail
  const rail = new Path2D();
  for (let l = -levels; l <= levels; l += 2) {
    const ry = cy - (l / levels) * amp;
    rail.rect(mx, ry, 10 * s, 1);
    rail.rect(mx + w - 10 * s, ry, 10 * s, 1);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(rail);
}
