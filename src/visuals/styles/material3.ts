import { StyleRenderCtx, hash2 } from './types';
import { layer } from './material2';

const TAU = Math.PI * 2;
const inks = (rc: StyleRenderCtx) => [rc.pal.bg, rc.pal.fgHigh, rc.pal.accent];

// ---------- 291 Torn Collage ----------
export function drawTornCollage(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, beat, isPlaying } = rc;
  const m = rc.memory(() => ({ c: undefined as HTMLCanvasElement | undefined, n: 0, seed: rc.seedOffset }));
  const { g, fresh } = layer(m, w, h);
  const col = inks(rc);
  const paste = (size: number, stretch: number) => {
    const n = m.n++;
    const r = (k: number) => hash2(n, k, m.seed);
    const tone = n % 3, sides = 3 + Math.floor(r(1) * 6);
    g.save();
    g.translate(r(2) * w, r(3) * h);
    g.rotate(r(4) * TAU);
    g.beginPath();
    for (let i = 0; i < sides * 14; i++) {
      const u = i / (sides * 14), side = Math.floor(u * sides), f = u * sides - side;
      const a = (side / sides) * TAU, b = ((side + 1) / sides) * TAU;
      const tear = 1 + (hash2(n, i, 5) - 0.5) * 0.09;
      g.lineTo((Math.cos(a) * (1 - f) + Math.cos(b) * f) * size * stretch * tear, ((Math.sin(a) * (1 - f) + Math.sin(b) * f) * size * tear) / stretch);
    }
    g.closePath();
    g.shadowColor = col[0];
    g.shadowBlur = h * 0.02;
    g.fillStyle = col[tone];
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = col[tone === 1 ? 2 : 1];
    g.lineWidth = h * 0.004;
    g.stroke();
    // Some pieces carry printed stripes or dots
    if (r(6) > 0.6) {
      g.clip();
      g.fillStyle = col[(tone + 1) % 3];
      const gap = size * (0.12 + r(7) * 0.15), reach = size * stretch * 1.2;
      for (let x = -reach; x < reach; x += gap)
        if (r(8) > 0.5) g.fillRect(x, -reach, gap * 0.4, reach * 2);
        else for (let y = -reach; y < reach; y += gap) g.fillRect(x, y, gap * 0.45, gap * 0.45);
    }
    g.restore();
  };
  if (fresh) for (let i = 0; i < 24; i++) paste(h * (0.1 + hash2(i, 9, m.seed) * 0.3), 1);
  if (isPlaying) {
    if (beat.kick) paste(h * (0.14 + hash2(m.n, 10, m.seed) * 0.24), 1);
    if (beat.snare) paste(h * 0.14, 2.8);
    if (beat.hat) paste(h * 0.035, 1.4);
  }
  ctx.drawImage(m.c!, mx, my, w, h);
}

// ---------- 294 One-Beat Alignment ----------
export function drawAlignment(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, beat, vectorScale } = rc;
  const t = Math.min(1, (beat.beatInBar + beat.phase) / 4);
  const fig = (beat.bar + (t > 0.5 ? 1 : 0)) % 4;
  const turn = (beat.bar % 2 ? -1 : 1) * 1.5 * Math.sin(Math.PI * t) ** 1.6;
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const col = inks(rc);
  const N = 1800, R = h * 0.42 * vectorScale;
  for (let i = 0; i < N; i++) {
    const u = i / N, a = u * TAU * [6, 1, 1, 9][fig];
    let r: number, b = a;
    if (fig === 0) r = (Math.floor(u * 6) + 1) / 6; // rings
    else if (fig === 1) { b = u * TAU * 7; r = Math.sqrt(u); } // spiral
    else if (fig === 2) r = (0.55 + 0.45 * Math.abs(Math.cos(a * 4))) * (i % 3 ? 1 : 0.55); // star
    else r = Math.abs(Math.cos(a * 2.5 / 9 * 2)) * 0.9 + 0.1; // rosette
    const x = Math.cos(b) * r * R + (hash2(i, fig, 1) - 0.5) * 6;
    const y = Math.sin(b) * r * R + (hash2(i, fig, 2) - 0.5) * 6;
    const z = (hash2(i, fig, 3) - 0.5) * w;
    const px = mx + w / 2 + x * cos + z * sin, py = my + h / 2 + y * (1 + (z * sin) / (w * 2));
    const len = h * (0.008 + hash2(i, 4, 4) * 0.016), dir = b + turn * 3;
    ctx.fillStyle = col[i % 5 ? 1 : 2];
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(dir) * len, py + Math.sin(dir) * len);
    ctx.lineTo(px + Math.cos(dir + 2.3) * len, py + Math.sin(dir + 2.3) * len);
    ctx.lineTo(px + Math.cos(dir - 2.3) * len, py + Math.sin(dir - 2.3) * len);
    ctx.fill();
  }
}

