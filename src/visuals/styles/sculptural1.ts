import { StyleRenderCtx, project3D, specAt, waveAt } from './types';

/** Klein Bottle — twisted figure-8 immersion in wireframe meridians & parallels */
export function drawKleinBottle(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.145 * vectorScale * (1 + frame.subPulse * 0.12);
  const rx = phase * 0.27 + frame.midEnergy * 0.5;
  const ry = phase * 0.41;
  const uSteps = Math.round(28 + complexity * 14);
  const vSteps = Math.round(14 + complexity * 8);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < uSteps; i++) {
    const u = (i / uSteps) * Math.PI * 2;
    const sp = specAt(frame, i / uSteps);
    const target = sp > 0.6 || i % 7 === 0 ? red : fg;
    const r = 2.0 + 0.7 * Math.cos(u * 0.5) * (1 + sp * 0.45);
    for (let j = 0; j <= vSteps; j++) {
      const v = (j / vSteps) * Math.PI * 2;
      const cosU2 = Math.cos(u * 0.5);
      const sinU2 = Math.sin(u * 0.5);
      const term = r + cosU2 * Math.sin(v) - sinU2 * Math.sin(2 * v);
      const x = term * Math.cos(u);
      const y = term * Math.sin(u);
      const z = (sinU2 * Math.sin(v) + cosU2 * Math.sin(2 * v)) * (1.2 + frame.highEnergy * 0.4);
      const [px, py] = project3D(x, y, z, rx, ry, cx, cy, scale, 6.2);
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(red);
}

/** Enneper Saddle — intersecting minimal parabolic saddle surface */
export function drawEnneperSurface(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.11 * vectorScale;
  const rx = 0.55 + Math.sin(phase * 0.33) * 0.45;
  const ry = phase * 0.35;
  const lines = Math.round(14 + complexity * 8);
  const segs = 32;
  const fg = new Path2D();
  const red = new Path2D();
  const lim = 1.42 + frame.subEnergy * 0.28;

  for (let i = 0; i <= lines; i++) {
    const u = -lim + (i / lines) * lim * 2;
    const sp = specAt(frame, i / lines);
    const target = sp > 0.62 || i === Math.floor(lines / 2) ? red : fg;
    for (let j = 0; j <= segs; j++) {
      const v = -lim + (j / segs) * lim * 2;
      const x = u - (u * u * u) / 3 + u * v * v;
      const y = v - (v * v * v) / 3 + v * u * u;
      const z = (u * u - v * v) * (1 + frame.midEnergy * 0.35);
      const [px, py] = project3D(x, y, z, rx, ry, cx, cy, scale, 7.5);
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  for (let j = 0; j <= lines; j++) {
    const v = -lim + (j / lines) * lim * 2;
    for (let i = 0; i <= segs; i++) {
      const u = -lim + (i / segs) * lim * 2;
      const x = u - (u * u * u) / 3 + u * v * v;
      const y = v - (v * v * v) / 3 + v * u * u;
      const z = (u * u - v * v) * (1 + frame.midEnergy * 0.35);
      const [px, py] = project3D(x, y, z, rx, ry, cx, cy, scale, 7.5);
      if (i === 0) fg.moveTo(px, py);
      else fg.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Clifford Torus — 4D stereographic flat torus rotating on double planes */
export function drawCliffordTorus(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.28 * vectorScale * (1 + frame.subPulse * 0.14);
  const aXW = phase * 0.31 + frame.phaseCorrelation * 0.4;
  const aYZ = phase * 0.22;
  const loops = Math.round(18 + complexity * 14);
  const segs = 40;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < loops; i++) {
    const phi = (i / loops) * Math.PI * 2;
    const sp = specAt(frame, i / loops);
    const target = sp > 0.6 || i % 6 === 0 ? red : fg;
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      let x = Math.cos(th) * 0.707;
      let y = Math.sin(th) * 0.707;
      let z = Math.cos(phi) * 0.707;
      let ww = Math.sin(phi) * 0.707;
      // 4D XW rotation
      const nx = x * Math.cos(aXW) - ww * Math.sin(aXW);
      const nw = x * Math.sin(aXW) + ww * Math.cos(aXW);
      x = nx;
      ww = nw;
      // 4D YZ rotation
      const ny = y * Math.cos(aYZ) - z * Math.sin(aYZ);
      const nz = y * Math.sin(aYZ) + z * Math.cos(aYZ);
      y = ny;
      z = nz;
      const denom = Math.max(0.35, 1.85 - ww);
      const px = cx + (x / denom) * scale;
      const py = cy + (y / denom) * scale;
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Boy's Surface — three-fold symmetric immersion of real projective plane */
export function drawBoySurface(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.34 * vectorScale;
  const rx = phase * 0.24;
  const ry = phase * 0.37;
  const rings = Math.round(16 + complexity * 12);
  const segs = 48;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 1; r <= rings; r++) {
    const u = (r / rings) * Math.PI * 0.5;
    const sp = specAt(frame, r / rings);
    const target = sp > 0.6 || r % 5 === 0 ? red : fg;
    const sinU = Math.sin(u);
    const cosU = Math.cos(u);
    for (let j = 0; j <= segs; j++) {
      const v = (j / segs) * Math.PI * 2;
      const a = Math.SQRT2 * cosU * cosU * Math.cos(2 * v) + cosU * Math.sin(v);
      const b = Math.SQRT2 * cosU * cosU * Math.sin(2 * v) - cosU * Math.cos(v);
      const c = 3 * cosU * cosU;
      const d = Math.max(0.45, 2 - Math.SQRT2 * Math.sin(3 * v) * Math.sin(2 * u));
      const [px, py] = project3D((a / d) * (1 + sinU * 0.15), (b / d) * (1 + sp * 0.18), (c / d) - 1.2, rx, ry, cx, cy, scale, 4.6);
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Catenoid Helix — morphing minimal soap-film surface between catenoid & helicoid */
export function drawCatenoidHelix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.17 * vectorScale;
  const theta = phase * 0.5 + frame.subEnergy * 1.4;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const rx = 0.42 + Math.sin(phase * 0.25) * 0.28;
  const ry = phase * 0.3;
  const uLines = Math.round(14 + complexity * 10);
  const vLines = 28;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i <= uLines; i++) {
    const u = -1.25 + (i / uLines) * 2.5;
    const sp = specAt(frame, i / uLines);
    const target = sp > 0.62 || i % 4 === 0 ? red : fg;
    for (let j = 0; j <= vLines; j++) {
      const v = -Math.PI + (j / vLines) * Math.PI * 2;
      const x = cosT * Math.sinh(v) * Math.sin(u) + sinT * Math.cosh(v) * Math.cos(u);
      const y = -cosT * Math.sinh(v) * Math.cos(u) + sinT * Math.cosh(v) * Math.sin(u);
      const z = u * cosT + v * sinT;
      const [px, py] = project3D(x * 0.35, y * 0.35, z * 0.45, rx, ry, cx, cy, scale, 4.8);
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Calabi-Yau Fold — complex manifold cross-section with n-fold harmonic petals */
export function drawCalabiFold(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.28 * vectorScale;
  const n = 5;
  const fg = new Path2D();
  const red = new Path2D();
  const rx = phase * 0.22;
  const ry = phase * 0.31;
  const steps = Math.round(14 + complexity * 10);

  for (let k1 = 0; k1 < n; k1++) {
    for (let k2 = 0; k2 < n; k2++) {
      const sp = specAt(frame, (k1 * n + k2) / (n * n));
      const target = (k1 + k2) % 3 === 0 || sp > 0.62 ? red : fg;
      const p1 = (Math.PI * 2 * k1) / n;
      const p2 = (Math.PI * 2 * k2) / n;
      for (let i = 0; i <= steps; i++) {
        const u = -0.85 + (i / steps) * 1.7;
        const v = Math.sin(phase * 0.4 + u * 2) * 0.55;
        const c1r = Math.cosh(u) * Math.cos(v);
        const c1i = Math.sinh(u) * Math.sin(v);
        const r = Math.pow(Math.hypot(c1r, c1i) + 0.01, 2 / n);
        const ang = (Math.atan2(c1i, c1r) * 2) / n + p1;
        const z = r * Math.cos(ang);
        const y = r * Math.sin(ang);
        const x = Math.cos(p2 + u) * (0.45 + sp * 0.45);
        const [px, py] = project3D(x, y, z, rx, ry, cx, cy, scale, 4.5);
        if (i === 0) target.moveTo(px, py);
        else target.lineTo(px, py);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(red);
}

/** Dini Pseudosphere — twisted constant-negative-curvature logarithmic helix */
export function drawDiniPseudosphere(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.25 * vectorScale;
  const rx = 0.68;
  const ry = phase * 0.34;
  const coils = Math.round(14 + complexity * 10);
  const segs = 40;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < coils; i++) {
    const v = 0.14 + (i / coils) * 1.65;
    const sp = specAt(frame, i / coils);
    const target = sp > 0.62 || i % 4 === 0 ? red : fg;
    for (let j = 0; j <= segs; j++) {
      const u = (j / segs) * Math.PI * 5;
      const rad = Math.sin(v) * (1 + sp * 0.25);
      const x = rad * Math.cos(u);
      const z = rad * Math.sin(u);
      const y = (Math.cos(v) + Math.log(Math.tan(v * 0.5)) + 0.22 * u) * 0.55 + 0.2;
      const [px, py] = project3D(x, y, z, rx, ry, cx, cy, scale, 4.8);
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Steiner Roman Surface — triple-lobed self-intersecting tetrahedral contour */
export function drawRomanSteiner(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.4 * vectorScale * (1 + frame.subPulse * 0.12);
  const rx = phase * 0.28;
  const ry = phase * 0.36;
  const rings = Math.round(16 + complexity * 12);
  const segs = 40;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < rings; i++) {
    const u = (i / rings) * Math.PI;
    const sp = specAt(frame, i / rings);
    const target = sp > 0.6 || i % 5 === 0 ? red : fg;
    for (let j = 0; j <= segs; j++) {
      const v = (j / segs) * Math.PI;
      const x = Math.sin(2 * u) * Math.pow(Math.cos(v), 2);
      const y = Math.sin(u) * Math.sin(2 * v);
      const z = Math.cos(u) * Math.sin(2 * v);
      const [px, py] = project3D(x, y, z, rx, ry, cx, cy, scale, 4.2);
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Riley Vortex — Bridget Riley optical checkerboard swirl pulsing to beat */
export function drawRileyTunnel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.hypot(w, h) * 0.54;
  const rings = Math.round(14 + complexity * 8);
  const sectors = 20;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rings; r++) {
    const t0 = r / rings;
    const t1 = (r + 1) / rings;
    const r0 = Math.pow(t0, 1.65) * maxR;
    const r1 = Math.pow(t1, 1.65) * maxR;
    const sp = specAt(frame, t0);
    const twist = Math.sin(t0 * 5 - phase * 1.4) * (0.4 + sp * 0.6);
    for (let k = 0; k < sectors; k++) {
      if ((k + r) % 2 !== 0) continue;
      const a0 = (k / sectors) * Math.PI * 2 + twist;
      const a1 = ((k + 1) / sectors) * Math.PI * 2 + twist;
      const target = (r % 6 === 0 && sp > 0.45) || (r === rings - 1 && k % 4 === 0) ? red : fg;
      target.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0);
      target.lineTo(cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1);
      target.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
      target.lineTo(cx + Math.cos(a1) * r0, cy + Math.sin(a1) * r0);
      target.closePath();
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void waveAt;
  void s;
}

/** Escher Droste Spiral — infinite logarithmic square recursion zooming on kick */
export function drawEscherSpiral(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxS = Math.min(w, h) * 0.96 * vectorScale;
  const frames = 28;
  const zoom = (phase * 0.45 + frame.subEnergy * 0.25) % 1;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < frames; i++) {
    const t = ((i + zoom) / frames);
    const sz = maxS * Math.pow(0.06, 1 - t);
    const ang = t * Math.PI * 2.2 + frame.phaseCorrelation * 0.25;
    const sp = specAt(frame, t);
    const target = sp > 0.6 || i % 5 === 0 ? red : fg;
    const hs = sz * 0.5;
    for (let k = 0; k < 4; k++) {
      const a = ang + k * (Math.PI * 0.5) + Math.PI * 0.25;
      const px = cx + Math.cos(a) * hs * Math.SQRT2;
      const py = cy + Math.sin(a) * hs * Math.SQRT2;
      if (k === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
    target.closePath();
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.5, 2.6 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3.6 * s);
  ctx.stroke(red);
}
