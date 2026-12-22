import { StyleRenderCtx, project3D, specAt } from './types';

/** Kinetic Louvers — 3D architectural wave wall of pivoting specular blades */
export function drawKineticLouvers(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(18 + complexity * 14);
  const rows = Math.round(14 + complexity * 10);
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    const rt = r / rows;
    for (let c = 0; c < cols; c++) {
      const ct = c / cols;
      const sp = specAt(frame, (ct + rt) * 0.5);
      const wave = Math.sin(ct * 6 + phase * 1.6 + Math.cos(rt * 5 - phase * 0.9));
      const tilt = Math.abs(wave) * (0.3 + sp * 0.7);
      const x = mx + c * cw + 2 * s;
      const y = my + (r + 0.5) * ch;
      const bh = Math.max(2, ch * tilt * 0.85);
      const bw = Math.max(2, cw - 4 * s);
      (tilt > 0.76 || sp > 0.68 ? red : fg).rect(x, y - bh * 0.5, bw, bh);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Möbius Diamond Lattice — perforated topological belt twisting inside horizon */
export function drawMoebiusLattice(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.23 * vectorScale;
  const rx = 0.6 + Math.sin(phase * 0.28) * 0.35;
  const ry = phase * 0.4;
  const uN = Math.round(40 + complexity * 24);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < uN; i++) {
    const u0 = (i / uN) * Math.PI * 2;
    const u1 = ((i + 1) / uN) * Math.PI * 2;
    const sp = specAt(frame, i / uN);
    const halfW = 0.48 + sp * 0.34;
    const pA = [
      (1 + halfW * Math.cos(u0 * 0.5)) * Math.cos(u0),
      (1 + halfW * Math.cos(u0 * 0.5)) * Math.sin(u0),
      halfW * Math.sin(u0 * 0.5),
    ];
    const pB = [
      (1 - halfW * Math.cos(u0 * 0.5)) * Math.cos(u0),
      (1 - halfW * Math.cos(u0 * 0.5)) * Math.sin(u0),
      -halfW * Math.sin(u0 * 0.5),
    ];
    const pC = [
      (1 - halfW * Math.cos(u1 * 0.5)) * Math.cos(u1),
      (1 - halfW * Math.cos(u1 * 0.5)) * Math.sin(u1),
      -halfW * Math.sin(u1 * 0.5),
    ];
    const [ax, ay] = project3D(pA[0], pA[1], pA[2], rx, ry, cx, cy, scale, 4.5);
    const [bx, by] = project3D(pB[0], pB[1], pB[2], rx, ry, cx, cy, scale, 4.5);
    const [cxp, cyp] = project3D(pC[0], pC[1], pC[2], rx, ry, cx, cy, scale, 4.5);
    const target = sp > 0.6 || i % 6 === 0 ? red : fg;
    target.moveTo(ax, ay);
    target.lineTo(bx, by);
    target.lineTo(cxp, cyp);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.5 * s);
  ctx.stroke(red);
}

/** Geodesic Crown — counter-tilting nested polyhedral cages with red chords */
export function drawGeodesicCrown(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.34 * vectorScale;
  const shells = 3;
  const phi = (1 + Math.sqrt(5)) * 0.5;
  const rawVerts: Array<[number, number, number]> = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const fg = new Path2D();
  const red = new Path2D();

  for (let sh = 0; sh < shells; sh++) {
    const rScale = (0.45 + sh * 0.32) * (1 + frame.subPulse * 0.08 * (sh + 1));
    const rx = phase * (0.28 + sh * 0.14) * (sh % 2 === 0 ? 1 : -1);
    const ry = phase * (0.4 - sh * 0.12);
    const pts = rawVerts.map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return project3D((x / len) * rScale, (y / len) * rScale, (z / len) * rScale, rx, ry, cx, cy, scale, 4.2);
    });
    const target = sh === 1 ? red : fg;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(
          rawVerts[i][0] - rawVerts[j][0],
          rawVerts[i][1] - rawVerts[j][1],
          rawVerts[i][2] - rawVerts[j][2]
        );
        if (d < 2.2) {
          target.moveTo(pts[i][0], pts[i][1]);
          target.lineTo(pts[j][0], pts[j][1]);
        }
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.5 * s);
  ctx.stroke(red);
}