// ---------- 295 Sandpile ----------
export function drawSandpile(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, beat, isPlaying } = rc;
  const GW = Math.round(Math.sqrt((14400 * w) / h)), GH = Math.round(14400 / GW);
  const m = rc.memory(() => ({ z: new Int32Array(GW * GH), total: 0, n: 0, dropped: false, shape: GW }));
  if (m.shape !== GW) {
    m.shape = GW;
    m.z = new Int32Array(GW * GH);
    m.total = 0;
  }
  /** Four mirrored pours keep the avalanches symmetrical */
  const pour = (dx: number, dy: number, grains: number) => {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) m.z[((GH >> 1) + sy * dy) * GW + (GW >> 1) + sx * dx] += grains;
    m.total += grains * 4;
  };
  const settle = (sweeps: number) => {
    const z = m.z;
    for (let s = 0; s < sweeps; s++)
      for (let y = 1; y < GH - 1; y++)
        for (let k = y * GW + 1; k < y * GW + GW - 1; k++) {
          const q = z[k] >> 2;
          if (!q) continue;
          z[k] &= 3;
          z[k - 1] += q; z[k + 1] += q; z[k - GW] += q; z[k + GW] += q;
        }
  };
  if ((beat.isDrop && !m.dropped) || m.total > 30000 || !m.total) {
    m.z.fill(0);
    m.total = 0;
    // Three heaps along the long side fill tall and wide frames alike
    const tall = GH > GW;
    pour(0, 0, 900);
    pour(tall ? 0 : Math.floor(GW * 0.3), tall ? Math.floor(GH * 0.3) : 0, 350);
    settle(400);
  }
  m.dropped = beat.isDrop;
  if (isPlaying) {
    pour(0, 0, 3);
    if (beat.kick) pour(0, 0, 120);
    if (beat.snare) { m.n++; pour(Math.floor(hash2(m.n, 1, 7) * GW * 0.35), Math.floor(hash2(m.n, 2, 7) * GH * 0.35), 60); }
  }
  settle(12);
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  const cw = w / GW, ch = h / GH;
  for (let k = 0; k < m.z.length; k++) {
    const v = Math.min(3, m.z[k]);
    if (v) paths[[0, 2, 1, 2][v]].rect(mx + (k % GW) * cw, my + Math.floor(k / GW) * ch, cw + 0.5, ch + 0.5);
  }
  const col = inks(rc);
  ctx.fillStyle = col[2]; ctx.fill(paths[2]);
  ctx.fillStyle = col[1]; ctx.fill(paths[1]);
}

// ---------- 296 Living Network ----------
const NW = 200, NH = 112, AGENTS = 3500;
export function drawLivingNetwork(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, beat, isPlaying, frame } = rc;
  const m = rc.memory(() => ({ trail: new Float32Array(NW * NH), next: new Float32Array(NW * NH), a: new Float32Array(AGENTS * 3), ripple: 999, born: false, seed: rc.seedOffset }));
  const food = Array.from({ length: 5 }, (_, i) => [NW * (0.1 + 0.8 * hash2(i, beat.bar, m.seed)), NH * (0.1 + 0.8 * hash2(i + 9, beat.bar, m.seed))]);
  const step = () => {
    const { a, trail } = m;
    const read = (x: number, y: number) => trail[(((y | 0) + NH) % NH) * NW + (((x | 0) + NW) % NW)];
    for (let i = 0; i < a.length; i += 3) {
      const sense = (d: number) => read(a[i] + Math.cos(a[i + 2] + d) * 7, a[i + 1] + Math.sin(a[i + 2] + d) * 7);
      const f = sense(0), l = sense(-0.6), r = sense(0.6);
      if (f < l || f < r) a[i + 2] += l > r ? -0.45 : 0.45;
      a[i] = (a[i] + Math.cos(a[i + 2]) + NW) % NW;
      a[i + 1] = (a[i + 1] + Math.sin(a[i + 2]) + NH) % NH;
      trail[(a[i + 1] | 0) * NW + (a[i] | 0)] += 1;
    }
    for (const [x, y] of food) trail[(y | 0) * NW + (x | 0)] += 60;
    for (let y = 0; y < NH; y++)
      for (let x = 0; x < NW; x++) {
        const l = (x + NW - 1) % NW, r = (x + 1) % NW, u = ((y + NH - 1) % NH) * NW, c = y * NW, d = ((y + 1) % NH) * NW;
        m.next[c + x] = ((trail[u + l] + trail[u + x] + trail[u + r] + trail[c + l] + trail[c + x] + trail[c + r] + trail[d + l] + trail[d + x] + trail[d + r]) / 9) * 0.9;
      }
    m.trail = m.next;
    m.next = trail;
  };
  if (!m.born) {
    m.born = true;
    for (let i = 0; i < AGENTS * 3; i += 3) m.a.set([hash2(i, 1, m.seed) * NW, hash2(i, 2, m.seed) * NH, hash2(i, 3, m.seed) * TAU], i);
    for (let i = 0; i < 90; i++) step();
  }
  if (isPlaying) step();
  if (beat.kick) m.ripple = 0;
  m.ripple += 4;
  const white = new Path2D(), red = new Path2D();
  const cw = w / NW, ch = h / NH;
  for (let k = 0; k < NW * NH; k++) {
    const v = Math.min(1, m.trail[k] / (5 - frame.subEnergy * 2));
    if (v < 0.25) continue;
    const x = k % NW, y = Math.floor(k / NW);
    const hot = food.some(([fx, fy]) => Math.abs(Math.hypot(x - fx, y - fy) - m.ripple) < 4);
    (hot ? red : white).rect(mx + x * cw + (cw * (1 - v)) / 2, my + y * ch + (ch * (1 - v)) / 2, cw * v * 1.25, ch * v * 1.25);
  }
  const col = inks(rc);
  ctx.fillStyle = col[1]; ctx.fill(white);
  ctx.fillStyle = col[2]; ctx.fill(red);
}
