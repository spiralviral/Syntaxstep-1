import { StyleRenderCtx, hash2 } from './types';

const TAU = Math.PI * 2;

function frameClip({ ctx, mx, my, w, h }: StyleRenderCtx) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
}

// ---------- 287 Marbled Ink ----------
const PTS = 180;
type Drop = { p: Float32Array; tone: number };
type Marble = {
  drops: Drop[]; n: number; seed: number;
  grow: { x: number; y: number; left: number }[];
  comb: { a: number; o: number; left: number; gap: number }[];
};

/** Ink of area `add` entering at (x,y) pushes every existing point outward */
function displace(m: Marble, x: number, y: number, add: number) {
  for (const { p } of m.drops)
    for (let i = 0; i < p.length; i += 2) {
      const dx = p[i] - x;
      const dy = p[i + 1] - y;
      const k = Math.sqrt(1 + add / Math.max(1e-6, dx * dx + dy * dy));
      p[i] = x + dx * k;
      p[i + 1] = y + dy * k;
    }
}

function addDrop(m: Marble, aspect: number, radius: number, animate: boolean) {
  const i = m.n++;
  const x = aspect * (0.15 + 0.7 * hash2(i, 1, m.seed));
  const y = 0.15 + 0.7 * hash2(i, 2, m.seed);
  const p = new Float32Array(PTS * 2);
  for (let j = 0; j < PTS; j++) {
    p[j * 2] = x + Math.cos((j / PTS) * TAU) * 0.004;
    p[j * 2 + 1] = y + Math.sin((j / PTS) * TAU) * 0.004;
  }
  if (animate) m.grow.push({ x, y, left: radius * radius });
  else displace(m, x, y, radius * radius);
  m.drops.push({ p, tone: i % 4 });
  // The newest drop has no area yet when placed instantly, so set it directly
  if (!animate) for (let j = 0; j < p.length; j += 2) {
    p[j] = x + Math.cos((j / 2 / PTS) * TAU) * radius;
    p[j + 1] = y + Math.sin((j / 2 / PTS) * TAU) * radius;
  }
  if (m.drops.length > 72) {
    // Prefer retiring ink that has already flowed out of the frame
    const gone = m.drops.findIndex(({ p }) => {
      let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
      for (let j = 0; j < p.length; j += 2) {
        l = Math.min(l, p[j]); r = Math.max(r, p[j]);
        t = Math.min(t, p[j + 1]); b = Math.max(b, p[j + 1]);
      }
      return r < 0 || l > aspect || b < 0 || t > 1;
    });
    m.drops.splice(Math.max(0, gone), 1);
  }
}

/** Add points where an outline has been stretched, so long runs stay smooth */
function refine(d: Drop) {
  const p = d.p;
  if (p.length >= 1200) return;
  const out: number[] = [];
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], y = p[i + 1];
    const nx = p[(i + 2) % p.length], ny = p[(i + 3) % p.length];
    out.push(x, y);
    const len = Math.hypot(nx - x, ny - y);
    if (len > 0.02 && len < 1) out.push((x + nx) / 2, (y + ny) / 2);
  }
  if (out.length > p.length) d.p = Float32Array.from(out);
}

/** Stylus teeth dragged along angle a; `gap` 0 means a single tooth */
function rake(m: Marble, a: number, o: number, z: number, gap: number) {
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  for (const { p } of m.drops)
    for (let i = 0; i < p.length; i += 2) {
      let d = Math.abs(-p[i] * uy + p[i + 1] * ux - o);
      if (gap) d = Math.abs((d % gap) - gap / 2);
      const s = z * Math.pow(0.5, d / (gap ? gap * 0.18 : 0.05));
      p[i] += ux * s;
      p[i + 1] += uy * s;
    }
}

export function drawMarbledInk(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, beat, pal, complexity } = rc;
  const aspect = w / h;
  const m = rc.memory<Marble>(() => ({ drops: [], n: 0, seed: rc.seedOffset, grow: [], comb: [] }));
  if (!m.n) for (let i = 0; i < 16; i++) addDrop(m, aspect, 0.11 + 0.1 * hash2(i, 0, m.seed), false);
  if (beat.newBar) m.drops.forEach(refine);
  if (beat.kick) addDrop(m, aspect, 0.08 + frame.subEnergy * 0.12, true);
  if (beat.snare) {
    const a = hash2(m.n, 3, m.seed) * TAU;
    m.comb.push({ a, o: hash2(m.n, 4, m.seed) - 0.3, left: 0.16, gap: 0 });
  }
  if (beat.hat && m.comb.length < 3) m.comb.push({ a: beat.beatInBar % 2 ? 0 : Math.PI / 2, o: 0, left: 0.012, gap: 0.09 - complexity * 0.04 });
  for (const g of m.grow) {
    const add = g.left * 0.2;
    displace(m, g.x, g.y, add);
    g.left -= add;
  }
  for (const c of m.comb) {
    const z = c.left * 0.14;
    rake(m, c.a, c.o, z, c.gap);
    c.left -= z;
  }
  m.grow = m.grow.filter((g) => g.left > 1e-4);
  m.comb = m.comb.filter((c) => c.left > 0.002);

  frameClip(rc);
  const inks = [pal.fgHigh, pal.bg, pal.accent, pal.bg];
  for (const { p, tone } of m.drops) {
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(mx + p[i] * h, my + p[i + 1] * h);
    ctx.closePath();
    ctx.fillStyle = inks[tone];
    ctx.fill();
  }
  ctx.restore();
}

