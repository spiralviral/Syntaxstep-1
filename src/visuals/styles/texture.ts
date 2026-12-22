import { StyleRenderCtx, hash2, specAt } from './types';

// Ten textured geometric styles. Three colours only (ground, ink, red), so both polarities work.
// Everything is drawn as vectors in frame units, so 4K exports carry real detail.

const TAU = Math.PI * 2;
type G = CanvasRenderingContext2D;
type Pt = [number, number];
type Fn = (rc: StyleRenderCtx) => void;

interface Env {
  g: G;
  w: number;
  h: number;
  /** One thousandth of the short side */
  u: number;
  t: number;
  rc: StyleRenderCtx;
  seed: number;
  /** Drum envelopes, 1 on the hit and decaying */
  kick: number;
  snare: number;
  hat: number;
  /** Beats elapsed, with an eased step at the start of each one */
  beats: number;
  ink: string;
  red: string;
  bg: string;
  cache: <T>(key: string, make: () => T) => T;
}

const style = (draw: (e: Env) => void): Fn => (rc) => {
  const m = rc.memory(() => ({ seed: rc.seedOffset, kick: 0, snare: 0, hat: 0, key: '', value: undefined as unknown }));
  const { ctx: g, w, h, beat } = rc;
  m.kick = beat.kick || beat.newBeat ? 1 : m.kick * 0.9;
  m.snare = beat.snare ? 1 : m.snare * 0.86;
  m.hat = beat.hat ? 1 : m.hat * 0.8;
  const step = Math.min(1, beat.phase * 4);
  g.save();
  g.translate(rc.mx, rc.my);
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.lineCap = 'butt';
  g.lineJoin = 'miter';
  draw({
    g, w, h, rc,
    u: Math.min(w, h) / 1000,
    t: rc.phase,
    seed: m.seed,
    kick: m.kick,
    snare: m.snare,
    hat: m.hat,
    beats: beat.bar * 4 + beat.beatInBar + step * step * (3 - 2 * step),
    ink: rc.pal.fgHigh,
    red: rc.pal.accent,
    bg: rc.pal.bg,
    cache: <T,>(key: string, make: () => T): T => {
      if (m.key !== key) {
        m.key = key;
        m.value = make();
      }
      return m.value as T;
    },
  });
  g.restore();
};