/** Anamorphic Horizon Grid — curved perspective lattice snapping flat on drops */
export function drawAnomorphicGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const cols = Math.round(20 + complexity * 14);
  const rows = Math.round(14 + complexity * 10);
  const warp = 0.45 + frame.subEnergy * 1.4 + frame.clickPulse * 0.5;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r <= rows; r++) {
    const rt = r / rows - 0.5;
    const target = Math.abs(rt) < 0.04 || r % 5 === 0 ? red : fg;
    for (let c = 0; c <= cols * 2; c++) {
      const ct = c / (cols * 2) - 0.5;
      const dist = Math.hypot(ct, rt);
      const bend = 1 + warp * dist * dist * Math.sin(phase * 0.9 + dist * 6);
      const px = cx + ct * w * bend;
      const py = cy + rt * h * bend;
      if (c === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  for (let c = 0; c <= cols; c++) {
    const ct = c / cols - 0.5;
    const target = Math.abs(ct) < 0.03 ? red : fg;
    for (let r = 0; r <= rows * 2; r++) {
      const rt = r / (rows * 2) - 0.5;
      const dist = Math.hypot(ct, rt);
      const bend = 1 + warp * dist * dist * Math.sin(phase * 0.9 + dist * 6);
      const px = cx + ct * w * bend;
      const py = cy + rt * h * bend;
      if (r === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.4 * s);
  ctx.stroke(red);
}

/** Young's Multi-Slit Diffraction — crisp interference fringes across spectrum */
export function drawSlitDiffraction(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(96 + complexity * 80);
  const cw = w / cols;
  const nSlits = 3 + Math.round(frame.midEnergy * 4);
  const k = 28 + frame.highEnergy * 26;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < cols; i++) {
    const t = i / cols - 0.5;
    const sp = specAt(frame, Math.abs(t * 2));
    const u = Math.sin(t * k + phase * 0.5) * 0.5;
    const num = Math.sin(nSlits * u);
    const den = Math.sin(u);
    const intensity = Math.abs(den) < 1e-3 ? 1 : Math.pow(Math.abs(num / (nSlits * den)), 1.4);
    const barH = Math.max(4 * s, (intensity * 0.78 + sp * 0.28) * h * 0.92);
    const target = intensity > 0.78 ? red : fg;
    target.rect(mx + i * cw, my + (h - barH) * 0.5, Math.max(1, cw - 1), barH);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Cardioid Caustic Envelope — optical mirror reflection chords forming sharp caustics */
export function drawCausticEnvelope(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.44 * vectorScale;
  const count = Math.round(96 + complexity * 100);
  const mult = 2 + Math.floor((phase * 0.16) % 4) + frame.subEnergy * 0.6;
  const fg = new Path2D();
  const red = new Path2D();

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < count; i++) {
    const a1 = (i / count) * Math.PI * 2 + phase * 0.12;
    const a2 = a1 * mult;
    const sp = specAt(frame, i / count);
    const target = sp > 0.62 || i % 12 === 0 ? red : fg;
    target.moveTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
    target.lineTo(cx + Math.cos(a2) * R, cy + Math.sin(a2) * R);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(0.8, 1.1 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(red);
}

/** Apollonian Tangent Gasket — recursively packed circle clusters pulsing to FFT */
export function drawApollonianGasket(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.44 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();

  const recurse = (x: number, y: number, r: number, depth: number, rot: number) => {
    if (r < 6 * s || depth > 4) return;
    const sp = specAt(frame, (depth * 0.2 + Math.abs(Math.sin(rot))) % 1);
    const target = depth % 2 === 1 || sp > 0.65 ? red : fg;
    target.moveTo(x + r, y);
    target.arc(x, y, r, 0, Math.PI * 2);
    const subR = r * 0.464;
    const dist = r - subR;
    for (let k = 0; k < 3; k++) {
      const a = rot + (k * Math.PI * 2) / 3;
      recurse(x + Math.cos(a) * dist, y + Math.sin(a) * dist, subR * (0.94 + sp * 0.06), depth + 1, rot * -1.2);
    }
    const coreR = r * 0.14;
    if (coreR > 4 * s) {
      red.moveTo(x + coreR, y);
      red.arc(x, y, coreR, 0, Math.PI * 2);
    }
  };
  recurse(cx, cy, R, 0, phase * 0.35);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.stroke(red);
}

/** Trefoil Tube Braid — thick 3-strand cross-hatched torus braid in 3D */
export function drawTrefoilBraid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.15 * vectorScale;
  const rx = phase * 0.3;
  const ry = phase * 0.44;
  const steps = Math.round(90 + complexity * 60);
  const fg = new Path2D();
  const red = new Path2D();

  for (let strand = 0; strand < 3; strand++) {
    const off = (strand * Math.PI * 2) / 3;
    const target = strand === 0 ? red : fg;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const sp = specAt(frame, i / steps);
      const rMod = 1 + sp * 0.25;
      const x = (Math.sin(t + off) + 2 * Math.sin(2 * t + off * 0.5)) * rMod;
      const y = (Math.cos(t + off) - 2 * Math.cos(2 * t + off * 0.5)) * rMod;
      const z = -Math.sin(3 * t + off) * (1.2 + frame.subEnergy * 0.6);
      const [px, py] = project3D(x, y, z, rx, ry, cx, cy, scale, 6.2);
      if (i === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 5.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2.5, 6.5 * s);
  ctx.stroke(red);
}

/** Shukhov Hyperboloid Tower — straight ruled struts twisting into curved waist */
export function drawHyperboloidTower(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.29 * vectorScale;
  const struts = Math.round(28 + complexity * 24);
  const twist = 1.6 + Math.sin(phase * 0.45) * 0.65 + frame.subEnergy * 0.5;
  const fg = new Path2D();
  const red = new Path2D();
  const rx = 0.24;
  const ry = phase * 0.32;

  for (let i = 0; i < struts; i++) {
    const a = (i / struts) * Math.PI * 2;
    const sp = specAt(frame, i / struts);
    const target = sp > 0.62 || i % 6 === 0 ? red : fg;
    for (const dir of [-1, 1]) {
      const aTop = a + dir * twist;
      const [x0, y0] = project3D(Math.cos(a), -1.15, Math.sin(a), rx, ry, cx, cy, scale, 4.6);
      const [x1, y1] = project3D(Math.cos(aTop), 1.15, Math.sin(aTop), rx, ry, cx, cy, scale, 4.6);
      target.moveTo(x0, y0);
      target.lineTo(x1, y1);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.stroke(red);
}

/** Hopf Fibration — stereographic projection of linked Villarceau fiber circles */
export function drawHopfFibration(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.21 * vectorScale;
  const fibers = Math.round(24 + complexity * 20);
  const segs = 36;
  const fg = new Path2D();
  const red = new Path2D();
  const rx = phase * 0.24;
  const ry = phase * 0.36;

  for (let f = 0; f < fibers; f++) {
    const t = f / fibers;
    const eta = 0.25 + (f % 4) * 0.28 + frame.subEnergy * 0.15;
    const phi = t * Math.PI * 2 + phase * 0.3;
    const sp = specAt(frame, t);
    const target = sp > 0.6 || f % 5 === 0 ? red : fg;
    for (let j = 0; j <= segs; j++) {
      const xi = (j / segs) * Math.PI * 2;
      const x1 = Math.cos(xi + phi) * Math.sin(eta);
      const x2 = Math.sin(xi + phi) * Math.sin(eta);
      const x3 = Math.cos(xi - phi) * Math.cos(eta);
      const x4 = Math.sin(xi - phi) * Math.cos(eta);
      const d = Math.max(0.35, 1.45 - x4);
      const [px, py] = project3D(x1 / d, x2 / d, x3 / d, rx, ry, cx, cy, scale, 4.8);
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
