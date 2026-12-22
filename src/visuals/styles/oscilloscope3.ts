import { StyleRenderCtx, project3D, specAt, waveAt } from './types';

/** Spirograph Hypotrochoid — rolling inner gear harmonic rosette */
export function drawSpirographGear(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.36 * vectorScale;
  const r = R * (0.28 + frame.spectralCentroid * 0.2);
  const d = r * (0.75 + frame.subEnergy * 0.65);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i <= 520; i++) {
    const t = i * 0.08 + phase * 0.2;
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    if (i === 0) fg.moveTo(cx + x, cy + y);
    else fg.lineTo(cx + x, cy + y);
    if (i % 26 === 0) red.rect(cx + x - 2 * s, cy + y - 2 * s, 4 * s, 4 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Aizawa Attractor — 3D sculpted apple-shaped chaotic orbit */
export function drawAizawaOrbit(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.26 * vectorScale;
  let x = 0.1;
  let y = 0;
  let z = 0;
  const a = 0.95;
  const b = 0.7;
  const c = 0.6;
  const d = 3.5;
  const e = 0.25 + frame.subEnergy * 0.12;
  const f = 0.1;
  const dt = 0.015;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < 950; i++) {
    const dx = (z - b) * x - d * y;
    const dy = d * x + (z - b) * y;
    const dz = c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x;
    x += dx * dt;
    y += dy * dt;
    z += dz * dt;
    const [px, py] = project3D(x, y, z - 0.6, phase * 0.28, phase * 0.36, cx, cy, scale, 4.5);
    if (i === 0) fg.moveTo(px, py);
    else fg.lineTo(px, py);
    if (i % 15 === 0) red.rect(px - 1.5 * s, py - 1.5 * s, 3 * s, 3 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Multi-Channel EEG Array — 8 stacked brainwave telemetry strips */
export function drawEegBands(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const channels = 8;
  const chH = h / channels;
  const fg = new Path2D();
  const red = new Path2D();

  for (let ch = 0; ch < channels; ch++) {
    const cy = my + (ch + 0.5) * chH;
    const sp = specAt(frame, ch / channels);
    const hot = sp > 0.62;
    const p = hot ? red : fg;
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const wv = waveAt(ch % 2 === 0 ? frame.leftTime : frame.rightTime, t);
      const y = cy + (wv * 0.5 + Math.sin(t * (14 + ch * 5) + phase * 4) * sp * 0.5) * chH * 0.42;
      if (i === 0) p.moveTo(mx + t * w, y);
      else p.lineTo(mx + t * w, y);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(red);
}

/** Gielis Superformula — morphing organic radial symmetry equation */
export function drawSuperformula(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.36 * vectorScale;
  const m = 4 + Math.round(frame.spectralCentroid * 10);
  const layers = 4;

  for (let l = 0; l < layers; l++) {
    const p = new Path2D();
    const n1 = 0.6 + l * 0.45 + frame.subEnergy * 0.8;
    const n2 = 1.2 + Math.sin(phase + l) * 0.6;
    const n3 = 1.2 + Math.cos(phase * 0.7 + l) * 0.6;
    for (let i = 0; i <= 240; i++) {
      const phi = (i / 240) * Math.PI * 2;
      const t1 = Math.pow(Math.abs(Math.cos((m * phi) / 4)), n2);
      const t2 = Math.pow(Math.abs(Math.sin((m * phi) / 4)), n3);
      const r = Math.pow(Math.max(1e-4, t1 + t2), -1 / n1);
      const rad = Math.min(1.2, r) * scale * (0.38 + l * 0.2);
      const px = cx + Math.cos(phi + phase * 0.2 * (l % 2 === 0 ? 1 : -1)) * rad;
      const py = cy + Math.sin(phi + phase * 0.2 * (l % 2 === 0 ? 1 : -1)) * rad;
      if (i === 0) p.moveTo(px, py);
      else p.lineTo(px, py);
    }
    ctx.strokeStyle = l === layers - 1 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1.2, (l === layers - 1 ? 2.4 : 1.4) * s);
    ctx.stroke(p);
  }
}

/** Ribbon Waveform Trail — layered oscillating acoustic silk bands */
export function drawWaveformRibbons(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const bands = Math.round(8 + complexity * 8);
  const fg = new Path2D();
  const red = new Path2D();
  for (let b = 0; b < bands; b++) {
    const bt = b / bands;
    const baseY = my + h * (0.14 + bt * 0.72);
    const target = b % 3 === 0 ? red : fg;
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const wv = waveAt(frame.leftTime, (t + bt * 0.35) % 1);
      const y = baseY + (wv * 0.7 + Math.sin(t * 8 + phase + b) * 0.3) * h * 0.11;
      if (i === 0) target.moveTo(mx + t * w, y);
      else target.lineTo(mx + t * w, y);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Differential Phase Loop — derivative (dx/dt vs x) velocity portrait */
export function drawVelocityLoop(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.4 * vectorScale;
  const p = new Path2D();
  const red = new Path2D();
  const len = frame.leftTime.length;
  for (let i = 1; i < len; i += 2) {
    const x = frame.leftTime[i];
    const v = (frame.leftTime[i] - frame.leftTime[i - 1]) * 4.5;
    const px = cx + x * scale;
    const py = cy - Math.max(-1, Math.min(1, v)) * scale;
    if (i === 1) p.moveTo(px, py);
    else p.lineTo(px, py);
    if (Math.abs(v) > 0.75) red.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(p);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Stereo Polar Flower — symmetrical mirrored polar harmonic envelope */
export function drawPolarFlower(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.42 * vectorScale;
  const petals = 4 + (Math.round(frame.lastRatio * 2) % 6);
  const p = new Path2D();
  const red = new Path2D();

  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    const sp = specAt(frame, Math.abs(Math.sin(a * petals * 0.5)));
    const r = maxR * (0.28 + 0.68 * Math.abs(Math.cos(a * petals * 0.5 + phase * 0.4)) * (0.65 + sp * 0.55));
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) p.moveTo(px, py);
    else p.lineTo(px, py);
    if (i % 6 === 0 && sp > 0.45) red.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.stroke(p);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Vector Compass Needle — magnetic stereo azimuth dial with trail ticks */
export function drawStereoCompass(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const r = Math.min(w, h) * 0.42 * vectorScale;
  const fg = new Path2D();
  fg.arc(cx, cy, r, 0, Math.PI * 2);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const len = i % 6 === 0 ? 18 * s : 7 * s;
    fg.moveTo(cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len));
    fg.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);

  const l = frame.rmsLevel;
  const ang = Math.atan2(frame.midEnergy - frame.subEnergy, frame.phaseCorrelation) + Math.sin(phase * 0.5) * 0.2;
  const nr = r * (0.52 + l * 0.42);
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(ang) * nr, cy + Math.sin(ang) * nr);
  ctx.lineTo(cx + Math.cos(ang + 2.7) * 22 * s, cy + Math.sin(ang + 2.7) * 22 * s);
  ctx.lineTo(cx + Math.cos(ang - 2.7) * 22 * s, cy + Math.sin(ang - 2.7) * 22 * s);
  ctx.closePath();
  ctx.fill();
}

/** Envelope Scope — upper/lower peak crest envelope framing raw signal */
export function drawEnvelopeScope(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s } = rc;
  const cy = my + h * 0.5;
  const amp = h * 0.42;
  const fill = new Path2D();
  const ridge = new Path2D();
  const bins = 96;

  for (let i = 0; i < bins; i++) {
    const t = i / bins;
    const x = mx + t * w;
    const bw = Math.max(1, (w / bins) * 0.72);
    const e = Math.max(0.03, Math.abs(waveAt(frame.leftTime, t)) * 0.65 + specAt(frame, t) * 0.55);
    fill.rect(x, cy - e * amp, bw, e * amp * 2);
    if (i === 0) ridge.moveTo(x, cy - e * amp);
    else ridge.lineTo(x, cy - e * amp);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fill);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.stroke(ridge);
}

/** Sub-Harmonic Helix Tube — double-twisted 3D ribbon oscilloscope */
export function drawHelixTubeScope(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const fg = new Path2D();
  const red = new Path2D();
  const pts = 180;
  for (let i = 0; i < pts; i++) {
    const t = i / pts;
    const x = mx + t * w;
    const sp = specAt(frame, t);
    const rad = h * (0.14 + sp * 0.22);
    const y1 = my + h * 0.5 + Math.sin(t * 14 + phase * 2.2) * rad;
    const y2 = my + h * 0.5 - Math.sin(t * 14 + phase * 2.2) * rad;
    if (i % 3 === 0) {
      (sp > 0.58 ? red : fg).moveTo(x, y1);
      (sp > 0.58 ? red : fg).lineTo(x, y2);
    }
    red.rect(x - 1.5 * s, y1 - 1.5 * s, 3 * s, 3 * s);
    fg.rect(x - 1.5 * s, y2 - 1.5 * s, 3 * s, 3 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