const path = (g: G, pts: Pt[]) => {
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
};
const stroke = (g: G, color: string, width: number) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
};
/** Canvas stroking slows sharply as one path grows, so long lists are drawn in small batches */
const batched = <T,>(g: G, items: T[], add: (item: T) => void, color: string, width: number, size = 24) => {
  for (let i = 0; i < items.length; i += size) {
    g.beginPath();
    for (let j = i; j < Math.min(items.length, i + size); j++) add(items[j]);
    stroke(g, color, width);
  }
};
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** Parallel lines at angle `a`, trimmed to a convex polygon without using clip() */
const hatch = (g: G, pts: Pt[], a: number, gap: number, shift = 0) => {
  const nx = -Math.sin(a), ny = Math.cos(a);
  const d = pts.map(([x, y]) => x * nx + y * ny);
  const lo = Math.min(...d), hi = Math.max(...d);
  for (let o = Math.ceil((lo - shift) / gap) * gap + shift; o < hi; o += gap) {
    let n = 0;
    for (let i = 0; i < pts.length && n < 2; i++) {
      const j = (i + 1) % pts.length;
      if (d[i] > o === d[j] > o) continue;
      const [x, y] = mix(pts[i], pts[j], (o - d[i]) / (d[j] - d[i]));
      if (n++ === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
  }
};

// ---------- 342 Hatch Facets ----------
const facets = style(({ g, w, h, u, t, rc, seed, kick, ink, red, bg }) => {
  const size = Math.min(w, h) / (3 + Math.round(rc.complexity * 3));
  const cols = Math.ceil(w / size), rows = Math.ceil(h / size);
  const vert = (i: number, j: number): Pt => {
    const edge = i <= 0 || j <= 0 || i >= cols || j >= rows ? 0 : size * 0.34;
    const a = hash2(i, j, seed) * TAU + t * (0.6 + hash2(j, i, seed));
    return [(i * w) / cols + Math.cos(a) * edge, (j * h) / rows + Math.sin(a) * edge];
  };
  const front = (1 - kick) * Math.hypot(w, h);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const [a, b, c, d] = [vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)];
      const tris = (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      tris.forEach((tri, k) => {
        const id = (j * cols + i) * 2 + k;
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const wave = Math.exp(-(((Math.hypot(cx - w / 2, cy - h / 2) - front) / (size * 0.8)) ** 2)) * kick;
        const level = specAt(rc.frame, hash2(id, 3, seed) * 0.8);
        const angle = Math.floor(hash2(id, 1, seed) * 6) * (Math.PI / 6) + wave * Math.PI * 0.5;
        const gap = u * (8 + 16 * hash2(id, 2, seed)) * (1.15 - level * 0.55);
        g.beginPath();
        hatch(g, tri, angle, gap, t * u * 30);
        if (level > 0.45 || hash2(id, 5, seed) > 0.78) hatch(g, tri, angle + Math.PI / 2, gap * 1.6);
        stroke(g, hash2(id, 4, seed) > 0.86 || wave > 0.4 ? red : ink, gap * (0.22 + level * 0.3));
        g.beginPath();
        path(g, tri);
        stroke(g, bg, u * 9);
        stroke(g, ink, u * 1.6);
      });
    }
});

// ---------- 343 Grain Spheres ----------
const spheres = style(({ g, w, h, u, t, rc, seed, kick, snare, ink, red, bg, cache }) => {
  const balls = cache(`${w}x${h}`, () => {
    // Greedy circle packing, largest first
    const out: number[][] = [];
    const short = Math.min(w, h);
    for (let i = 0; i < 1800 && out.length < 26; i++) {
      const x = hash2(i, 1, seed) * w, y = hash2(i, 2, seed) * h;
      let r = short * (i < 40 ? 0.28 : i < 500 ? 0.17 : 0.09);
      for (const [ox, oy, or] of out) r = Math.min(r, Math.hypot(x - ox, y - oy) - or - short * 0.012);
      if (r > short * 0.04) out.push([x, y, r]);
    }
    return out;
  });
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.beginPath();
  hatch(g, [[0, 0], [w, 0], [w, h], [0, h]], -0.6, u * 14, t * u * 40);
  stroke(g, ink, u * 1.1);
  balls.forEach(([x, y, r0], n) => {
    const r = r0 * (1 + (n % 3 === 0 ? kick * 0.07 : 0) + rc.frame.subEnergy * 0.03);
    g.beginPath();
    g.arc(x, y, r + u * 8, 0, TAU);
    g.fillStyle = bg;
    g.fill();
    const az = t * (n % 2 ? 1.3 : -1) + n;
    const lx = Math.cos(az) * 0.7, ly = Math.sin(az) * 0.7, lz = 0.55;
    const count = Math.min(5200, Math.round((r * r) / (u * u * 9)));
    const dot = u * 3.4;
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const q = Math.sqrt(hash2(i, n, 7)), a = hash2(n, i, 11) * TAU;
      const px = Math.cos(a) * q, py = Math.sin(a) * q;
      const light = Math.max(0, px * lx + py * ly + Math.sqrt(1 - q * q) * lz);
      if (hash2(i, n, 13) > light * light * 1.3 + 0.03) continue;
      const s = dot * (0.7 + light);
      g.rect(x + px * r - s / 2, y + py * r - s / 2, s, s);
    }
    g.fillStyle = n % 4 === 1 ? red : ink;
    g.fill();
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    stroke(g, ink, u * 1.6);
    // Latitude bands flash on the snare
    if (snare > 0.15 && n % 2 === 0) {
      g.beginPath();
      for (let k = -2; k <= 2; k++) {
        const ry = (k / 3) * r, half = Math.sqrt(r * r - ry * ry);
        g.moveTo(x - half, y + ry);
        g.quadraticCurveTo(x, y + ry + r * 0.22, x + half, y + ry);
      }
      stroke(g, n % 4 === 1 ? ink : red, u * 5 * snare);
    }
  });
});

