import { StyleRenderCtx, hash2, project3D, specAt } from './types';

/** 22: Isometric Monolith — orthographic 3D FFT skyline extruded cleanly */
export function drawIsometricMonolith(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(8 + complexity * 8);
  const rows = Math.round(6 + complexity * 6);
  const cellW = Math.min(w / (cols + rows), h / (cols + rows) * 1.65) * 1.25;
  const cellH = cellW * 0.5;
  const ox = mx + w * 0.5;
  const oy = my + h * 0.62;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, (c + r * 0.7) / (cols + rows));
      const wave = 0.2 + 0.15 * Math.sin(phase * 1.8 + c * 0.45 - r * 0.35);
      const bh = Math.max(6 * s, (sp * 0.85 + wave) * h * 0.42);
      const sx = ox + (c - r) * cellW * 0.68;
      const sy = oy + (c + r) * cellH * 0.68;
      const hw = cellW * 0.58;
      const hh = cellH * 0.58;
      const isHot = sp > 0.62 || (c === Math.floor(phase * 3) % cols && frame.subPulse > 0.5);

      // Left face (black)
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - hw, sy - hh);
      ctx.lineTo(sx - hw, sy - hh - bh);
      ctx.lineTo(sx, sy - bh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isHot ? pal.accent : pal.fg;
      ctx.lineWidth = Math.max(1, s);
      ctx.stroke();

      // Right face
      ctx.fillStyle = isHot ? pal.accent : pal.bg;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + hw, sy - hh);
      ctx.lineTo(sx + hw, sy - hh - bh);
      ctx.lineTo(sx, sy - bh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top cap (solid white or red)
      ctx.fillStyle = isHot ? pal.accent : pal.fg;
      ctx.beginPath();
      ctx.moveTo(sx, sy - bh);
      ctx.lineTo(sx + hw, sy - hh - bh);
      ctx.lineTo(sx, sy - hh * 2 - bh);
      ctx.lineTo(sx - hw, sy - hh - bh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.stroke();
    }
  }
}

