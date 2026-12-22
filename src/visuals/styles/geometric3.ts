import { StyleRenderCtx, project3D, specAt } from './types';

/** Nested Octahedron Cage — rotating dual-pyramid 3D wireframe */
export function drawOctahedronCage(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.36 * vectorScale;
  const layers = 4;
  const baseVerts: Array<[number, number, number]> = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ];
  const edges = [
    [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  const fg = new Path2D();
  const red = new Path2D();
  for (let l = 0; l < layers; l++) {
    const r = (0.3 + l * 0.25) * (1 + specAt(frame, l / layers) * 0.25);
    const pts = baseVerts.map(([x, y, z]) =>
      project3D(x * r, y * r, z * r, phase * 0.35 + l * 0.2, phase * (0.4 - l * 0.08), cx, cy, scale)
    );
    const t = l === layers - 1 ? red : fg;
    for (const [a, b] of edges) {
      t.moveTo(pts[a][0], pts[a][1]);
      t.lineTo(pts[b][0], pts[b][1]);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.stroke(red);
}

/** Kinetic Shutter Grid — rotating louvers opening/closing with audio bands */
export function drawKineticShutterGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(8 + complexity * 8);
  const rows = Math.round(5 + complexity * 5);
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, (c + r) / (cols + rows));
      const ang = sp * Math.PI + phase * 0.5;
      const bw = Math.max(3, cw * Math.abs(Math.cos(ang)) * 0.85);
      const px = mx + (c + 0.5) * cw - bw * 0.5;
      (sp > 0.62 ? red : fg).rect(px, my + r * ch + 3 * s, bw, Math.max(2, ch - 6 * s));
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Diamond Perspective Tunnel — nested 45°-rotated rushing frames */
export function drawDiamondTunnel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.hypot(w, h) * 0.55;
  const rings = Math.round(14 + complexity * 12);
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < rings; i++) {
    const z = ((i / rings) + phase * 0.48) % 1;
    const r = maxR * z * z * (1 + frame.subPulse * 0.12);
    const t = i % 4 === 0 || z > 0.82 ? red : fg;
    t.moveTo(cx, cy - r);
    t.lineTo(cx + r, cy);
    t.lineTo(cx, cy + r);
    t.lineTo(cx - r, cy);
    t.closePath();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.5 * s);
  ctx.stroke(red);
  ctx.restore();
}