// ---------- 288 Pinscreen ----------
type Form = { x: number; y: number; r: number; amp: number; ring: boolean; age: number };

export function drawPinscreen(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, beat, phase, pal, s, complexity, vectorScale } = rc;
  const m = rc.memory(() => ({ forms: [] as Form[], n: 0, seed: rc.seedOffset, swell: 0 }));
  if (beat.kick || beat.snare) {
    const i = m.n++;
    m.forms.push({
      x: w * (0.15 + 0.7 * hash2(i, 5, m.seed)),
      y: h * (0.15 + 0.7 * hash2(i, 6, m.seed)),
      r: h * (beat.kick ? 0.2 : 0.11) * vectorScale,
      amp: beat.kick ? 1 : 0.7,
      ring: !beat.kick,
      age: 0,
    });
    if (m.forms.length > 6) m.forms.shift();
  }
  m.swell += (frame.midEnergy - m.swell) * 0.04;
  for (const f of m.forms) f.age++;

  const bigR = h * (0.24 + m.swell * 0.14) * vectorScale;
  const height = (x: number, y: number) => {
    // A slowly turning lobed ring is always behind the screen
    const dx = x - w / 2;
    const dy = y - h / 2;
    const lobe = 1 + 0.25 * Math.sin(Math.atan2(dy, dx) * 5 + phase * 1.5);
    const d0 = (Math.hypot(dx, dy) - bigR * lobe) / (h * 0.11);
    let z = Math.exp(-d0 * d0) * (0.55 + m.swell * 0.5);
    for (const f of m.forms) {
      const d = Math.hypot(x - f.x, y - f.y) / f.r;
      const q = f.ring ? (d - 0.4 - f.age * 0.04) * 3 : d;
      z += f.amp * Math.exp(-q * q) * Math.exp(-f.age / 45) * Math.min(1, f.age / 4);
    }
    return Math.min(1.4, z);
  };

  const step = (17 - complexity * 7) * s;
  const white = new Path2D();
  const red = new Path2D();
  const shafts = new Path2D();
  for (let row = 0, y = step / 2; y < h; y += step * 0.866, row++)
    for (let x = row % 2 ? step : step / 2; x < w; x += step) {
      const z = height(x, y);
      // Light from the upper left
      const slope = height(x + step, y + step) - z;
      const lit = Math.max(0.08, Math.min(1, 0.22 + z * 0.2 + slope * 3.2));
      const tx = mx + x - z * step * 0.9;
      const ty = my + y - z * step * 1.3;
      if (z > 0.08) {
        shafts.moveTo(mx + x, my + y);
        shafts.lineTo(tx, ty);
      }
      const path = z > 0.95 ? red : white;
      const r = step * 0.56 * lit;
      path.moveTo(tx + r, ty);
      path.arc(tx, ty, r, 0, TAU);
    }
  frameClip(rc);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(0.6, s);
  ctx.stroke(shafts);
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(white);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.restore();
}

// ---------- 289 Hinged Sheet ----------
export function drawHingedSheet(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, beat, phase, pal, s, complexity, vectorScale, isPlaying } = rc;
  const m = rc.memory(() => ({ waves: [] as { x: number; y: number; age: number }[], n: 0, seed: rc.seedOffset }));
  if (beat.kick) {
    const i = m.n++;
    const centred = beat.beatInBar === 0;
    m.waves.push({
      x: w * (centred ? 0.5 : hash2(i, 7, m.seed)),
      y: h * (centred ? 0.5 : hash2(i, 8, m.seed)),
      age: 0,
    });
    if (m.waves.length > 5) m.waves.shift();
  }
  for (const v of m.waves) v.age++;

  const d = (120 - complexity * 55) * s * vectorScale;
  const breath = isPlaying ? Math.pow(1 - beat.phase, 3) * (0.12 + frame.subEnergy * 0.22) : 0.12 + 0.1 * Math.sin(phase * 2);
  frameClip(rc);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(mx, my, w, h);
  for (let j = -1; j * d < h + d; j++)
    for (let i = -1; i * d < w + d; i++) {
      const x = i * d;
      const y = j * d;
      let open = 0.04 + breath;
      for (const v of m.waves) {
        const q = (Math.hypot(x - v.x, y - v.y) - v.age * 16 * s) / (d * 1.6);
        open += 0.7 * Math.exp(-q * q) * Math.exp(-v.age / 60);
      }
      const t = Math.min(1, open) * (Math.PI / 4);
      const a = d / (Math.cos(t) + Math.sin(t));
      ctx.save();
      ctx.translate(mx + x, my + y);
      ctx.rotate(((i + j) & 1 ? -t : t));
      for (const [size, colour] of [
        [1, pal.fgHigh],
        [0.72, pal.bg],
        [0.16, pal.accent],
      ] as const) {
        ctx.fillStyle = colour;
        ctx.fillRect((-a * size) / 2, (-a * size) / 2, a * size, a * size);
      }
      ctx.restore();
    }
  ctx.restore();
}
