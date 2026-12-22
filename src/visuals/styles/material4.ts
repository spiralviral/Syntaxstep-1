import { StyleRenderCtx, hash2 } from './types';
import { layer } from './material2';

const TAU = Math.PI * 2;
type G = CanvasRenderingContext2D;
type R = (k: number) => number;
type Fn = (rc: StyleRenderCtx) => void;
const cols = (rc: StyleRenderCtx) => [rc.pal.bg, rc.pal.fgHigh, rc.pal.accent];
const line = (g: G, c: string, width: number, pts: number[]) => {
  g.strokeStyle = c;
  g.lineWidth = width;
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
};
const poly = (g: G, c: string, pts: number[]) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.fill();
};

/** Accumulating styles: one mark per drum hit on a layer that persists */
const paint = (start: number, mark: (g: G, w: number, h: number, r: R, size: number, n: number, c: string[]) => void): Fn => (rc) => {
  const m = rc.memory(() => ({ c: undefined as HTMLCanvasElement | undefined, n: 0, seed: rc.seedOffset }));
  const { g, fresh } = layer(m, rc.w, rc.h);
  const add = (size: number) => {
    const n = m.n++;
    g.save();
    mark(g, rc.w, rc.h, (k) => hash2(n, k, m.seed), size, n, cols(rc));
    g.restore();
  };
  if (fresh) for (let i = 0; i < start; i++) add(0.7);
  if (rc.beat.kick) add(1.4);
  if (rc.beat.snare) add(1);
  if (rc.beat.hat) add(0.4);
  if (rc.beat.newBeat) add(0.8);
  rc.ctx.drawImage(m.c!, rc.mx, rc.my, rc.w, rc.h);
};

/** Living surfaces: redrawn each frame, with a pulse that travels out from each kick */
const live = (draw: (g: G, w: number, h: number, t: number, pulse: (x: number, y: number) => number, rc: StyleRenderCtx, c: string[]) => void): Fn => (rc) => {
  const m = rc.memory(() => ({ hits: [] as number[][], n: 0 }));
  const { ctx, w, h, beat } = rc;
  if (beat.kick) m.hits.push([hash2(++m.n, 1, 5) * w, hash2(m.n, 2, 5) * h, 0]);
  if (m.hits.length > 5) m.hits.shift();
  for (const p of m.hits) p[2]++;
  const pulse = (x: number, y: number) =>
    m.hits.reduce((z, [hx, hy, age]) => z + Math.exp(-(((Math.hypot(x - hx, y - hy) - age * h * 0.025) / (h * 0.09)) ** 2) - age / 50), 0);
  ctx.save();
  ctx.translate(rc.mx, rc.my);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  draw(ctx, w, h, rc.phase, pulse, rc, cols(rc));
  ctx.restore();
};

const dripWall = paint(30, (g, w, h, r, s, n, c) => {
  const x = r(1) * w, y = r(2) * h * 0.7, size = h * 0.035 * s;
  g.fillStyle = c[n % 3];
  for (let i = 0; i < 14; i++) {
    const dx = (r(10 + i) - 0.5) * size * 5, rad = size * r(30 + i);
    g.beginPath();
    g.arc(x + dx, y + (r(50 + i) - 0.5) * size * 2, rad, 0, TAU);
    g.fill();
    if (i % 3 === 0) {
      const end = y + h * r(70 + i) * 0.6 * s;
      line(g, c[n % 3], rad * 0.45, [x + dx, y, x + dx, end]);
      g.beginPath();
      g.arc(x + dx, end, rad * 0.36, 0, TAU);
      g.fill();
    }
  }
});

const crackle = paint(70, (g, w, h, r, s, n, c) => {
  let x = r(1) * w, y = r(2) * h, a = r(3) * TAU;
  const pts = [x, y];
  for (let i = 0; i < 40 * s; i++) {
    a += (r(10 + i) - 0.5) * 1.1;
    x += Math.cos(a) * h * 0.022;
    y += Math.sin(a) * h * 0.022;
    pts.push(x, y);
  }
  line(g, c[n % 9 === 0 ? 2 : 1], h * 0.007 * s, pts);
  line(g, c[0], h * 0.0015, pts);
});

