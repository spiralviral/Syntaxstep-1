import { StyleRenderCtx, project3D, specAt, waveAt } from './types';

/** Maurer Rose — sharp chord network connecting petal vertices by integer step d */
export function drawMaurerRose(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.42 * vectorScale;
  const n = 2 + (Math.round(frame.lastRatio * 3) % 7);
  const d = 29 + Math.floor((phase * 2) % 68);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i <= 360; i++) {
    const k = (i * d * Math.PI) / 180;
    const r = Math.sin(n * k) * scale * (0.85 + frame.subPulse * 0.16);
    const px = cx + r * Math.cos(k + phase * 0.15);
    const py = cy + r * Math.sin(k + phase * 0.15);
    if (i === 0) fg.moveTo(px, py);
    else fg.lineTo(px, py);
  }
  for (let i = 0; i <= 360; i++) {
    const k = (i * Math.PI) / 180;
    const r = Math.sin(n * k) * scale * (0.85 + frame.subPulse * 0.16);
    const px = cx + r * Math.cos(k + phase * 0.15);
    const py = cy + r * Math.sin(k + phase * 0.15);
    if (i === 0) red.moveTo(px, py);
    else red.lineTo(px, py);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(0.9, 1.1 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.4 * s);
  ctx.stroke(red);
}