// ---------- 344 Segment Dial ----------
const dial = style(({ g, w, h, u, t, rc, seed, beats, hat, ink, red, bg }) => {
  const cx = w / 2, cy = h / 2, max = Math.hypot(w, h) / 2;
  const band = Math.min(w, h) / (13 + Math.round(rc.complexity * 5));
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  for (let k = 1; k * band < max; k++) {
    const r0 = k * band + u * 4, r1 = (k + 1) * band - u * 4;
    const n = 4 + Math.floor(hash2(k, 1, seed) * 4) + Math.floor(k / 2);
    const turn = (k % 2 ? 1 : -1) * ((beats * TAU) / (n * 4) + t * 0.15);
    const level = specAt(rc.frame, (k % 20) / 24);
    for (let i = 0; i < n; i++) {
      const id = k * 61 + i;
      const a0 = (i / n) * TAU + turn, a1 = ((i + 1) / n) * TAU + turn - (u * 9) / r1;
      const kind = Math.floor(hash2(id, 2, seed) * 5);
      const color = hash2(id, 3 + Math.floor(beats), seed) > 0.9 ? red : ink;
      g.beginPath();
      if (kind === 0) {
        // Radial ticks
        const step = (u * (9 - level * 4)) / r1;
        for (let a = a0; a < a1; a += step) {
          g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        }
        stroke(g, color, u * 2.4);
      } else if (kind === 1) {
        // Concentric hairlines
        for (let r = r0 + u * 2; r < r1; r += u * (11 - level * 5)) {
          g.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
          g.arc(cx, cy, r, a0, a1);
        }
        stroke(g, color, u * 2.6);
      } else if (kind === 2) {
        // Dot courses
        for (let r = r0 + u * 6, row = 0; r < r1; r += u * 13, row++)
          for (let a = a0 + (row % 2) * ((u * 6) / r); a < a1; a += (u * 13) / r) {
            const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, d = u * (2.4 + level * 2.5 + hat);
            g.moveTo(x + d, y);
            g.arc(x, y, d, 0, TAU);
          }
        g.fillStyle = color;
        g.fill();
      } else if (kind === 3) {
        // Solid sector, cut by a zigzag
        g.arc(cx, cy, r1, a0, a1);
        g.arc(cx, cy, r0, a1, a0, true);
        g.fillStyle = color;
        g.fill();
        g.beginPath();
        const step = (u * 22) / r1;
        for (let a = a0, j = 0; a < a1; a += step, j++) {
          const r = j % 2 ? r0 + (r1 - r0) * 0.25 : r1 - (r1 - r0) * 0.25;
          g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        stroke(g, bg, u * 4);
      } else {
        g.arc(cx, cy, r1, a0, a1);
        g.arc(cx, cy, r0, a1, a0, true);
        g.closePath();
        stroke(g, color, u * 1.8);
      }
    }
  }
});

// ---------- 345 Pursuit Tiles ----------
const pursuit = style(({ g, w, h, u, t, rc, seed, kick, beats, ink, red, bg }) => {
  const size = Math.min(w, h) / (3 + Math.round(rc.complexity * 3));
  const cols = Math.ceil(w / size), rows = Math.ceil(h / size);
  const ox = (w - cols * size) / 2, oy = (h - rows * size) / 2;
  const lines: Pt[][] = [], accents: Pt[][] = [], cores: Pt[][] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = ox + i * size, y = oy + j * size;
      const sq: Pt[] = [[x, y], [x + size, y], [x + size, y + size], [x, y + size]];
      const split = hash2(i, j, seed) > 0.55;
      const shapes = !split ? [sq] : hash2(j, i, seed) > 0.5 ? [[sq[0], sq[1], sq[2]], [sq[0], sq[2], sq[3]]] : [[sq[0], sq[1], sq[3]], [sq[1], sq[2], sq[3]]];
      shapes.forEach((shape, s) => {
        let pts = (i + j + s) % 2 ? shape : [...shape].reverse();
        const level = specAt(rc.frame, ((i + j * 2) % 9) / 11);
        const k = 0.07 + 0.035 * Math.sin(t * 2 + (i - j) * 0.6) + level * 0.07 + kick * 0.02;
        const hot = (i + j + Math.floor(beats)) % 7 === 0 && s === 0;
        const depth = Math.round(16 + rc.complexity * 10);
        for (let n = 0; n < depth; n++) {
          (hot && n % 3 === 0 ? accents : lines).push(pts);
          pts = pts.map((p, v) => mix(p, pts[(v + 1) % pts.length], k));
        }
        cores.push(pts);
      });
    }
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  batched(g, lines, (p) => path(g, p), ink, u * 1.7, 8);
  batched(g, accents, (p) => path(g, p), red, u * 3.2, 8);
  g.beginPath();
  cores.forEach((p) => path(g, p));
  g.fillStyle = red;
  g.fill();
});