/** 23: Geodesic Wireframe Sphere — 3D projected latitude/longitude displaced dome */
export function drawGeodesicIcosa(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.36 * vectorScale;
  const rings = Math.round(10 + complexity * 6);
  const segs = Math.round(16 + complexity * 10);

  const fg = new Path2D();
  const red = new Path2D();
  const grid: Array<[number, number, number]> = [];
  for (let r = 0; r <= rings; r++) {
    const phi = (r / rings) * Math.PI;
    for (let c = 0; c < segs; c++) {
      const theta = (c / segs) * Math.PI * 2;
      const sp = specAt(frame, Math.abs(Math.cos(phi)));
      const rad = 1 + sp * (0.25 + frame.subPulse * 0.25) * Math.sin(theta * 3 + phase * 2);
      const x = Math.sin(phi) * Math.cos(theta) * rad;
      const y = Math.cos(phi) * rad;
      const z = Math.sin(phi) * Math.sin(theta) * rad;
      grid.push(project3D(x, y, z, phase * 0.32, phase * 0.48, cx, cy, scale));
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let c = 0; c < segs; c++) {
      const i0 = r * segs + c;
      const i1 = r * segs + ((c + 1) % segs);
      const i2 = (r + 1) * segs + c;
      const p0 = grid[i0];
      const p1 = grid[i1];
      const p2 = grid[i2];
      if (p0[2] > 0.35 && p1[2] > 0.35) continue;
      fg.moveTo(p0[0], p0[1]);
      fg.lineTo(p1[0], p1[1]);
      fg.moveTo(p0[0], p0[1]);
      fg.lineTo(p2[0], p2[1]);
      if (r % 2 === 0 && c % 3 === 0) {
        red.rect(p0[0] - 2 * s, p0[1] - 2 * s, 4 * s, 4 * s);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 24: Recursive Audio Quadtree — energy-driven spatial subdivision */
export function drawRecursiveQuadtree(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const fg = new Path2D();
  const red = new Path2D();
  const solid = new Path2D();
  const maxDepth = Math.round(4 + complexity * 2);

  const split = (x: number, y: number, rw: number, rh: number, depth: number) => {
    const cx = (x - mx + rw * 0.5) / w;
    const cy = (y - my + rh * 0.5) / h;
    const sp = specAt(frame, Math.hypot(cx - 0.5, cy - 0.5) * 1.4);
    const n = hash2(cx * 10, cy * 10, seedOffset + Math.floor(phase * 1.5));
    if (depth < maxDepth && (sp + n * 0.35 > 0.42 + depth * 0.08)) {
      const hw = rw * 0.5;
      const hh = rh * 0.5;
      split(x, y, hw, hh, depth + 1);
      split(x + hw, y, hw, hh, depth + 1);
      split(x, y + hh, hw, hh, depth + 1);
      split(x + hw, y + hh, hw, hh, depth + 1);
    } else {
      fg.rect(x, y, rw, rh);
      if (sp > 0.65 || (depth === maxDepth && n > 0.72)) {
        red.rect(x + 2, y + 2, Math.max(1, rw - 4), Math.max(1, rh - 4));
      } else if (depth >= maxDepth - 1 && n > 0.55) {
        solid.rect(x + 2, y + 2, Math.max(1, rw - 4), Math.max(1, rh - 4));
      } else if (rw > 18 * s) {
        fg.moveTo(x + rw * 0.5 - 3 * s, y + rh * 0.5);
        fg.lineTo(x + rw * 0.5 + 3 * s, y + rh * 0.5);
      }
    }
  };
  split(mx, my, w, h, 0);

  ctx.fillStyle = pal.fg;
  ctx.fill(solid);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(fg);
}

/** 25: Radial Sunburst — bifurcating angular ray mandala */
export function drawPenroseSunburst(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.46 * vectorScale;
  const rays = Math.round(48 + complexity * 64);

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + phase * 0.14;
    const sp = specAt(frame, Math.abs(((i * 2) / rays) - 1));
    const r0 = maxR * (0.1 + frame.subPulse * 0.08);
    const r1 = maxR * Math.min(1, 0.25 + sp * 0.78);
    const target = sp > 0.62 || i % 16 === 0 ? red : fg;
    target.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    target.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    if (sp > 0.4 && i % 2 === 0) {
      const fLen = (r1 - r0) * 0.3;
      const fa1 = a + 0.04;
      const fa2 = a - 0.04;
      fg.moveTo(cx + Math.cos(a) * (r1 - fLen), cy + Math.sin(a) * (r1 - fLen));
      fg.lineTo(cx + Math.cos(fa1) * r1, cy + Math.sin(fa1) * r1);
      fg.moveTo(cx + Math.cos(a) * (r1 - fLen), cy + Math.sin(a) * (r1 - fLen));
      fg.lineTo(cx + Math.cos(fa2) * r1, cy + Math.sin(fa2) * r1);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** 26: Infinite Perspective Gate Tunnel — rushing orthographic frames */
export function drawPerspectiveTunnel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const gates = Math.round(12 + complexity * 12);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < gates; i++) {
    const z = ((i / gates) + phase * 0.55) % 1;
    const scale = z * z;
    const gw = w * scale * (1 + frame.subPulse * 0.08);
    const gh = h * scale * (1 + frame.subPulse * 0.08);
    const target = i % 4 === 0 && frame.subPulse > 0.45 ? red : z > 0.85 ? red : fg;
    target.rect(cx - gw * 0.5, cy - gh * 0.5, gw, gh);
    if (i % 2 === 0 && gw > 40 * s) {
      fg.moveTo(cx - gw * 0.5, cy);
      fg.lineTo(cx - gw * 0.44, cy);
      fg.moveTo(cx + gw * 0.5, cy);
      fg.lineTo(cx + gw * 0.44, cy);
    }
  }
  // Corner vanishing rails
  fg.moveTo(mx, my);
  fg.lineTo(cx, cy);
  fg.moveTo(mx + w, my);
  fg.lineTo(cx, cy);
  fg.moveTo(mx, my + h);
  fg.lineTo(cx, cy);
  fg.moveTo(mx + w, my + h);
  fg.lineTo(cx, cy);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.5 * s);
  ctx.stroke(red);
}

/** 27: CAD Elevation Blueprint — technical drafting plot with callouts */
export function drawBlueprintCad(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const r = Math.min(w, h) * (0.28 + frame.subEnergy * 0.12);

  const fg = new Path2D();
  const red = new Path2D();
  // Engineering datum grid
  const step = Math.max(24, 52 * s);
  for (let x = mx + step; x < mx + w; x += step) {
    fg.moveTo(x, my);
    fg.lineTo(x, my + h);
  }
  for (let y = my + step; y < my + h; y += step) {
    fg.moveTo(mx, y);
    fg.lineTo(mx + w, y);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(0.5, 0.7 * s);
  ctx.stroke(fg);

  // Main cross-section schematic
  const main = new Path2D();
  main.arc(cx, cy, r, 0, Math.PI * 2);
  main.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
  main.rect(cx - r * 1.35, cy - r * 0.7, r * 2.7, r * 1.4);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + phase * 0.25;
    const sp = specAt(frame, i / 16);
    main.moveTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65);
    main.lineTo(cx + Math.cos(a) * (r + sp * 60 * s), cy + Math.sin(a) * (r + sp * 60 * s));
    if (sp > 0.55) {
      red.rect(
        cx + Math.cos(a) * (r + sp * 60 * s) - 3 * s,
        cy + Math.sin(a) * (r + sp * 60 * s) - 3 * s,
        6 * s,
        6 * s
      );
    }
  }
  // Dimension arrows
  const dimY = cy - r * 1.15;
  red.moveTo(cx - r, dimY);
  red.lineTo(cx + r, dimY);
  red.moveTo(cx - r, dimY - 8 * s);
  red.lineTo(cx - r, dimY + 8 * s);
  red.moveTo(cx + r, dimY - 8 * s);
  red.lineTo(cx + r, dimY + 8 * s);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(main);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);

  ctx.font = `500 ${Math.max(9, Math.round(11 * s))}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'center';
  ctx.fillText(`Ø ${(r * 2).toFixed(0)}px  Φ ${frame.phaseCorrelation.toFixed(2)}`, cx, dimY - 8 * s);
}

/** 28: Chevron Corridor — nested directional V-chevron depth array */
export function drawChevronCorridor(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const bands = Math.round(14 + complexity * 18);
  const gap = w / bands;
  const cy = my + h * 0.5;
  const shift = ((phase * 4) % 1) * gap;

  const fg = new Path2D();
  const red = new Path2D();
  for (let i = -2; i < bands + 2; i++) {
    const x = mx + i * gap + shift;
    const sp = specAt(frame, Math.abs(i / bands - 0.5) * 2);
    const thick = Math.max(2, gap * (0.28 + sp * 0.36));
    const apexX = x + h * 0.24 * (frame.subPulse > 0.55 ? -1 : 1);
    const target = i % 4 === 0 || sp > 0.68 ? red : fg;
    target.moveTo(x, my);
    target.lineTo(x + thick, my);
    target.lineTo(apexX + thick, cy);
    target.lineTo(x + thick, my + h);
    target.lineTo(x, my + h);
    target.lineTo(apexX, cy);
    target.closePath();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.restore();
}

/** 29: Sacred Polygon Harmonics — concentric rotating polygons & chord webs */
export function drawSacredPolygons(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.44 * vectorScale;
  const layers = Math.round(4 + complexity * 4);
  const baseSides = 3 + (Math.round(frame.lastRatio * 2) % 6);

  const fg = new Path2D();
  const red = new Path2D();
  for (let l = 0; l < layers; l++) {
    const sides = baseSides + l;
    const r = maxR * ((l + 1) / layers) * (1 + specAt(frame, l / layers) * 0.14);
    const rot = phase * (l % 2 === 0 ? 0.3 : -0.24) + l * 0.4;
    const verts: Array<[number, number]> = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + rot;
      verts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    const target = l % 3 === 0 ? red : fg;
    for (let i = 0; i < sides; i++) {
      const [x0, y0] = verts[i];
      const [x1, y1] = verts[(i + 1) % sides];
      target.moveTo(x0, y0);
      target.lineTo(x1, y1);
      if (l === layers - 1 && i % 2 === 0) {
        const [x2, y2] = verts[(i + 2) % sides];
        fg.moveTo(x0, y0);
        fg.lineTo(x2, y2);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(red);
}
