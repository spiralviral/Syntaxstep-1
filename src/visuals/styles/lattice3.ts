import { StyleRenderCtx, hash2, specAt } from './types';

function hilbertRot(n: number, x: number, y: number, rx: number, ry: number): [number, number] {
  if (ry === 0) {
    if (rx === 1) {
      x = n - 1 - x;
      y = n - 1 - y;
    }
    return [y, x];
  }
  return [x, y];
}

function hilbertD2XY(n: number, d: number): [number, number] {
  let t = d;
  let x = 0;
  let y = 0;
  for (let s = 1; s < n; s *= 2) {
    const rx = 1 & (t >> 1);
    const ry = 1 & (t ^ rx);
    [x, y] = hilbertRot(s, x, y, rx, ry);
    x += s * rx;
    y += s * ry;
    t >>= 2;
  }
  return [x, y];
}

/** Hilbert Space-Filling Curve — continuous fractal mapping FFT bins across 2D */
export function drawHilbertCurve(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const n = 16;
  const total = n * n;
  const sz = Math.min(w, h) * 0.88;
  const cell = sz / n;
  const ox = mx + (w - sz) * 0.5;
  const oy = my + (h - sz) * 0.5;
  const fg = new Path2D();
  const red = new Path2D();
  const head = Math.floor(((phase * 0.25) % 1) * total);

  for (let i = 0; i < total; i++) {
    const [gx, gy] = hilbertD2XY(n, i);
    const px = ox + (gx + 0.5) * cell;
    const py = oy + (gy + 0.5) * cell;
    if (i === 0) fg.moveTo(px, py);
    else fg.lineTo(px, py);
    const sp = specAt(frame, i / total);
    if (sp > 0.62 || Math.abs(i - head) < 12) {
      red.rect(px - cell * 0.22, py - cell * 0.22, cell * 0.44, cell * 0.44);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Heighway Dragon Fractal — folded binary curve flexing with sub energy */
export function drawDragonFractal(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const steps = 1024;
  let x = 0;
  let y = 0;
  let dir = 0;
  const stepLen = Math.min(w, h) * 0.015 * (0.9 + frame.subPulse * 0.14);
  const cx = mx + w * 0.4;
  const cy = my + h * 0.58;
  const fg = new Path2D();
  const red = new Path2D();
  fg.moveTo(cx, cy);
  red.moveTo(cx, cy);

  for (let i = 1; i <= steps; i++) {
    const turn = (((i & -i) << 1) & i) !== 0 ? 1 : -1;
    dir += turn * (Math.PI * 0.5 + Math.sin(phase * 0.4) * 0.03);
    x += Math.cos(dir) * stepLen;
    y += Math.sin(dir) * stepLen;
    const px = cx + x;
    const py = cy + y;
    if (i < steps * 0.25) red.lineTo(px, py);
    else fg.lineTo(px, py);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Dynamic Triangle Mesh — perturbed vertex lattice with red hotspot facets */
export function drawTriangleMesh(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(10 + complexity * 8);
  const rows = Math.round(6 + complexity * 6);
  const cw = w / cols;
  const ch = h / rows;
  const pts: Array<Array<[number, number]>> = [];
  for (let r = 0; r <= rows; r++) {
    const row: Array<[number, number]> = [];
    for (let c = 0; c <= cols; c++) {
      const edge = r === 0 || r === rows || c === 0 || c === cols;
      const dx = edge ? 0 : Math.sin(phase * 1.2 + c * 0.9 + r * 1.3) * cw * 0.28;
      const dy = edge ? 0 : Math.cos(phase * 1.1 + r * 0.8 - c * 1.1) * ch * 0.28;
      row.push([mx + c * cw + dx, my + r * ch + dy]);
    }
    pts.push(row);
  }
  const stroke = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = pts[r][c];
      const b = pts[r][c + 1];
      const d = pts[r + 1][c];
      const e = pts[r + 1][c + 1];
      stroke.moveTo(a[0], a[1]);
      stroke.lineTo(b[0], b[1]);
      stroke.lineTo(e[0], e[1]);
      stroke.lineTo(d[0], d[1]);
      stroke.closePath();
      stroke.moveTo(a[0], a[1]);
      stroke.lineTo(e[0], e[1]);
      if (specAt(frame, (c + r) / (cols + rows)) > 0.64) {
        red.moveTo(a[0], a[1]);
        red.lineTo(b[0], b[1]);
        red.lineTo(e[0], e[1]);
        red.closePath();
      }
    }
  }
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(stroke);
}

/** Kagome Lattice — Japanese basket-weave tri-hexagonal grid */
export function drawKagomeLattice(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const r = Math.max(18, (42 - complexity * 14) * s);
  const dx = r * 2;
  const dy = r * Math.sqrt(3);
  const fg = new Path2D();
  const red = new Path2D();
  for (let y = my - dy; y < my + h + dy; y += dy) {
    const rowIdx = Math.round(y / dy);
    const ox = rowIdx % 2 === 0 ? 0 : r;
    for (let x = mx - dx; x < mx + w + dx; x += dx) {
      const px = x + ox;
      const sp = specAt(frame, Math.abs(Math.sin((px - mx) * 0.008 + phase)));
      const t = sp > 0.6 ? red : fg;
      t.moveTo(px - r, y);
      t.lineTo(px + r, y);
      t.moveTo(px - r * 0.5, y - dy * 0.5);
      t.lineTo(px + r * 0.5, y + dy * 0.5);
      t.moveTo(px + r * 0.5, y - dy * 0.5);
      t.lineTo(px - r * 0.5, y + dy * 0.5);
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
  ctx.restore();
}

/** Crossed Moiré Grid — rotating fine line grids producing optical interference */
export function drawMoireGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const span = Math.hypot(w, h) * 0.6;
  const step = Math.max(10, 18 * s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  for (let g = 0; g < 2; g++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(g === 0 ? 0.04 : 0.04 + Math.sin(phase * 0.45) * 0.22 + frame.subEnergy * 0.14);
    const p = new Path2D();
    for (let x = -span; x <= span; x += step) {
      p.moveTo(x, -span);
      p.lineTo(x, span);
    }
    ctx.strokeStyle = g === 1 && frame.subPulse > 0.55 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1.2, 2.2 * s);
    ctx.stroke(p);
    ctx.restore();
  }
  ctx.restore();
}

/** Dot Wave Matrix — precision uniform grid shifting dot radius on wave crests */
export function drawDotWaveMatrix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(28 + complexity * 20);
  const rows = Math.max(14, Math.round(cols * (h / Math.max(1, w))));
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wave = 0.5 + 0.5 * Math.sin(c * 0.35 + phase * 2.2) * Math.cos(r * 0.32 - phase * 1.6);
      const sp = specAt(frame, c / cols);
      const rad = Math.min(cw, ch) * (0.08 + (wave * 0.45 + sp * 0.55) * 0.38);
      const px = mx + (c + 0.5) * cw;
      const py = my + (r + 0.5) * ch;
      const t = sp > 0.62 && wave > 0.5 ? red : fg;
      t.moveTo(px + rad, py);
      t.arc(px, py, rad, 0, Math.PI * 2);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Plus-Cross Registration Field — rotating Swiss crosshair lattice */
export function drawPlusCrossField(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(14 + complexity * 10);
  const rows = Math.max(8, Math.round(cols * (h / Math.max(1, w))));
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = mx + (c + 0.5) * cw;
      const py = my + (r + 0.5) * ch;
      const sp = specAt(frame, Math.hypot(c / cols - 0.5, r / rows - 0.5) * 1.4);
      const arm = Math.min(cw, ch) * (0.14 + sp * 0.34);
      const ang = sp * 1.8 + phase * 0.6;
      const cA = Math.cos(ang) * arm;
      const sA = Math.sin(ang) * arm;
      const t = sp > 0.62 ? red : fg;
      t.moveTo(px - cA, py - sA);
      t.lineTo(px + cA, py + sA);
      t.moveTo(px + sA, py - cA);
      t.lineTo(px - sA, py + cA);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Herringbone Chevron Weave — rhythmic zigzag parquet flooring pattern */
export function drawChevronWeave(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(10 + complexity * 10);
  const rows = Math.round(14 + complexity * 14);
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = mx + c * cw;
      const y = my + r * ch;
      const sp = specAt(frame, ((c / cols) + phase * 0.2) % 1);
      const tilt = (c % 2 === 0 ? 1 : -1) * ch * 0.5;
      const t = sp > 0.62 ? red : fg;
      if ((r + c) % 2 === 0) {
        t.moveTo(x, y);
        t.lineTo(x + cw, y + tilt);
        t.lineTo(x + cw, y + ch * 0.6 + tilt);
        t.lineTo(x, y + ch * 0.6);
        t.closePath();
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Organic Cellular Coral — multi-scale binary reaction-like islands */
export function drawCellularCoral(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, complexity } = rc;
  const gx = Math.round(48 + complexity * 24);
  const gy = Math.max(26, Math.round(gx * (h / Math.max(1, w))));
  const cw = w / gx;
  const ch = h / gy;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r < gy; r++) {
    for (let c = 0; c < gx; c++) {
      const nx = c / gx;
      const ny = r / gy;
      const v =
        Math.sin(nx * 14 + Math.cos(ny * 8 + phase)) *
        Math.cos(ny * 12 - Math.sin(nx * 7 - phase * 0.8));
      const sp = specAt(frame, nx);
      if (v + sp * 0.45 > 0.66) red.rect(mx + c * cw, my + r * ch, cw + 0.5, ch + 0.5);
      else if (v + sp * 0.35 > 0.25) fg.rect(mx + c * cw, my + r * ch, cw + 0.5, ch + 0.5);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** PCB Circuit Traces — crisp Manhattan/45° copper routing with via pads */
export function drawCircuitBoard(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const traces = Math.round(28 + complexity * 28);
  const fg = new Path2D();
  const red = new Path2D();
  const tick = Math.floor(phase * 1.2);

  for (let i = 0; i < traces; i++) {
    let x = mx + hash2(i, 1, seedOffset) * w;
    let y = my + hash2(i, 2, seedOffset) * h;
    const sp = specAt(frame, i / traces);
    const t = sp > 0.62 ? red : fg;
    t.moveTo(x, y);
    for (let seg = 0; seg < 4; seg++) {
      const len = (28 + hash2(i, seg + tick, seedOffset) * 70) * s;
      const dir = Math.floor(hash2(i + seg, tick, seedOffset) * 8) * (Math.PI / 4);
      x = Math.max(mx, Math.min(mx + w, x + Math.cos(dir) * len));
      y = Math.max(my, Math.min(my + h, y + Math.sin(dir) * len));
      t.lineTo(x, y);
    }
    red.rect(x - 3 * s, y - 3 * s, 6 * s, 6 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