// ---------- 346 Stripe Ledger ----------
const ledger = style(({ g, w, h, u, t, rc, seed, snare, ink, red, bg, cache }) => {
  const era = Math.floor(rc.beat.bar / 2);
  const blocks = cache(`${w}x${h}:${era}`, () => {
    let out = [[0, 0, w, h]];
    for (let n = 0; n < 34; n++) {
      // Always cut the largest block, across its longer side
      out.sort((a, b) => b[2] * b[3] - a[2] * a[3]);
      const [x, y, bw, bh] = out.shift()!;
      const k = 0.3 + Math.round(hash2(n, era, seed) * 4) * 0.1;
      if (bw > bh) out.push([x, y, bw * k, bh], [x + bw * k, y, bw * (1 - k), bh]);
      else out.push([x, y, bw, bh * k], [x, y + bh * k, bw, bh * (1 - k)]);
    }
    return out;
  });
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  blocks.forEach(([x, y, bw, bh], n) => {
    const level = specAt(rc.frame, (n % 17) / 20);
    const kind = Math.floor(hash2(n, era + 3, seed) * 6);
    const flip = snare > 0.25 && hash2(n, rc.beat.bar * 4 + rc.beat.beatInBar, seed) > 0.8;
    const color = flip ? bg : hash2(n, 9, seed) > 0.82 ? red : ink;
    const gap = u * (12 + 14 * hash2(n, 4, seed));
    const slide = t * u * (40 + 80 * hash2(n, 5, seed)) * (n % 2 ? 1 : -1);
    const rect: Pt[] = [[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]];
    g.save();
    g.beginPath();
    path(g, rect);
    g.clip();
    if (flip) {
      g.fillStyle = red;
      g.fill();
    }
    g.beginPath();
    if (kind < 3) {
      hatch(g, rect, [0, Math.PI / 2, Math.PI / 4][kind], gap, slide);
      stroke(g, color, gap * (0.18 + level * 0.6));
    } else if (kind === 3) {
      // Wavy rules
      for (let yy = y - gap; yy < y + bh + gap; yy += gap)
        for (let xx = x, first = true; xx <= x + bw + gap; xx += gap * 0.5, first = false)
          g[first ? 'moveTo' : 'lineTo'](xx, yy + Math.sin((xx + slide) / (gap * 1.4)) * gap * (0.3 + level * 0.7));
      stroke(g, color, gap * 0.28);
    } else if (kind === 4) {
      // Chevrons
      for (let yy = y - gap * 3; yy < y + bh + gap * 3; yy += gap * 1.3)
        for (let xx = x - gap, j = 0; xx <= x + bw + gap * 2; xx += gap * 1.5, j++)
          g[j ? 'lineTo' : 'moveTo'](xx, yy + (j % 2) * gap * (1 + level));
      stroke(g, color, gap * 0.3);
    } else {
      // Staggered dots
      for (let yy = y + gap / 2, row = 0; yy < y + bh; yy += gap, row++)
        for (let xx = x + ((row % 2) * gap) / 2; xx < x + bw + gap; xx += gap) {
          const d = gap * (0.14 + 0.3 * level + 0.1 * Math.sin((xx + yy) / (gap * 4) - t * 5));
          g.moveTo(xx + d, yy);
          g.arc(xx, yy, Math.max(u, d), 0, TAU);
        }
      g.fillStyle = color;
      g.fill();
    }
    g.restore();
    g.beginPath();
    path(g, rect);
    stroke(g, bg, u * 14);
    stroke(g, ink, u * 1.4);
  });
});