/** Lorenz Strange Attractor — real RK/Euler chaos orbit warped by sub/mid energy */
export function drawLorenzOrbit(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.52;
  const scale = Math.min(w, h) * 0.017 * vectorScale;
  let x = 0.1;
  let y = 0;
  let z = 0;
  const sigma = 10;
  const rho = 24 + frame.subEnergy * 10;
  const beta = 8 / 3;
  const dt = 0.008;

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < 1200; i++) {
    const dx = sigma * (y - x);
    const dy = x * (rho - z) - y;
    const dz = x * y - beta * z;
    x += dx * dt;
    y += dy * dt;
    z += dz * dt;
    const [px, py] = project3D(x, y, z - 25, 0.35 + phase * 0.18, phase * 0.32, cx, cy, scale, 48);
    if (i === 0) fg.moveTo(px, py);
    else if (i > 900) {
      if (i === 901) red.moveTo(px, py);
      else red.lineTo(px, py);
    } else fg.lineTo(px, py);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Fourier Epicycles — chained rotating harmonic wheels drawing waveform crest */
export function drawFourierEpicycles(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  let x = mx + w * 0.28;
  let y = my + h * 0.5;
  const baseR = Math.min(w, h) * 0.16;
  const circles = new Path2D();
  const arms = new Path2D();
  const harmonics = 7;

  for (let i = 0; i < harmonics; i++) {
    const n = i * 2 + 1;
    const sp = specAt(frame, i / harmonics);
    const r = (baseR / n) * (0.8 + sp * 1.15);
    const prevX = x;
    const prevY = y;
    const ang = n * phase * 1.3 + i * 0.4;
    x += Math.cos(ang) * r;
    y += Math.sin(ang) * r;
    circles.moveTo(prevX + r, prevY);
    circles.arc(prevX, prevY, r, 0, Math.PI * 2);
    arms.moveTo(prevX, prevY);
    arms.lineTo(x, y);
  }
  // Projected waveform ribbon
  const waveX0 = mx + w * 0.52;
  const waveSpan = w * 0.44;
  const wave = new Path2D();
  wave.moveTo(x, y);
  wave.lineTo(waveX0, y);
  for (let i = 0; i < 120; i++) {
    const t = i / 120;
    const wx = waveX0 + t * waveSpan;
    const wy = my + h * 0.5 + waveAt(frame.leftTime, t) * h * 0.34;
    wave.lineTo(wx, wy);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(circles);
  ctx.stroke(arms);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.stroke(wave);
}

/** Dual-Trace Lab Oscilloscope — phosphor CRT split A/B channel traces */
export function drawDualTraceScope(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const grid = new Path2D();
  for (let c = 0; c <= 10; c++) {
    grid.moveTo(mx + (c / 10) * w, my);
    grid.lineTo(mx + (c / 10) * w, my + h);
  }
  for (let r = 0; r <= 8; r++) {
    grid.moveTo(mx, my + (r / 8) * h);
    grid.lineTo(mx + w, my + (r / 8) * h);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(0.5, 0.7 * s);
  ctx.stroke(grid);

  const chA = new Path2D();
  const chB = new Path2D();
  const pts = 240;
  for (let i = 0; i <= pts; i++) {
    const t = i / pts;
    const x = mx + t * w;
    const ya = my + h * 0.32 - waveAt(frame.leftTime, t) * h * 0.25;
    const yb = my + h * 0.68 - waveAt(frame.rightTime, t) * h * 0.25;
    if (i === 0) {
      chA.moveTo(x, ya);
      chB.moveTo(x, yb);
    } else {
      chA.lineTo(x, ya);
      chB.lineTo(x, yb);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.stroke(chA);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.stroke(chB);
}

/** Z-Modulated XY Ring — dot-cloud circle whose brightness/size reflects amplitude */
export function drawZModRing(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const baseR = Math.min(w, h) * 0.34 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();
  const pts = 220;
  for (let i = 0; i < pts; i++) {
    const t = i / pts;
    const a = t * Math.PI * 2 + phase * 0.3;
    const amp = waveAt(frame.leftTime, t) - waveAt(frame.rightTime, t);
    const r = baseR + amp * baseR * 0.42;
    const sz = Math.max(1.5, (2 + Math.abs(amp) * 14) * s);
    (Math.abs(amp) > 0.42 ? red : fg).rect(cx + Math.cos(a) * r - sz * 0.5, cy + Math.sin(a) * r - sz * 0.5, sz, sz);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** ECG Cardiac Telemetry — sharp P-QRS-T heartbeat spikes locked to sub pulses */
export function drawEcgTelemetry(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const leads = 4;
  const lh = h / leads;
  const fg = new Path2D();
  const red = new Path2D();

  for (let l = 0; l < leads; l++) {
    const cy = my + (l + 0.5) * lh;
    const p = l === 0 ? red : fg;
    const pts = 180;
    for (let i = 0; i <= pts; i++) {
      const t = i / pts;
      const u = ((t * 3 + phase * 0.55 + l * 0.25) % 1);
      let spike = 0;
      if (u > 0.42 && u < 0.46) spike = -0.35;
      else if (u >= 0.46 && u < 0.5) spike = 1.0;
      else if (u >= 0.5 && u < 0.54) spike = -0.55;
      else if (u > 0.62 && u < 0.72) spike = 0.28 * Math.sin(((u - 0.62) / 0.1) * Math.PI);
      const y = cy - (spike * (0.6 + frame.subEnergy * 0.5) + waveAt(frame.leftTime, t) * 0.22) * lh * 0.4;
      const x = mx + t * w;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.stroke(red);
}

/** Rössler Attractor — sweeping spiral folded ribbon projection */
export function drawRosslerRibbon(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.025 * vectorScale;
  let x = 0.5;
  let y = 0.1;
  let z = 0.1;
  const a = 0.2;
  const b = 0.2;
  const c = 5.2 + frame.midEnergy * 2.1;
  const dt = 0.04;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < 950; i++) {
    const dx = -y - z;
    const dy = x + a * y;
    const dz = b + z * (x - c);
    x += dx * dt;
    y += dy * dt;
    z += dz * dt;
    const [px, py] = project3D(x, y, z - 4, 0.55 + phase * 0.16, phase * 0.24, cx, cy, scale, 40);
    if (i === 0) fg.moveTo(px, py);
    else if (z > 9) {
      red.rect(px - 1.5 * s, py - 1.5 * s, 3 * s, 3 * s);
      fg.lineTo(px, py);
    } else fg.lineTo(px, py);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Butterfly Transcendental Curve — Fay's trigonometric wing plot */
export function drawButterflyCurve(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.095 * vectorScale * (1 + frame.subPulse * 0.14);
  const fg = new Path2D();
  const red = new Path2D();
  const steps = 640;

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 12;
    const r =
      Math.exp(Math.cos(t)) -
      2 * Math.cos(4 * t + phase * 0.3) -
      Math.pow(Math.sin(t / 12), 5);
    const mod = 1 + waveAt(frame.leftTime, (i % 200) / 200) * 0.16;
    const px = cx + Math.sin(t) * r * mod * scale;
    const py = cy - Math.cos(t) * r * mod * scale;
    if (i === 0) fg.moveTo(px, py);
    else fg.lineTo(px, py);
    if (i % 20 === 0) red.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Stereo Correlation Arc — semi-circular broadcast phase arc with live needle */
export function drawCorrelationArc(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.78;
  const r = Math.min(w * 0.44, h * 0.66) * vectorScale;
  const fg = new Path2D();
  fg.arc(cx, cy, r, Math.PI, Math.PI * 2);
  fg.arc(cx, cy, r * 0.78, Math.PI, Math.PI * 2);
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI + (i / 20) * Math.PI;
    const r0 = i % 5 === 0 ? r * 0.68 : r * 0.78;
    fg.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    fg.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);

  // Live phase needle
  const nAng = Math.PI * 1.5 + frame.phaseCorrelation * Math.PI * 0.48;
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2.5, 4 * s);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(nAng) * r * 1.04, cy + Math.sin(nAng) * r * 1.04);
  ctx.stroke();

  // Bottom live waveform strip
  const wave = new Path2D();
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    const wx = mx + t * w;
    const wy = my + h * 0.88 - waveAt(frame.leftTime, t) * h * 0.08;
    if (i === 0) wave.moveTo(wx, wy);
    else wave.lineTo(wx, wy);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(wave);
}

/** 3D Torus Knot Oscilloscope — twisting p/q coil modulated by waveform */
export function drawTorusKnotScope(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.14 * vectorScale;
  const p = 3;
  const q = 5;
  const steps = 320;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const mod = 1 + waveAt(frame.leftTime, i / steps) * (0.28 + frame.subEnergy * 0.3);
    const r = (Math.cos(q * t) + 2) * mod;
    const x = r * Math.cos(p * t);
    const y = r * Math.sin(p * t);
    const z = -Math.sin(q * t) * 1.4;
    const [px, py] = project3D(x, y, z, phase * 0.3, phase * 0.48, cx, cy, scale, 7);
    if (i === 0) fg.moveTo(px, py);
    else fg.lineTo(px, py);
    if (i % 10 === 0) red.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