const shibori = paint(16, (g, w, h, r, s, n, c) => {
  const cx = (Math.floor(r(1) * 4) + 0.5) * (w / 4), cy = (Math.floor(r(2) * 2) + 0.5) * (h / 2);
  const rad = h * (0.06 + r(3) * 0.2) * s, folds = 4 + 2 * Math.floor(r(4) * 4);
  for (let ring = 0; ring < 3; ring++)
    for (let i = 0; i < folds * 9; i++) {
      const a = (i / (folds * 9)) * TAU;
      const q = rad * (1 - ring * 0.27) * (0.8 + 0.2 * Math.abs(Math.cos((a * folds) / 2))) + (hash2(i, n, 3) - 0.5) * h * 0.02;
      g.fillStyle = c[(n + ring) % 3];
      g.globalAlpha = 0.85;
      g.beginPath();
      g.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, h * 0.008 * (1 + hash2(i, ring, n)), 0, TAU);
      g.fill();
    }
});

const scratchboard = paint(90, (g, w, h, r, s, n, c) => {
  const x = r(1) * w, y = r(2) * h, a = r(3) * Math.PI, len = h * 0.16 * s;
  const dx = Math.cos(a), dy = Math.sin(a);
  for (let i = -9; i <= 9; i++) {
    const o = i * h * 0.008, l = len * (1 - Math.abs(i) / 14) * (0.7 + r(20 + i) * 0.6);
    line(g, c[n % 4 === 0 ? 0 : n % 11 === 0 ? 2 : 1], h * 0.0028, [x - dy * o - dx * l, y + dx * o - dy * l, x - dy * o + dx * l, y + dx * o + dy * l]);
  }
});

const crossStitch = paint(60, (g, w, h, r, s, n, c) => {
  const cell = h / 48, cx = Math.floor((r(1) * w) / cell), cy = Math.floor((r(2) * h) / cell), rad = Math.round(3 + 6 * s * r(3));
  for (let i = -rad; i <= rad; i++)
    for (let j = -rad; j <= rad; j++) {
      const d = Math.abs(i) + Math.abs(j);
      if (d > rad || d % 3 === 2) continue;
      const x = (cx + i) * cell, y = (cy + j) * cell, col = c[(n + Math.floor(d / 3)) % 3];
      g.fillStyle = c[0];
      g.fillRect(x, y, cell, cell);
      line(g, col, cell * 0.28, [x + 1, y + 1, x + cell - 1, y + cell - 1]);
      line(g, col, cell * 0.28, [x + cell - 1, y + 1, x + 1, y + cell - 1]);
    }
});

const cutGrid = paint(30, (g, w, h, r, s, n, c) => {
  const cw = w * (0.08 + r(3) * 0.2 * s), ch = h * (0.1 + r(4) * 0.3 * s);
  const x = Math.round((r(1) * w - cw / 2) / (w / 24)) * (w / 24), y = Math.round((r(2) * h - ch / 2) / (h / 16)) * (h / 16);
  g.fillStyle = c[n % 3];
  g.fillRect(x, y, cw, ch);
  g.strokeStyle = c[0];
  g.lineWidth = h * 0.012;
  g.strokeRect(x, y, cw, ch);
  if (r(5) > 0.5)
    for (let i = 1; i < 8; i++) line(g, c[(n + 1) % 3], h * 0.006, r(6) > 0.5 ? [x + (cw * i) / 8, y, x + (cw * i) / 8, y + ch] : [x, y + (ch * i) / 8, x + cw, y + (ch * i) / 8]);
});

const scrawl = paint(20, (g, w, h, r, s, n, c) => {
  const x = r(1) * w, y = r(2) * h, rad = h * 0.09 * s, pts: number[] = [];
  for (let t = 0; t < 60; t += 0.35) pts.push(x + Math.cos(t) * rad * (1 + 0.5 * Math.sin(t * 0.31)) + (t - 30) * (r(3) - 0.5) * h * 0.012, y + Math.sin(t * 1.07) * rad + (t - 30) * (r(4) - 0.5) * h * 0.008);
  line(g, c[n % 5 === 0 ? 2 : n % 2], h * 0.0035 * s, pts);
});