// ---------- 347 Fan Scales ----------
const scales = style(({ g, w, h, u, t, rc, seed, kick, ink, red, bg }) => {
  const R = Math.min(w, h) / (7 + Math.round(rc.complexity * 3));
  const front = (1 - kick) * h * 1.2;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  for (let j = 0; j * R * 0.5 < h + R; j++)
    for (let i = -1; i * R * 2 < w + R; i++) {
      const x = (i + (j % 2) / 2) * R * 2, y = j * R * 0.5;
      const id = j * 97 + i;
      const swell = Math.sin(x / (R * 3) + y / (R * 2.2) - t * 3);
      const level = specAt(rc.frame, (j % 16) / 20);
      const hit = Math.abs(h - y - front) < R && kick > 0.1;
      g.beginPath();
      g.arc(x, y, R, 0, TAU);
      g.fillStyle = bg;
      g.fill();
      g.beginPath();
      if (hash2(id, 1, seed) > 0.8) {
        // A ribbed scale among the ringed ones
        for (let k = 0; k <= 22; k++) {
          const a = Math.PI + (k / 22) * Math.PI + swell * 0.07;
          g.moveTo(x + Math.cos(a) * R * 0.25, y + Math.sin(a) * R * 0.25);
          g.lineTo(x + Math.cos(a) * R * 0.94, y + Math.sin(a) * R * 0.94);
        }
        g.moveTo(x + R * 0.96, y);
        g.arc(x, y, R * 0.96, 0, Math.PI, true);
        stroke(g, hit ? red : ink, u * (2 + level * 2));
      } else {
        const rings = 5 + Math.floor(hash2(id, 2, seed) * 3);
        for (let k = 0; k < rings; k++) {
          const r = R * ((k + 0.5 + swell * 0.35) / rings) * 0.97;
          if (r <= 0) continue;
          g.moveTo(x + r, y);
          g.arc(x, y, r, 0, Math.PI, true);
        }
        stroke(g, hit ? red : ink, (R / rings) * (0.2 + level * 0.45));
      }
      if (hash2(id, 3, seed) > 0.84) {
        g.beginPath();
        g.arc(x, y, R * (0.16 + level * 0.12), 0, Math.PI, true);
        g.fillStyle = red;
        g.fill();
      }
    }
});