/** Radial Precision Gears — interlocking toothed clockwork rings */
export function drawRadialCogs(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();

  for (let g = 0; g < 5; g++) {
    const r = maxR * (0.18 + g * 0.18);
    const teeth = 12 + g * 8;
    const toothH = 12 * s + specAt(frame, g / 5) * 18 * s;
    const rot = phase * (g % 2 === 0 ? 0.35 : -0.28);
    const target = g % 2 === 0 && frame.subPulse > 0.45 ? red : g === 4 ? red : fg;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2 + rot;
      const a1 = ((i + 0.45) / teeth) * Math.PI * 2 + rot;
      target.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
      target.lineTo(cx + Math.cos(a0) * (r + toothH), cy + Math.sin(a0) * (r + toothH));
      target.lineTo(cx + Math.cos(a1) * (r + toothH), cy + Math.sin(a1) * (r + toothH));
      target.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    }
    target.moveTo(cx + r, cy);
    target.arc(cx, cy, r, 0, Math.PI * 2);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Bauhaus Modular Arcs — geometric quarter-circle Swiss grid poster */
export function drawBauhausArcs(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cols = 6;
  const rows = 4;
  const cw = w / cols;
  const ch = h / rows;
  const r = Math.min(cw, ch) * 0.9;
  const fg = new Path2D();
  const red = new Path2D();
  const tick = Math.floor(phase * 1.6);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = mx + col * cw;
      const y = my + row * ch;
      const sp = specAt(frame, (col + row * 2) / (cols + rows * 2));
      const mode = (col * 3 + row + tick) % 4;
      const t = sp > 0.6 || (col === 2 && row === 1) ? red : fg;
      const cx = mode === 0 || mode === 3 ? x : x + cw;
      const cy = mode === 0 || mode === 1 ? y : y + ch;
      const start = mode * (Math.PI * 0.5);
      t.moveTo(cx, cy);
      t.arc(cx, cy, r, start, start + Math.PI * 0.5);
      t.closePath();
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Islamic 8-Point Star Girih — crisp rotating star rosette lattice */
export function drawIslamicStar(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const tile = Math.max(54, (124 - complexity * 42) * s);
  const cols = Math.ceil(w / tile) + 1;
  const rows = Math.ceil(h / tile) + 1;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = mx + (c + 0.5) * tile;
      const cy = my + (r + 0.5) * tile;
      const sp = specAt(frame, (c + r) / (cols + rows));
      const rad = tile * (0.28 + sp * 0.22);
      const rot = phase * 0.25 * ((r + c) % 2 === 0 ? 1 : -1);
      const t = sp > 0.6 ? red : fg;
      for (let sq = 0; sq < 2; sq++) {
        const sr = rot + sq * (Math.PI / 4);
        for (let k = 0; k < 4; k++) {
          const a = sr + k * (Math.PI / 2);
          const px = cx + Math.cos(a) * rad;
          const py = cy + Math.sin(a) * rad;
          if (k === 0) t.moveTo(px, py);
          else t.lineTo(px, py);
        }
        t.closePath();
      }
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
  ctx.restore();
}

/** Hexagonal Tunnel — receding 6-sided aperture stack */
export function drawHexTunnel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.hypot(w, h) * 0.5 * vectorScale;
  const layers = 18;
  const fg = new Path2D();
  const red = new Path2D();

  for (let l = 0; l < layers; l++) {
    const z = ((l / layers) + phase * 0.42) % 1;
    const r = z * z * maxR * (1 + frame.subPulse * 0.1);
    const rot = phase * 0.15 + z * 0.8;
    const t = l % 4 === 0 || z > 0.84 ? red : fg;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rot;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) t.moveTo(px, py);
      else t.lineTo(px, py);
    }
    t.closePath();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.stroke(red);
  ctx.restore();
}

/** Arch Colonnade — marching brutalist architectural arches */
export function drawArchColonnade(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5;
  const baseY = my + h;
  const count = 12;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < count; i++) {
    const z = ((i / count) + phase * 0.35) % 1;
    const sc = z * z;
    const aw = w * sc * 0.9;
    const ah = h * sc * 0.85;
    const r = aw * 0.35;
    const t = i % 3 === 0 || z > 0.82 ? red : fg;
    t.moveTo(cx - r, baseY);
    t.lineTo(cx - r, baseY - ah + r);
    t.arc(cx, baseY - ah + r, r, Math.PI, Math.PI * 2);
    t.lineTo(cx + r, baseY);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke(red);
}

/** 3D Wireframe Terrain Mesh — scrolling synthetic canyon grid */
export function drawWireframeTerrain(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.56;
  const cols = 20;
  const rows = 14;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    const z = 1 + (r / rows) * 4;
    const sc = 1.6 / z;
    for (let c = 0; c < cols; c++) {
      const nx = (c / (cols - 1)) * 2 - 1;
      const valley = Math.abs(nx) * 0.9;
      const sp = specAt(frame, Math.abs(nx));
      const elev = Math.sin(nx * 5 + phase * 1.4 + r * 0.5) * 0.28 + valley * (0.6 + sp * 0.9);
      const px = cx + nx * w * 0.58 * sc;
      const py = cy + (0.6 - elev) * h * 0.48 * sc;
      const t = r === 0 || sp > 0.65 ? red : fg;
      if (c === 0) t.moveTo(px, py);
      else t.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Nested Polygram Star — interlocking odd-vertex star chord mandala */
export function drawDodecaStar(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const n = 12;
  const fg = new Path2D();
  const red = new Path2D();

  for (let layer = 0; layer < 2; layer++) {
    const r = maxR * (layer === 0 ? 1 : 0.6 + frame.subPulse * 0.14);
    const rot = phase * (layer === 0 ? 0.2 : -0.35);
    const verts: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rot;
      verts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    const t = layer === 1 ? red : fg;
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j += 3) {
        t.moveTo(verts[i][0], verts[i][1]);
        t.lineTo(verts[j][0], verts[j][1]);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.3, 1.9 * s);
  ctx.stroke(red);
}
