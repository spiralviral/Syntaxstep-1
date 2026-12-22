import { StyleRenderCtx, project3D, specAt, waveAt } from './types';

/** 15: 3D Lissajous Knot — rotating harmonic ribbon driven by ratio & stereo L/R */
export function drawLissajousKnot(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.36 * vectorScale;
  const fx = 2 + Math.round(frame.lastRatio * 2);
  const fy = 3 + (frame.subPulse > 0.6 ? 1 : 0);
  const fz = 5;
  const steps = 260;

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const mod = 1 + waveAt(frame.leftTime, i / steps) * (0.28 + frame.subEnergy * 0.35);
    const x = Math.sin(fx * t + phase) * mod;
    const y = Math.sin(fy * t + phase * 0.7) * mod;
    const z = Math.cos(fz * t - phase * 0.5) * 0.8;
    const [px, py] = project3D(x, y, z, phase * 0.35, phase * 0.55, cx, cy, scale);
    if (i === 0) fg.moveTo(px, py);
    else fg.lineTo(px, py);
    if (i % 8 === 0) {
      red.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 16: Broadcast M/S Goniometer — 45°-rotated stereo phase field */
export function drawPhaseGoniometer(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const r = Math.min(w, h) * 0.41 * vectorScale;

  const grid = new Path2D();
  grid.arc(cx, cy, r, 0, Math.PI * 2);
  grid.moveTo(cx - r, cy);
  grid.lineTo(cx + r, cy);
  grid.moveTo(cx, cy - r);
  grid.lineTo(cx, cy + r);
  const d = r * Math.SQRT1_2;
  grid.moveTo(cx - d, cy - d);
  grid.lineTo(cx + d, cy + d);
  grid.moveTo(cx + d, cy - d);
  grid.lineTo(cx - d, cy + d);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(grid);

  const trace = new Path2D();
  const hot = new Path2D();
  const len = frame.leftTime.length;
  for (let i = 0; i < len; i += 2) {
    const l = frame.leftTime[i];
    const ri = frame.rightTime[i];
    const mid = (l + ri) * 0.7071;
    const side = (l - ri) * 0.7071;
    const px = cx + side * r * 1.1;
    const py = cy - mid * r * 1.1;
    if (i === 0) trace.moveTo(px, py);
    else trace.lineTo(px, py);
    if (Math.hypot(l, ri) > 0.72) hot.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
  }
  ctx.strokeStyle = frame.phaseCorrelation < 0 ? pal.accent : pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(trace);
  ctx.fillStyle = pal.accent;
  ctx.fill(hot);

  // Labels
  ctx.font = `600 ${Math.max(10, Math.round(13 * s))}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'center';
  ctx.fillText('M (+)', cx, cy - r - 8 * s);
  ctx.fillText('L', cx - d - 12 * s, cy - d - 6 * s);
  ctx.fillText('R', cx + d + 12 * s, cy - d - 6 * s);
}

/** 17: Polar Oscilloscope — concentric circular stereo waveform stack */
export function drawPolarOscilloscope(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.42 * vectorScale;
  const rings = Math.round(5 + complexity * 6);
  const pts = 160;

  for (let ri = 0; ri < rings; ri++) {
    const baseR = maxR * (0.2 + (ri / Math.max(1, rings - 1)) * 0.76) * (1 + frame.subPulse * 0.08);
    const p = new Path2D();
    for (let i = 0; i <= pts; i++) {
      const t = i / pts;
      const a = t * Math.PI * 2 + phase * (ri % 2 === 0 ? 0.3 : -0.25);
      const wv = waveAt(ri % 2 === 0 ? frame.leftTime : frame.rightTime, t);
      const sp = specAt(frame, Math.abs(Math.sin(t * Math.PI + ri * 0.3)));
      const rad = baseR + (wv * 0.22 + sp * 0.14) * maxR * (0.4 + ri * 0.08);
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) p.moveTo(px, py);
      else p.lineTo(px, py);
    }
    ctx.strokeStyle = ri === rings - 1 || (ri === 0 && frame.subPulse > 0.55) ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1, (ri === rings - 1 ? 2.2 : 1.2) * s);
    ctx.stroke(p);
  }
}

/** 18: Stacked Ridge Plot (Pulsar / Joy Division) with strict occlusion */
export function drawJoyDivision(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr, complexity } = rc;
  const rows = Math.round(24 + complexity * 20);
  const rowGap = (h * 0.78) / rows;
  const baseTop = my + h * 0.16;
  const cols = 64;
  const xStart = mx + w * 0.06;
  const xSpan = w * 0.88;

  for (let r = 0; r < rows; r++) {
    const hCol = (specHistoryPtr - rows + r + specHistoryCols * 2) % specHistoryCols;
    const baseY = baseTop + r * rowGap;
    const ridge = new Path2D();
    let maxV = 0;
    ridge.moveTo(xStart, baseY);
    for (let c = 0; c <= cols; c++) {
      const t = c / cols;
      const env = Math.pow(Math.sin(t * Math.PI), 1.6);
      const bin = Math.floor(t * (specHistoryBins - 1));
      const v = specHistory[hCol * specHistoryBins + bin] ?? 0;
      const liveBoost = r === rows - 1 ? specAt(frame, t) * 0.85 : 0;
      const elev = Math.max(v, liveBoost) * env * rowGap * 4.4;
      if (v > maxV) maxV = v;
      ridge.lineTo(xStart + t * xSpan, baseY - elev);
    }
    ridge.lineTo(xStart + xSpan, baseY + rowGap * 0.4);
    ridge.lineTo(xStart, baseY + rowGap * 0.4);
    ridge.closePath();

    ctx.fillStyle = pal.bg;
    ctx.fill(ridge);
    ctx.strokeStyle = r === rows - 1 || maxV > 0.72 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1, (r === rows - 1 ? 2.2 : 1.3) * s);
    ctx.stroke(ridge);
  }
}

/** 19: Stereo Mirror Ribbons — bilateral waveform bands with notch slicing */
export function drawMirrorRibbons(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const ribbons = Math.round(4 + complexity * 4);
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < ribbons; r++) {
    const spread = ((r + 0.5) / ribbons) * (h * 0.46);
    const pts = 96;
    const isAccent = r === 0 || (r === ribbons - 1 && frame.subPulse > 0.55);
    const target = isAccent ? red : fg;
    for (let dir of [-1, 1]) {
      const baseY = cy + dir * spread;
      for (let i = 0; i < pts; i++) {
        const t = i / pts;
        const wv = waveAt(dir < 0 ? frame.leftTime : frame.rightTime, t);
        const sp = specAt(frame, t);
        const x = mx + t * w;
        const bh = Math.max(1.5, (Math.abs(wv) * 0.65 + sp * 0.45) * (h / ribbons) * 0.88);
        if (i % 6 === 0 && Math.abs(wv) > 0.4) {
          red.rect(x, baseY - bh * 0.5, Math.max(2, (w / pts) * 0.75), bh);
        } else {
          target.rect(x, baseY - bh * 0.5, Math.max(1.5, (w / pts) * 0.8), bh);
        }
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);

  // Center pulse spine
  ctx.fillStyle = pal.accent;
  ctx.fillRect(cx - 1.5 * s, my + Math.sin(phase) * h * 0.08, Math.max(2, 3 * s), h * 0.84);
}

/** 20: Harmonograph Pendulum — damped coupled oscillator drawing */
export function drawHarmonicPendulum(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.4 * vectorScale;
  const r1 = 2 + (frame.lastRatio % 3);
  const r2 = 3 + frame.midEnergy * 0.5;
  const decay = 0.0018 + (1 - frame.rmsLevel) * 0.0022;

  const fg = new Path2D();
  const red = new Path2D();
  const iters = 480;
  for (let i = 0; i < iters; i++) {
    const t = i * 0.048;
    const damp = Math.exp(-decay * i);
    const x =
      (Math.sin(t * r1 + phase) * 0.62 + Math.sin(t * (r1 + 0.02) - phase * 0.4) * 0.38) * damp;
    const y =
      (Math.cos(t * r2 - phase * 0.6) * 0.62 + Math.sin(t * (r2 * 0.5) + phase) * 0.38) * damp;
    const px = cx + x * scale;
    const py = cy + y * scale;
    if (i === 0) {
      fg.moveTo(px, py);
      red.moveTo(px, py);
    } else if (i < 90) {
      red.lineTo(px, py);
    } else {
      fg.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** 21: Attractor Phase Portrait — time-delay embedding (x[n], x[n+k]) */
export function drawPhasePortrait(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.4 * vectorScale;
  const delay = Math.max(4, Math.min(48, Math.round(8 + frame.spectralCentroid * 34)));

  const axis = new Path2D();
  axis.moveTo(mx, cy);
  axis.lineTo(mx + w, cy);
  axis.moveTo(cx, my);
  axis.lineTo(cx, my + h);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(axis);

  const curve = new Path2D();
  const dots = new Path2D();
  const len = frame.leftTime.length - delay;
  for (let i = 0; i < len; i += 2) {
    const x = frame.leftTime[i];
    const y = frame.leftTime[i + delay];
    const px = cx + x * scale * 1.15;
    const py = cy - y * scale * 1.15;
    if (i === 0) curve.moveTo(px, py);
    else curve.lineTo(px, py);
    if (i % 12 === 0) dots.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.7 * s);
  ctx.stroke(curve);
  ctx.fillStyle = pal.accent;
  ctx.fill(dots);
}