// ---------- 348 Quasi Quilt (Penrose rhombs) ----------
const quilt = style(({ g, w, h, u, t, rc, kick, beats, ink, red, bg, cache }) => {
  const levels = rc.complexity > 0.7 ? 6 : 5;
  const R = Math.hypot(w, h) * 0.68;
  const tris = cache(`${w}x${h}:${levels}`, () => {
    const PHI = (1 + Math.sqrt(5)) / 2;
    let out: [number, Pt, Pt, Pt][] = [];
    for (let i = 0; i < 10; i++) {
      let b: Pt = [Math.cos(((2 * i - 1) * Math.PI) / 10) * R, Math.sin(((2 * i - 1) * Math.PI) / 10) * R];
      let c: Pt = [Math.cos(((2 * i + 1) * Math.PI) / 10) * R, Math.sin(((2 * i + 1) * Math.PI) / 10) * R];
      if (i % 2 === 0) [b, c] = [c, b];
      out.push([0, [0, 0], b, c]);
    }
    for (let l = 0; l < levels; l++) {
      const next: typeof out = [];
      for (const [kind, a, b, c] of out) {
        if (kind === 0) {
          const p = mix(a, b, 1 / PHI);
          next.push([0, c, p, b], [1, p, c, a]);
        } else {
          const q = mix(b, a, 1 / PHI), r = mix(b, c, 1 / PHI);
          next.push([1, r, c, a], [1, q, r, b], [0, r, q, a]);
        }
      }
      out = next;
    }
    return out;
  });
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2);
  g.rotate(t * 0.04);
  g.scale(1 + kick * 0.02, 1 + kick * 0.02);
  const ring = (((beats / 4) % 1) * R) / 1.2;
  const reach = Math.hypot(w, h) / 2 + R / 8;
  const plain: typeof tris = [], hot: typeof tris = [];
  for (const tri of tris) {
    const d = Math.hypot(tri[1][0], tri[1][1]);
    if (d > reach) continue;
    (Math.abs(d - ring) < R * 0.045 ? hot : plain).push(tri);
  }
  [plain, hot].forEach((set, s) => {
    for (const kind of [0, 1]) {
      const half = set.filter((tri) => tri[0] === kind);
      batched(g, half, ([, a, b, c]) => {
        const level = specAt(rc.frame, (Math.hypot(a[0], a[1]) / R) % 0.8);
        const n = (kind ? 4 : 6) + Math.round(level * 2);
        // Each half of a rhomb is ruled in a different direction
        const [o, p, q] = kind ? [c, a, b] : [b, a, c];
        for (let i = 1; i < n; i++) {
          const from = mix(o, p, i / n), to = mix(o, q, i / n);
          g.moveTo(from[0], from[1]);
          g.lineTo(to[0], to[1]);
        }
      }, s === 1 || kind === 1 ? red : ink, u * (kind ? 3.4 : 2));
    }
  });
  batched(g, [...plain, ...hot], ([, a, b, c]) => {
    g.moveTo(b[0], b[1]);
    g.lineTo(a[0], a[1]);
    g.lineTo(c[0], c[1]);
  }, ink, u * 3.4);
});

// ---------- 349 Spiral Mosaic ----------
const spiral = style(({ g, w, h, u, t, rc, seed, beats, ink, red, bg }) => {
  const cx = w / 2, cy = h / 2;
  const n = 18 + Math.round(rc.complexity * 10);
  const q = 1 + (TAU / n) * 0.85; // ring ratio that keeps the cells near square
  const r0 = Math.min(w, h) * 0.085;
  const max = Math.hypot(w, h) / 2;
  const zoom = beats * 0.25 + t * 0.2;
  const whole = Math.floor(zoom), part = zoom - whole;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  for (let k = 0; r0 * q ** (k + part - 1) < max; k++) {
    const id = k - whole;
    const ra = r0 * q ** (k + part - 1), rb = r0 * q ** (k + part);
    const twist = ((id * Math.PI) / n) % TAU;
    const level = specAt(rc.frame, (((id % 14) + 14) % 14) / 18);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + twist, a1 = ((i + 1) / n) * TAU + twist;
      const P = (r: number, a: number): Pt => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
      const quad: Pt[] = [P(ra, a0), P(rb, a0), P(rb, a1), P(ra, a1)];
      const kind = (((i + id * 3) % 4) + 4) % 4;
      const color = hash2(i, id, seed) > 0.88 - level * 0.15 ? red : ink;
      const lw = Math.max(u * 0.8, (rb - ra) * 0.035);
      g.beginPath();
      if (kind === 0) {
        for (let j = 1; j < 7; j++) {
          const r = ra + ((rb - ra) * j) / 7;
          g.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
          g.arc(cx, cy, r, a0, a1);
        }
        stroke(g, color, lw * (1 + level * 2));
      } else if (kind === 1) {
        for (let j = 1; j < 8; j++) {
          const a = a0 + ((a1 - a0) * j) / 8;
          g.moveTo(cx + Math.cos(a) * ra, cy + Math.sin(a) * ra);
          g.lineTo(cx + Math.cos(a) * rb, cy + Math.sin(a) * rb);
        }
        stroke(g, color, lw * (1 + level * 2));
      } else if (kind === 2) {
        const m: Pt = P((ra + rb) / 2, (a0 + a1) / 2);
        for (const s of [0.86, 0.6, 0.34]) path(g, quad.map((p) => mix(m, p, s)));
        stroke(g, color, lw * 1.4);
        g.beginPath();
        path(g, quad.map((p) => mix(m, p, 0.1 + level * 0.18)));
        g.fillStyle = color;
        g.fill();
      } else {
        path(g, quad);
        g.fillStyle = color;
        g.fill();
        g.beginPath();
        hatch(g, quad, (a0 + a1) / 2 + Math.PI / 4, (rb - ra) * 0.16);
        stroke(g, bg, lw * 1.8);
      }
      g.beginPath();
      path(g, quad);
      stroke(g, ink, lw);
    }
  }
});