const stringArt = paint(24, (g, w, h, r, s, n, c) => {
  const edge = (u: number) => {
    const p = (((u % 1) + 1) % 1) * 4, f = p % 1;
    return p < 1 ? [f * w, 0] : p < 2 ? [w, f * h] : p < 3 ? [(1 - f) * w, h] : [0, (1 - f) * h];
  };
  const a = r(1), b = r(2);
  for (let i = 0; i < 28; i++) line(g, c[n % 7 === 0 ? 0 : n % 3 === 0 ? 2 : 1], h * 0.0016 * s, [...edge(a + i * 0.006), ...edge(b - i * 0.006)]);
});

const plumage = live((g, w, h, t, pulse, rc, c) => {
  const s = h / 17;
  for (let j = -1; j < 20; j++)
    for (let i = -1; i * s < w + s; i++) {
      const x = (i + (j & 1) / 2) * s, y = j * s * 0.85;
      const lift = pulse(x, y), a = Math.sin(x / h * 5 + t * 3 + j * 0.3) * 0.25 + lift * 0.9;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      for (const [k, col] of [[1, 1], [0.82, lift > 0.35 ? 2 : 0], [0.4, (i + j) % 5 === 0 ? 2 : 1]]) {
        g.fillStyle = c[col];
        g.beginPath();
        g.moveTo(-s * 0.55 * k, 0);
        g.quadraticCurveTo(-s * 0.5 * k, s * 1.3 * k, 0, s * 1.6 * k);
        g.quadraticCurveTo(s * 0.5 * k, s * 1.3 * k, s * 0.55 * k, 0);
        g.fill();
      }
      g.restore();
    }
});

const dominoes = live((g, w, h, t, _p, rc, c) => {
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  const s = h / 22, front = ((rc.beat.bar % 4) * 4 + rc.beat.beatInBar + rc.beat.phase) / 16;
  for (let j = 0; j < 23; j++)
    for (let i = 0; i * s * 0.55 < w; i++) {
      const x = i * s * 0.55, y = (j + 0.5) * s;
      const u = (j & 1 ? w - x : x) / w;
      const reach = front * 1.5 - Math.abs(j - 11) / 22 - u;
      const fall = Math.max(0, Math.min(1, reach * 12)) * 1.25;
      g.save();
      g.translate(x, y + s * 0.4);
      g.rotate(fall * (j & 1 ? -1 : 1));
      g.fillStyle = c[fall > 0 && fall < 1.2 ? 2 : fall ? (Math.hypot(x - w / 2, y - h / 2) % (h * 0.3) < h * 0.15 ? 2 : 1) : 1];
      g.fillRect(-s * 0.11, -s * 0.85, s * 0.22, s * 0.85);
      g.restore();
    }
});

const louvres = live((g, w, h, t, pulse, _rc, c) => {
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  const s = h / 26;
  for (let y = 0; y < h; y += s)
    for (let x = 0; x < w; x += s * 3) {
      const a = Math.sin(x / h * 3 + y / h * 4 - t * 2) + pulse(x, y) * 2;
      const th = Math.abs(Math.sin(a)) * s * 0.9 + 1;
      g.fillStyle = c[a > 1.6 ? 2 : 1];
      g.fillRect(x + 1, y + (s - th) / 2, s * 3 - 3, th);
    }
});

const rings = live((g, w, h, t, pulse, rc, c) => {
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  const max = Math.hypot(w, h) * 0.6, gap = h / 34, drift = ((rc.beat.bar * 4 + rc.beat.beatInBar + rc.beat.phase) * gap) / 2;
  for (let k = 0; k * gap < max; k++) {
    const id = k - Math.floor(drift / gap), r = k * gap + (drift % gap), pts: number[] = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * TAU;
      const q = r * (1 + 0.09 * Math.sin(a * 3 + id * 0.4) + 0.05 * Math.sin(a * 7 - id * 0.7));
      const x = w * 0.42 + Math.cos(a) * q, y = h * 0.54 + Math.sin(a) * q;
      pts.push(x + Math.cos(a) * pulse(x, y) * gap, y + Math.sin(a) * pulse(x, y) * gap);
    }
    line(g, c[id % 6 === 0 ? 2 : 1], gap * (id % 3 === 0 ? 0.6 : 0.25), pts);
  }
});

