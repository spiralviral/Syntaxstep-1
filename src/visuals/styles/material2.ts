import { StyleRenderCtx, hash2 } from './types';

const TAU = Math.PI * 2;

/** Persistent paint layer, rebuilt if the frame size changes */
export let layerScale = 1;
export const setLayerScale = (k: number) => (layerScale = k);

export function layer(m: { c?: HTMLCanvasElement }, w: number, h: number) {
  const cw = Math.round(w * layerScale), ch = Math.round(h * layerScale);
  let fresh = false;
  if (!m.c || m.c.width !== cw || m.c.height !== ch) {
    m.c = document.createElement('canvas');
    m.c.width = cw;
    m.c.height = ch;
    fresh = true;
  }
  const g = m.c.getContext('2d')!;
  g.setTransform(layerScale, 0, 0, layerScale, 0, 0);
  return { g, fresh };
}

// ---------- 290 Painted Bar ----------
export function drawPaintedBar(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, beat, pal, complexity, vectorScale, isPlaying, reducedMotion } = rc;
  const m = rc.memory(() => ({ c: undefined as HTMLCanvasElement | undefined, seed: rc.seedOffset, n: 0, bar: -1, t: 0 }));
  const { g, fresh } = layer(m, w, h);
  const inks = [pal.fgHigh, pal.accent, pal.fgHigh, pal.bg];

  /** Paint part of gesture n, from t0 to t1 */
  const stroke = (n: number, t0: number, t1: number, load: number) => {
    const r = (k: number) => hash2(n, k, m.seed);
    const flip = n % 2 === 0;
    const px = [flip ? -0.05 : 1.05, r(1), r(2), flip ? 1.05 : -0.05];
    const py = [r(3), r(4) * 1.6 - 0.3, r(5) * 1.6 - 0.3, r(6)];
    const at = (p: number[], t: number) =>
      (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3];
    const width = h * (0.07 + r(7) * 0.12 + load * 0.14) * vectorScale;
    const hairs = Math.round(60 + complexity * 70);
    g.strokeStyle = inks[n % 4];
    g.lineCap = 'round';
    for (let t = t0; t < t1; t += 0.012) {
      const u = Math.min(t1, t + 0.012);
      const x = at(px, t) * w, y = at(py, t) * h;
      const x2 = at(px, u) * w, y2 = at(py, u) * h;
      const len = Math.hypot(x2 - x, y2 - y) || 1;
      const nx = -(y2 - y) / len, ny = (x2 - x) / len;
      for (let i = 0; i < hairs; i++) {
        // The brush runs dry towards the end of the gesture, hair by hair
        if (hash2(i, Math.floor(t * 14), n) < t * t * 0.75) continue;
        const o = (i / hairs - 0.5 + (hash2(i, n, 3) - 0.5) * 0.04) * width * (0.75 + 0.25 * Math.sin(t * Math.PI));
        g.lineWidth = (width / hairs) * (0.7 + hash2(i, n, 9) * 1.2);
        g.beginPath();
        g.moveTo(x + nx * o, y + ny * o);
        g.lineTo(x2 + nx * o, y2 + ny * o);
        g.stroke();
      }
    }
  };

  if (fresh) {
    g.fillStyle = pal.bg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) stroke(i, 0, 1, 0.3);
    m.n = 9;
    m.t = 0;
  }
  if (isPlaying && !reducedMotion) {
    if (beat.bar !== m.bar) {
      m.bar = beat.bar;
      m.n++;
      m.t = 0;
    }
    const target = Math.min(1, (beat.beatInBar + beat.phase) / 3.8);
    if (target > m.t) {
      stroke(m.n, m.t, target, frame.subEnergy);
      m.t = target;
    }
    if (beat.snare) {
      g.fillStyle = inks[(m.n + 1) % 4];
      const cx = hash2(m.n, beat.beatInBar, 11) * w, cy = hash2(m.n, beat.beatInBar, 12) * h;
      for (let i = 0; i < 45; i++) {
        const a = hash2(i, m.n, 13) * TAU, d = hash2(i, m.n, 14) ** 2 * h * 0.2;
        g.beginPath();
        g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, hash2(i, m.n, 15) ** 3 * h * 0.012 + 0.8, 0, TAU);
        g.fill();
      }
    }
  }
  ctx.drawImage(m.c!, mx, my, w, h);
}

// ---------- 292 Wind Silk ----------
export function drawWindSilk(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, beat, phase, pal, complexity, vectorScale } = rc;
  const m = rc.memory(() => ({ gusts: [] as { age: number; y: number; sharp: boolean }[], n: 0, seed: rc.seedOffset, slash: 0, dropped: false }));
  if (beat.kick || beat.snare) {
    m.gusts.push({ age: 0, y: hash2(m.n++, 21, m.seed), sharp: !beat.kick });
    if (m.gusts.length > 7) m.gusts.shift();
  }
  for (const g of m.gusts) g.age++;
  if (beat.isDrop && !m.dropped) m.slash = 1;
  m.dropped = beat.isDrop;
  m.slash *= 0.996;

  const cols = 90, rows = 56;
  const xs = new Float32Array((cols + 1) * (rows + 1)), ys = xs.slice(), zs = xs.slice();
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows, k = j * (cols + 1) + i;
      let z = Math.sin(u * 11 + v * 4 - phase * 5) * (0.35 + frame.subEnergy * 0.5) + Math.sin(u * 5 - v * 9 - phase * 3) * 0.3;
      for (const g of m.gusts) {
        const q = (u + (v - g.y) * 0.35 - g.age * 0.022) * (g.sharp ? 26 : 9);
        z += Math.exp(-q * q - (v - g.y) ** 2 * 6) * Math.exp(-g.age / 50) * (g.sharp ? 1.1 : 1.8);
      }
      const cut = v - 0.2 - u * 0.6;
      const open = m.slash * Math.exp(-cut * cut * 90) * Math.sin(u * Math.PI);
      zs[k] = z;
      xs[k] = mx + w * (u * 1.16 - 0.08) + z * h * 0.018 * vectorScale;
      ys[k] = my + h * (v * 1.24 - 0.12) - z * h * 0.055 * vectorScale + Math.sign(cut) * open * h * 0.1;
    }

  const paths = [new Path2D(), new Path2D(), new Path2D()]; // black, red, white
  const stripes = 9 + Math.round(complexity * 12);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const k = j * (cols + 1) + i, b = k + cols + 1;
      // Skip cloth torn open by the slash
      if (ys[b] - ys[k] > (h / rows) * 3) continue;
      const slope = zs[k + 1] - zs[k];
      const band = Math.floor((j / rows) * stripes) % 3;
      const tone = slope < -0.09 ? 0 : slope > 0.11 ? 2 : band === 0 ? 1 : band === 1 ? 2 : j % 2 ? 1 : 0;
      const p = paths[tone];
      p.moveTo(xs[k], ys[k]);
      p.lineTo(xs[k + 1], ys[k + 1]);
      p.lineTo(xs[b + 1], ys[b + 1]);
      p.lineTo(xs[b], ys[b]);
      p.closePath();
    }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  [pal.bg, pal.accent, pal.fgHigh].forEach((colour, t) => {
    ctx.fillStyle = ctx.strokeStyle = colour;
    ctx.lineWidth = 0.8;
    ctx.fill(paths[t]);
    ctx.stroke(paths[t]);
  });
  ctx.restore();
}