// ---------- 350 Slice Monolith ----------
const monolith = style(({ g, w, h, u, t, rc, seed, kick, snare, ink, red, bg }) => {
  const short = Math.min(w, h);
  // Each shape returns where a horizontal line at y enters and leaves it
  const shapes: ((y: number) => [number, number] | null)[] = [];
  for (let i = 0; i < 9; i++) {
    const cx = w * (0.15 + 0.7 * hash2(i, 1, seed)) + Math.sin(t * (0.7 + i * 0.13) + i) * short * 0.08;
    const cy = h * ((i + 0.5) / 9) + Math.cos(t * (0.5 + i * 0.11) + i * 2) * short * 0.08;
    const r = short * (0.16 + 0.22 * hash2(i, 2, seed)) * (i === 0 ? 1.35 + kick * 0.08 : 1);
    const kind = i === 0 ? 0 : Math.floor(hash2(i, 3, seed) * 4);
    shapes.push((y) => {
      const d = y - cy;
      if (Math.abs(d) >= r) return null;
      const half =
        kind === 0 ? Math.sqrt(r * r - d * d) // disc
        : kind === 1 ? ((d + r) / 2) * 1.1 // triangle
        : kind === 2 ? r - Math.abs(d) // diamond
        : r * 0.7; // slab
      return [cx - half, cx + half];
    });
  }
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const gap = u * (15 - rc.complexity * 6);
  for (let y = gap / 2, row = 0; y < h; y += gap, row++) {
    const level = specAt(rc.frame, (1 - y / h) * 0.85);
    const tear = (hash2(row >> 2, Math.floor(t * 9), seed) - 0.5) * (snare * 90 * u) + Math.sin(y / (short * 0.09) + t * 4) * level * 34 * u;
    const thick = gap * (0.3 + level * 0.5);
    const spans = shapes.map((f) => f(y));
    const edges = [0, w, ...spans.flatMap((s) => s ?? [])].filter((x) => x >= 0 && x <= w).sort((a, b) => a - b);
    for (let i = 0; i + 1 < edges.length; i++) {
      const from = edges[i], to = edges[i + 1], mid = (from + to) / 2;
      const over = spans.map((s, n) => (s && mid > s[0] && mid < s[1] ? n : -1)).filter((n) => n >= 0);
      const left = from + tear, width = to - from;
      g.fillStyle = over[0] === 0 ? red : ink;
      if (over.length === 0) {
        // Ground: fine staggered dashes
        if (row % 2 === 0)
          for (let x = from + u * 14; x < to - u * 14; x += u * 36) g.fillRect(x + (row % 4) * u * 6, y - u * 0.8, u * (5 + level * 14), u * 1.6);
      } else if (over.length === 1) {
        const kind = over[0] % 3;
        if (kind === 0) g.fillRect(left, y - thick / 2, width, thick); // ruled
        else if (kind === 1)
          for (let x = left; x < left + width; x += u * 16) g.fillRect(x, y - gap / 2, u * (4 + level * 7), gap * 0.86); // columns
        else
          for (let x = left + (row % 2) * u * 9; x < left + width - u * 8; x += u * 18) g.fillRect(x, y - u * 4, u * 8, u * 8); // checks
      } else if (over.length === 2) {
        for (let x = left + ((row * 5) % 14) * u; x < left + width - u * 3; x += u * 14) g.fillRect(x, y - gap / 2, u * 3.5, gap); // diagonal grain
      } else {
        g.fillStyle = red;
        g.fillRect(left, y - gap / 2, width, gap * 0.82);
      }
    }
  }
});