const grass = live((g, w, h, t, pulse, rc, c) => {
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const x = hash2(i, 1, 2) * w, y = (i / 2600) * h * 1.2, len = h * (0.07 + hash2(i, 2, 2) * 0.1);
    const bend = (Math.sin(x / h * 4 - t * 3 + y / h * 3) * 0.35 + pulse(x, y) * 1.2) * len;
    g.strokeStyle = c[i % 13 === 0 ? 2 : 1];
    g.lineWidth = h * 0.0028;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x, y - len * 0.6, x + bend, y - len + Math.abs(bend) * 0.3);
    g.stroke();
  }
});

const quarry = live((g, w, h, t, pulse, _rc, c) => {
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  const s = h / 18;
  for (let j = 0; j * s * 0.5 < h + s * 3; j++)
    for (let i = -1; i * s * 1.75 < w + s; i++) {
      const x = (i + (j & 1) / 2) * s * 1.75, y = j * s * 0.5;
      const lift = s * (0.3 + 0.5 * Math.sin(x / h * 4 + y / h * 3 - t * 2) ** 2 + pulse(x, y) * 1.6);
      const top = y - lift, a = s * 0.86, b = s * 0.5;
      poly(g, c[2], [x - a, top, x, top + b, x, y + b + s, x - a, y + s]);
      poly(g, c[0], [x + a, top, x, top + b, x, y + b + s, x + a, y + s]);
      poly(g, c[1], [x, top - b, x + a, top, x, top + b, x - a, top]);
      line(g, c[0], 1, [x - a, top, x, top - b, x + a, top, x, top + b, x - a, top]);
    }
});

const curtain = live((g, w, h, t, pulse, rc, c) => {
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  const n = 70;
  for (let i = 0; i < n; i++) {
    const edge = (k: number) => {
      const pts: number[] = [];
      for (let y = 0; y <= h; y += h / 24) {
        const x = (k / n) * w;
        pts.push(x + Math.sin(k * 0.5 + t * 2 + (y / h) * 3) * (w / n) * (0.6 + rc.frame.subEnergy) * (y / h + 0.3) + pulse(x, y) * w * 0.03, y);
      }
      return pts;
    };
    const left = edge(i), right = edge(i + 0.65), back: number[] = [];
    for (let k = right.length - 2; k >= 0; k -= 2) back.push(right[k], right[k + 1]);
    poly(g, c[i % 8 < 4 ? 2 : 1], left.concat(back));
  }
});

export const MORE: [string, string, string, Fn][] = [
  ['drip_wall', 'Drip Wall', 'Drums throw paint that runs in long layered drips.', dripWall],
  ['crackle_glaze', 'Crackle Glaze', 'Hits fracture a glaze with white and red seams.', crackle],
  ['plumage', 'Plumage', 'Rows of feathers ruffled by every kick.', plumage],
  ['shibori', 'Shibori', 'Mirrored fold-dye blooms layering over each other.', shibori],
  ['domino_run', 'Domino Run', 'Rows topple in time over four bars.', dominoes],
  ['louvre_wall', 'Louvre Wall', 'Slats rotate open in waves from each kick.', louvres],
  ['scratchboard', 'Scratchboard', 'Bursts of hatching scratched into the dark.', scratchboard],
  ['cross_stitch', 'Cross Stitch', 'Diamonds embroidered stitch by stitch.', crossStitch],
  ['growth_rings', 'Growth Rings', 'Irregular rings growing outward with the beat.', rings],
  ['tall_grass', 'Tall Grass', 'A dense meadow flattened by gusts.', grass],
  ['cut_grid', 'Cut Grid', 'Painted and striped blocks stacking on the drums.', cutGrid],
  ['scrawl', 'Scrawl', 'Looping gestural lines building into a dense surface.', scrawl],
  ['string_loom', 'String Loom', 'Threads strung edge to edge, one fan per hit.', stringArt],
  ['quarry', 'Quarry', 'Blocks heaving up in waves, seen in relief.', quarry],
  ['velvet_curtain', 'Velvet Curtain', 'Heavy folds swaying with the bass.', curtain],
];
