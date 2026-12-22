import { StyleRenderCtx, specAt } from './types';

/** 12-Bin Chromagram Pitch Wheel — circular musical note energy dial */
export function drawChromaWheel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.44 * vectorScale;
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const fs = Math.max(10, Math.round(14 * s));
  ctx.font = `600 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    const a1 = ((i + 0.88) / 12) * Math.PI * 2 - Math.PI * 0.5;
    const sp = specAt(frame, (i / 12 + (phase * 0.05) % 1) % 1);
    const rOuter = maxR * (0.3 + sp * 0.65);
    const rInner = maxR * 0.24;
    const t = sp > 0.6 ? red : fg;
    t.moveTo(cx + Math.cos(a0) * rInner, cy + Math.sin(a0) * rInner);
    t.arc(cx, cy, rOuter, a0, a1);
    t.arc(cx, cy, rInner, a1, a0, true);
    t.closePath();

    const mid = (a0 + a1) * 0.5;
    ctx.fillStyle = sp > 0.6 ? pal.accent : pal.fg;
    ctx.fillText(notes[i], cx + Math.cos(mid) * (maxR * 0.98), cy + Math.sin(mid) * (maxR * 0.98));
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Mirrored Bar Spectrum — classic precision dual-sided mastering analyzer */
export function drawMirrorSpectrum(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const bars = 64;
  const cy = my + h * 0.5;
  const bw = w / bars;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < bars; i++) {
    const sp = specAt(frame, Math.abs((i * 2) / bars - 1));
    const bh = Math.max(2, sp * h * 0.45);
    const x = mx + i * bw + 1;
    const t = sp > 0.64 ? red : fg;
    t.rect(x, cy - bh, Math.max(1, bw - 2), bh * 2);
    red.rect(x, cy - bh - 4 * s, Math.max(1, bw - 2), 2 * s);
    red.rect(x, cy + bh + 2 * s, Math.max(1, bw - 2), 2 * s);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Circular EQ Horizon — concentric ring bars growing inward & outward */
export function drawEqHorizon(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const baseR = Math.min(w, h) * 0.28 * vectorScale;
  const bars = 72;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * Math.PI * 2 + phase * 0.12;
    const sp = specAt(frame, i / bars);
    const len = sp * Math.min(w, h) * 0.18;
    const t = sp > 0.6 ? red : fg;
    t.moveTo(cx + Math.cos(a) * (baseR - len * 0.5), cy + Math.sin(a) * (baseR - len * 0.5));
    t.lineTo(cx + Math.cos(a) * (baseR + len), cy + Math.sin(a) * (baseR + len));
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Log-Band Octave Towers — 10-band ISO mastering equalizer columns */
export function drawOctaveTowers(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const labels = ['32', '64', '125', '250', '500', '1K', '2K', '4K', '8K', '16K'];
  const bw = w / 10;
  const fs = Math.max(10, Math.round(13 * s));
  ctx.font = `600 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < 10; i++) {
    const sp = specAt(frame, Math.pow(i / 10, 1.4));
    const bh = sp * (h - 40 * s);
    const x = mx + i * bw + bw * 0.16;
    const rw = bw * 0.68;
    (sp > 0.62 ? red : fg).rect(x, my + h - 26 * s - bh, rw, bh);
    ctx.fillStyle = sp > 0.62 ? pal.accent : pal.fg;
    ctx.fillText(labels[i], mx + (i + 0.5) * bw, my + h - 8 * s);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Spectral Centroid Arcs — ribbon curves bending across brightness band */
export function drawCentroidArcs(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const arcs = 24;
  const fg = new Path2D();
  const red = new Path2D();
  const peakX = mx + frame.spectralCentroid * w;

  for (let i = 0; i < arcs; i++) {
    const t = i / (arcs - 1);
    const sp = specAt(frame, t);
    const x = mx + t * w;
    const target = sp > 0.6 ? red : fg;
    target.moveTo(x, my + h);
    target.quadraticCurveTo(peakX, my + h - sp * h * 1.45, mx + (1 - t) * w, my + h);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.stroke(red);
}

/** Phase-Locked Comb Filter — razor-sharp harmonic frequency teeth */
export function drawCombFilter(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const teeth = 96;
  const fg = new Path2D();
  const red = new Path2D();
  const offset = (phase * 0.25) % 1;

  for (let i = 0; i < teeth; i++) {
    const t = i / teeth;
    const notch = Math.abs(Math.sin((t + offset) * Math.PI * 10));
    const sp = specAt(frame, t) * notch;
    const x = mx + t * w;
    const bh = sp * h * 0.92;
    (sp > 0.56 ? red : fg).rect(x, my + h - bh, Math.max(1, (w / teeth) * 0.65), bh);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Wavelet Scalogram Blocks — multi-resolution time-frequency dyadic tiling */
export function drawWaveletScalogram(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, pal, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr } = rc;
  const bands = 6;
  const bandH = h / bands;
  const fg = new Path2D();
  const red = new Path2D();
  for (let b = 0; b < bands; b++) {
    const cols = Math.pow(2, b + 2);
    const cw = w / cols;
    const bin = Math.floor((b / bands) * (specHistoryBins - 1));
    const y = my + (bands - 1 - b) * bandH;
    for (let c = 0; c < cols; c++) {
      const hCol = (specHistoryPtr - c * 2 + specHistoryCols * 2) % specHistoryCols;
      const v = specHistory[hCol * specHistoryBins + bin] ?? 0;
      if (v < 0.24) continue;
      (v > 0.65 ? red : fg).rect(mx + c * cw + 1, y + 1, Math.max(1, cw - 2), bandH - 2);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Harmonic Overtone Grid — fundamental + integer overtone resonance bars */
export function drawOvertoneBars(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const rows = 16;
  const rh = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    const sp = specAt(frame, r / rows);
    const reps = r + 1;
    const segW = w / reps;
    const y = my + (rows - 1 - r) * rh + 2;
    for (let k = 0; k < reps; k++) {
      const fill = segW * Math.min(0.95, 0.25 + sp * 0.72);
      (sp > 0.62 || k === 0 ? red : fg).rect(mx + k * segW + 1, y, Math.max(1, fill - 2), Math.max(2, rh - 4));
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Analog Needle VU Pair — twin classic broadcast ballistic meters */
export function drawAnalogVuPair(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const channels = [
    { label: 'L', level: Math.min(1, frame.rmsLevel * 1.6 + frame.subEnergy * 0.5), cx: mx + w * 0.26 },
    { label: 'R', level: Math.min(1, frame.rmsLevel * 1.6 + frame.midEnergy * 0.5), cx: mx + w * 0.74 },
  ];
  const cy = my + h * 0.74;
  const r = Math.min(w * 0.22, h * 0.54);
  const fs = Math.max(12, Math.round(18 * s));
  ctx.font = `700 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';

  for (const ch of channels) {
    const arc = new Path2D();
    arc.arc(ch.cx, cy, r, Math.PI * 1.15, Math.PI * 1.85);
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI * (1.15 + (i / 14) * 0.7);
      arc.moveTo(ch.cx + Math.cos(a) * (r * 0.86), cy + Math.sin(a) * (r * 0.86));
      arc.lineTo(ch.cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.strokeStyle = pal.fg;
    ctx.lineWidth = Math.max(1.5, 2.4 * s);
    ctx.stroke(arc);
    // Red overload zone
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(3, 5 * s);
    ctx.beginPath();
    ctx.arc(ch.cx, cy, r * 0.93, Math.PI * 1.68, Math.PI * 1.85);
    ctx.stroke();
    // Ballistic needle
    const nAng = Math.PI * (1.15 + ch.level * 0.7);
    ctx.strokeStyle = ch.level > 0.76 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(2.5, 4 * s);
    ctx.beginPath();
    ctx.moveTo(ch.cx, cy);
    ctx.lineTo(ch.cx + Math.cos(nAng) * (r * 1.02), cy + Math.sin(nAng) * (r * 1.02));
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillText(ch.label, ch.cx, cy + 24 * s);
  }
}

/** Stacked FFT Ribbons — horizontal spectrogram slice stack */
export function drawStackedFftRibbons(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const rows = 20;
  const rh = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    const sp = specAt(frame, r / rows);
    const barW = Math.max(4, sp * w);
    const x = mx + (w - barW) * 0.5;
    (sp > 0.62 ? red : fg).rect(x, my + r * rh + 2, barW, Math.max(2, rh - 4));
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}