// ---------- 351 Punch Plates ----------
const plates = style(({ g, w, h, u, t, rc, seed, kick, snare, ink, red, bg }) => {
  const size = Math.min(w, h) / (4 + Math.round(rc.complexity * 2));
  const cols = Math.ceil(w / size) + 1, rows = Math.ceil(h / size);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < rows; j++) {
    const slide = (j % 2 ? 1 : -1) * kick * size * 0.16 - (j % 2) * size * 0.5;
    for (let i = 0; i < cols; i++) {
      const id = j * 53 + i;
      const x = i * size + slide, y = j * size;
      const solid = hash2(id, 1, seed) > 0.55;
      const hot = hash2(id, 2 + (snare > 0.3 ? rc.beat.beatInBar + 1 : 0), seed) > 0.84;
      const color = hot ? red : ink;
      const n = 5 + Math.floor(hash2(id, 3, seed) * 5);
      const kind = Math.floor(hash2(id, 4, seed) * 4);
      const cell = (size * 0.9) / n;
      const level = specAt(rc.frame, (id % 13) / 16);
      if (solid) {
        g.fillStyle = color;
        g.fillRect(x + size * 0.02, y + size * 0.02, size * 0.96, size * 0.96);
      }
      g.beginPath();
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          const px = x + size * 0.05 + (a + 0.5) * cell, py = y + size * 0.05 + (b + 0.5) * cell;
          const wave = 0.5 + 0.5 * Math.sin((px + py * 0.7) / (size * 0.5) - t * 5 + Math.hypot(px - w / 2, py - h / 2) / (size * 0.8));
          const r = cell * (0.1 + 0.3 * wave + level * 0.12);
          if (kind === 0) {
            g.moveTo(px + r, py);
            g.arc(px, py, r, 0, TAU);
          } else if (kind === 1) {
            const k = r * 0.34;
            g.rect(px - r, py - k, r * 2, k * 2);
            g.rect(px - k, py - r, k * 2, r - k);
            g.rect(px - k, py + k, k * 2, r - k);
          } else if (kind === 2) {
            path(g, [[px - r, py], [px, py - r], [px + r, py], [px, py + r]]);
          } else {
            const ang = wave * Math.PI + level * 2;
            const dx = Math.cos(ang) * cell * 0.42, dy = Math.sin(ang) * cell * 0.42;
            const nx = -dy * 0.28, ny = dx * 0.28;
            path(g, [[px - dx + nx, py - dy + ny], [px + dx + nx, py + dy + ny], [px + dx - nx, py + dy - ny], [px - dx - nx, py - dy - ny]]);
          }
        }
      g.fillStyle = solid ? bg : color;
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = u * 1.5;
      g.strokeRect(x + size * 0.02, y + size * 0.02, size * 0.96, size * 0.96);
    }
  }
});

export const TEXTURE: [string, string, string, Fn][] = [
  ['tx_facets', 'Hatch Facets', 'A folded mesh ruled with hatching that turns as each kick passes.', facets],
  ['tx_spheres', 'Grain Spheres', 'Stippled globes under orbiting light, banded by the snare.', spheres],
  ['tx_dial', 'Segment Dial', 'Rings of ticked, dotted and zigzag sectors stepping with the beat.', dial],
  ['tx_pursuit', 'Pursuit Tiles', 'Nested rotating polygons that wind tighter with the spectrum.', pursuit],
  ['tx_ledger', 'Stripe Ledger', 'A patchwork of ruled, waved and dotted blocks, recut every two bars.', ledger],
  ['tx_scales', 'Fan Scales', 'Overlapping ringed and ribbed fans swelling in waves.', scales],
  ['tx_quilt', 'Quasi Quilt', 'Penrose rhombs ruled in two directions, swept by a red ring.', quilt],
  ['tx_spiral', 'Spiral Mosaic', 'Textured cells falling outward along a twisting polar grid.', spiral],
  ['tx_monolith', 'Slice Monolith', 'Overlapping solids cut into scanlines that tear on the snare.', monolith],
  ['tx_plates', 'Punch Plates', 'Perforated plates whose holes breathe with the bass.', plates],
];
