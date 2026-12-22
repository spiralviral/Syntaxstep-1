import { StyleRenderCtx, project3D, specAt } from './types';

/** 4D Hypercube (Tesseract) — rotating XW/ZW projection pulsing on sub energy */
export function drawTesseract4d(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.34 * vectorScale * (1 + frame.subPulse * 0.14);
  const cXW = Math.cos(phase * 0.45);
  const sXW = Math.sin(phase * 0.45);
  const cZW = Math.cos(phase * 0.32);
  const sZW = Math.sin(phase * 0.32);

  const verts: Array<[number, number, number]> = [];
  for (let i = 0; i < 16; i++) {
    let x = i & 1 ? 1 : -1;
    let y = i & 2 ? 1 : -1;
    let z = i & 4 ? 1 : -1;
    let ww = i & 8 ? 1 : -1;
    const x1 = x * cXW - ww * sXW;
    const w1 = x * sXW + ww * cXW;
    const z1 = z * cZW - w1 * sZW;
    const w2 = z * sZW + w1 * cZW;
    const p4 = 2.2 / Math.max(0.5, 2.2 - w2 * 0.55);
    verts.push(project3D(x1 * p4 * 0.6, y * p4 * 0.6, z1 * p4 * 0.6, 0.38, phase * 0.25, cx, cy, scale));
  }

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < 16; i++) {
    for (let bit = 0; bit < 4; bit++) {
      const j = i ^ (1 << bit);
      if (j < i) continue;
      const target = bit === 3 ? red : fg;
      target.moveTo(verts[i][0], verts[i][1]);
      target.lineTo(verts[j][0], verts[j][1]);
    }
    red.rect(verts[i][0] - 2.5 * s, verts[i][1] - 2.5 * s, 5 * s, 5 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 3D Möbius Strip — twisted wireframe manifold ribbon */
export function drawMobiusStrip(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.34 * vectorScale;
  const uSteps = 72;
  const vSteps = 6;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < uSteps; i++) {
    const u0 = (i / uSteps) * Math.PI * 2;
    const u1 = ((i + 1) / uSteps) * Math.PI * 2;
    const sp = specAt(frame, i / uSteps);
    for (let j = 0; j < vSteps; j++) {
      const v = ((j / (vSteps - 1)) - 0.5) * (0.68 + sp * 0.34);
      const r0 = 1 + v * Math.cos(u0 * 0.5);
      const r1 = 1 + v * Math.cos(u1 * 0.5);
      const p0 = project3D(r0 * Math.cos(u0), r0 * Math.sin(u0), v * Math.sin(u0 * 0.5), 0.72 + phase * 0.25, phase * 0.4, cx, cy, scale);
      const p1 = project3D(r1 * Math.cos(u1), r1 * Math.sin(u1), v * Math.sin(u1 * 0.5), 0.72 + phase * 0.25, phase * 0.4, cx, cy, scale);
      const target = j === 0 || j === vSteps - 1 ? red : fg;
      target.moveTo(p0[0], p0[1]);
      target.lineTo(p1[0], p1[1]);
      if (i % 3 === 0 && j < vSteps - 1) {
        const vn = (((j + 1) / (vSteps - 1)) - 0.5) * (0.68 + sp * 0.34);
        const rn = 1 + vn * Math.cos(u0 * 0.5);
        const pn = project3D(rn * Math.cos(u0), rn * Math.sin(u0), vn * Math.sin(u0 * 0.5), 0.72 + phase * 0.25, phase * 0.4, cx, cy, scale);
        fg.moveTo(p0[0], p0[1]);
        fg.lineTo(pn[0], pn[1]);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Sierpiński Recursive Triangle — beat-gated fractal depth */
export function drawSierpinskiTri(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, complexity } = rc;
  const maxDepth = Math.min(6, Math.round(4 + complexity * 2));
  const fg = new Path2D();
  const red = new Path2D();
  const size = Math.min(w, h) * 0.86;
  const cx = mx + w * 0.5;
  const topY = my + (h - size * 0.866) * 0.5;

  const drawTri = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, d: number) => {
    if (d === 0) {
      const sp = specAt(frame, Math.abs(x0 - cx) / (size * 0.6));
      const t = sp > 0.62 ? red : fg;
      t.moveTo(x0, y0);
      t.lineTo(x1, y1);
      t.lineTo(x2, y2);
      t.closePath();
      return;
    }
    const mx01 = (x0 + x1) * 0.5;
    const my01 = (y0 + y1) * 0.5;
    const mx12 = (x1 + x2) * 0.5;
    const my12 = (y1 + y2) * 0.5;
    const mx20 = (x2 + x0) * 0.5;
    const my20 = (y2 + y0) * 0.5;
    drawTri(x0, y0, mx01, my01, mx20, my20, d - 1);
    drawTri(mx01, my01, x1, y1, mx12, my12, d - 1);
    drawTri(mx20, my20, mx12, my12, x2, y2, d - 1);
  };
  drawTri(cx, topY, cx - size * 0.5, topY + size * 0.866, cx + size * 0.5, topY + size * 0.866, maxDepth);
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Poincaré Hyperbolic Disk — non-Euclidean geodesic chord tiling */
export function drawHyperbolicPoincare(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.44 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();
  fg.arc(cx, cy, R, 0, Math.PI * 2);
  const arcs = 24;
  for (let i = 0; i < arcs; i++) {
    const a1 = (i / arcs) * Math.PI * 2 + phase * 0.2;
    const span = 0.72 + specAt(frame, i / arcs) * 0.6;
    const a2 = a1 + span;
    const p1x = cx + Math.cos(a1) * R;
    const p1y = cy + Math.sin(a1) * R;
    const p2x = cx + Math.cos(a2) * R;
    const p2y = cy + Math.sin(a2) * R;
    const mid = (a1 + a2) * 0.5;
    const pull = 0.16 + 0.55 * (1 - specAt(frame, i / arcs));
    const t = i % 4 === 0 ? red : fg;
    t.moveTo(p1x, p1y);
    t.quadraticCurveTo(cx + Math.cos(mid) * R * pull, cy + Math.sin(mid) * R * pull, p2x, p2y);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Origami Miura Fold — sharp pleated diamond tessellation */
export function drawOrigamiTessellation(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(10 + complexity * 8);
  const rows = Math.round(6 + complexity * 5);
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  const fold = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, (c + r) / (cols + rows));
      const offX = Math.sin(phase * 1.4 + r * 0.7) * cw * 0.18 * (0.6 + sp);
      const offY = (c % 2 === 0 ? -1 : 1) * ch * 0.16 * (0.6 + frame.subEnergy);
      const x0 = mx + c * cw + offX;
      const y0 = my + r * ch + offY;
      const x1 = mx + (c + 1) * cw + offX;
      const y1 = my + r * ch - offY;
      const x2 = mx + (c + 1) * cw - offX;
      const y2 = my + (r + 1) * ch - offY;
      const x3 = mx + c * cw - offX;
      const y3 = my + (r + 1) * ch + offY;
      fold.moveTo(x0, y0);
      fold.lineTo(x1, y1);
      fold.lineTo(x2, y2);
      fold.lineTo(x3, y3);
      fold.closePath();
      if (sp > 0.56) {
        const t = sp > 0.7 ? red : fg;
        t.moveTo(x0, y0);
        t.lineTo(x1, y1);
        t.lineTo(x2, y2);
        t.closePath();
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(fold);
}

/** Brutalist Concrete Towers — bold stark monolithic skyline with slit windows */
export function drawBrutalistMonoliths(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const towers = Math.round(9 + complexity * 8);
  const tw = w / towers;
  const fg = new Path2D();
  const red = new Path2D();
  const cuts = new Path2D();

  for (let i = 0; i < towers; i++) {
    const sp = specAt(frame, i / towers);
    const bh = h * (0.28 + sp * 0.64 + Math.sin(phase * 0.8 + i) * 0.05);
    const x = mx + i * tw + 4 * s;
    const y = my + h - bh;
    const bw = tw - 8 * s;
    (sp > 0.65 ? red : fg).rect(x, y, bw, bh);
    // Horizontal slit windows
    for (let wy = y + 14 * s; wy < my + h - 12 * s; wy += 18 * s) {
      cuts.rect(x + 6 * s, wy, Math.max(2, bw - 12 * s), 3 * s);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.fillStyle = pal.bg;
  ctx.fill(cuts);
}

/** Spiral Staircase — receding Fibonacci radial riser blades */
export function drawSpiralStaircase(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const steps = 36;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 4 + phase * 0.65;
    const r0 = maxR * (0.08 + t * 0.44);
    const r1 = maxR * (0.24 + t * 0.72);
    const sp = specAt(frame, t);
    const target = sp > 0.62 || i % 9 === 0 ? red : fg;
    target.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    target.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    target.lineTo(cx + Math.cos(a + 0.14) * r1, cy + Math.sin(a + 0.14) * r1);
    target.lineTo(cx + Math.cos(a + 0.14) * r0, cy + Math.sin(a + 0.14) * r0);
    target.closePath();
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Golden-Angle Phyllotaxis — sunflower Fibonacci spiral seed field */
export function drawGoldenPhyllotaxis(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.44 * vectorScale;
  const count = Math.round(180 + complexity * 220);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const r = Math.sqrt(t) * maxR * (1 + frame.subPulse * 0.08);
    const a = i * golden + phase * 0.3;
    const sp = specAt(frame, t);
    const rad = Math.max(1.8, (2.2 + sp * 9) * s);
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    const target = sp > 0.62 || i % 13 === 0 ? red : fg;
    target.moveTo(px + rad, py);
    target.arc(px, py, rad, 0, Math.PI * 2);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Delaunay Crystal Facets — orbiting triangulated polygon shards */
export function drawVoronoiStained(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const rings = 4;
  const segs = 12;
  const maxR = Math.min(w, h) * 0.45;
  const fg = new Path2D();
  const red = new Path2D();
  const lines = new Path2D();

  const pts: Array<Array<[number, number]>> = [];
  for (let r = 1; r <= rings; r++) {
    const row: Array<[number, number]> = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + phase * 0.2 * (r % 2 === 0 ? 1 : -1) + (r * 0.26);
      const sp = specAt(frame, i / segs);
      const rad = (r / rings) * maxR * (0.85 + sp * 0.22);
      row.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    pts.push(row);
  }
  for (let r = 0; r < rings - 1; r++) {
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      const a = pts[r][i];
      const b = pts[r][ni];
      const c = pts[r + 1][i];
      lines.moveTo(a[0], a[1]);
      lines.lineTo(b[0], b[1]);
      lines.lineTo(c[0], c[1]);
      lines.closePath();
      const sp = specAt(frame, (i + r * 3) / (segs * rings));
      if (sp > 0.55) {
        const t = sp > 0.7 ? red : fg;
        t.moveTo(a[0], a[1]);
        t.lineTo(b[0], b[1]);
        t.lineTo(c[0], c[1]);
        t.closePath();
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(lines);
}

/** Optical Prism Refraction — splitting beam through rotating triangle */
export function drawPrismRefraction(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const r = Math.min(w, h) * 0.26;
  const rot = Math.sin(phase * 0.45) * 0.35;
  const verts: Array<[number, number]> = [];
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 - Math.PI * 0.5 + rot;
    verts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  // Incoming beam
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 4 * s);
  ctx.beginPath();
  ctx.moveTo(mx, cy - 20 * s);
  ctx.lineTo(cx - r * 0.45, cy);
  ctx.stroke();

  // Refracted spectrum fan beams
  const rays = 16;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < rays; i++) {
    const t = i / (rays - 1);
    const sp = specAt(frame, t);
    const ang = -0.35 + t * 0.7;
    const target = sp > 0.6 || i === 0 || i === rays - 1 ? red : fg;
    target.moveTo(cx + r * 0.42, cy + (t - 0.5) * 18 * s);
    target.lineTo(mx + w, cy + Math.tan(ang) * w * 0.55);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.8 * s);
  ctx.stroke(red);

  // Triangle prism
  ctx.fillStyle = pal.bg;
  ctx.beginPath();
  ctx.moveTo(verts[0][0], verts[0][1]);
  ctx.lineTo(verts[1][0], verts[1][1]);
  ctx.lineTo(verts[2][0], verts[2][1]);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke();
}
