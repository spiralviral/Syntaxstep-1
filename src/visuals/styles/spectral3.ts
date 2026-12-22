import { StyleRenderCtx, hash2, specAt } from './types';

/** Concentric EQ Discs — nested thin-stroke rings pulsing width per band */
export function drawConcentricEqDiscs(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const count = 18;
  for (let i = 1; i <= count; i++) {
    const r = (i / count) * maxR;
    const sp = specAt(frame, i / count);
    ctx.strokeStyle = sp > 0.6 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1, (1 + sp * 10) * s);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Spectral Flux Seismograph — scrolling transient impact spikes */
export function drawFluxSpikes(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr } = rc;
  const fg = new Path2D();
  const red = new Path2D();
  const colW = w / specHistoryCols;
  const cy = my + h * 0.5;

  for (let c = 1; c < specHistoryCols; c++) {
    const cur = (specHistoryPtr - specHistoryCols + c + specHistoryCols * 2) % specHistoryCols;
    const prev = (cur - 1 + specHistoryCols) % specHistoryCols;
    let flux = 0;
    for (let b = 0; b < 16; b++) {
      flux += Math.max(0, (specHistory[cur * specHistoryBins + b] ?? 0) - (specHistory[prev * specHistoryBins + b] ?? 0));
    }
    const bh = Math.min(h * 0.46, (flux / 3.5) * h * 0.46);
    const x = mx + c * colW;
    (bh > h * 0.24 ? red : fg).rect(x, cy - bh, Math.max(1, colW - 1), bh * 2);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void frame;
  void s;
}

/** Vertical Peak-Hold Ladder — 48-column spectrum with floating red caps */
export function drawPeakLadder(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const cols = 48;
  const cw = w / cols;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < cols; i++) {
    const sp = specAt(frame, i / cols);
    const bh = sp * h * 0.88;
    const x = mx + i * cw + 1;
    fg.rect(x, my + h - bh, Math.max(1, cw - 2), bh);
    red.rect(x, my + h - Math.min(h - 6 * s, bh + 18 * s), Math.max(1, cw - 2), Math.max(3, 5 * s));
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Radial Frequency Fan — half-circle broadcast spectrum canopy */
export function drawFrequencyFan(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.86;
  const maxR = Math.min(w * 0.48, h * 0.8) * vectorScale;
  const rays = 80;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < rays; i++) {
    const t = i / (rays - 1);
    const a = Math.PI + t * Math.PI;
    const sp = specAt(frame, t);
    const r0 = maxR * 0.16;
    const r1 = r0 + sp * maxR * 0.82;
    (sp > 0.62 ? red : fg).moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    (sp > 0.62 ? red : fg).lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.5, 3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Cepstrum Pitch Bars — mirrored harmonic periodicity spikes */
export function drawCepstrumBars(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const bins = 40;
  const bw = w / bins;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < bins; i++) {
    const t = i / bins;
    const sp = specAt(frame, t) * (0.5 + 0.5 * Math.abs(Math.cos(i * 0.5 + phase)));
    const bh = sp * h * 0.85;
    (i % 8 === 0 || sp > 0.6 ? red : fg).rect(mx + i * bw + 2, my + h - bh, Math.max(2, bw - 4), bh);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Phase Vocoder Grid — 2D lattice of phase-rotating frequency needles */
export function drawPhaseVocoder(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(16 + complexity * 12);
  const rows = Math.round(10 + complexity * 8);
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, c / cols);
      const px = mx + (c + 0.5) * cw;
      const py = my + (r + 0.5) * ch;
      const ang = phase * (1 + r * 0.25) + sp * 4.2 + c * 0.2;
      const l = Math.min(cw, ch) * (0.2 + sp * 0.35);
      (sp > 0.62 ? red : fg).moveTo(px, py);
      (sp > 0.62 ? red : fg).lineTo(px + Math.cos(ang) * l, py + Math.sin(ang) * l);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Sub/Mid/High Venn Rings — 3 intersecting live-sized energy circles */
export function drawBandVenn(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const off = Math.min(w, h) * 0.14;
  const rings = [
    { a: phase * 0.35, r: (0.14 + frame.subEnergy * 0.24) * Math.min(w, h) * vectorScale, c: pal.accent, label: 'SUB' },
    { a: phase * 0.35 + (Math.PI * 2) / 3, r: (0.12 + frame.midEnergy * 0.22) * Math.min(w, h) * vectorScale, c: pal.fg, label: 'MID' },
    { a: phase * 0.35 + (Math.PI * 4) / 3, r: (0.1 + frame.highEnergy * 0.2) * Math.min(w, h) * vectorScale, c: pal.fg, label: 'HIGH' },
  ];
  ctx.font = `600 ${Math.max(10, Math.round(13 * s))}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  for (const rg of rings) {
    const px = cx + Math.cos(rg.a) * off;
    const py = cy + Math.sin(rg.a) * off;
    ctx.strokeStyle = rg.c;
    ctx.lineWidth = Math.max(2, 3.2 * s);
    ctx.beginPath();
    ctx.arc(px, py, rg.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = rg.c;
    ctx.fillText(rg.label, px, py);
  }
}

/** Dual-Axis dB Equalizer Matrix — quantized horizontal & vertical rails */
export function drawDbCrossMatrix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const n = 24;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < n; i++) {
    const sp = specAt(frame, i / n);
    const x = mx + (i / n) * w;
    const y = my + (1 - sp) * h;
    fg.rect(x, y, 2 * s, h - (y - my));
    red.rect(x - 4 * s, y - 4 * s, 8 * s, 8 * s);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Spectrogram Contours — scrolling crisp threshold ridge slices */
export function drawSpecContours(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, pal, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr } = rc;
  const fg = new Path2D();
  const red = new Path2D();
  const cw = w / specHistoryCols;
  const bh = h / specHistoryBins;

  for (let c = 0; c < specHistoryCols; c++) {
    const col = (specHistoryPtr - specHistoryCols + c + specHistoryCols * 2) % specHistoryCols;
    for (let b = 0; b < specHistoryBins; b++) {
      const v = specHistory[col * specHistoryBins + b] ?? 0;
      if (v > 0.65) red.rect(mx + c * cw, my + (specHistoryBins - 1 - b) * bh, cw + 0.5, bh + 0.5);
      else if (v > 0.34 && v < 0.42) fg.rect(mx + c * cw, my + (specHistoryBins - 1 - b) * bh, cw + 0.5, bh + 0.5);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Harmonic Scatter Matrix — frequency/amplitude cloud with red outliers */
export function drawSpectralScatter(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const count = Math.round(140 + complexity * 140);
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const sp = specAt(frame, t);
    const x = mx + t * w;
    const y = my + h - Math.min(1, sp + hash2(i, Math.floor(phase * 4), seedOffset) * 0.25) * h * 0.92;
    const sz = Math.max(2, (3 + sp * 9) * s);
    (sp > 0.62 ? red : fg).rect(x - sz * 0.5, y - sz * 0.5, sz, sz);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
