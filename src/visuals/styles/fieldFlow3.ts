import { StyleRenderCtx, hash2, specAt } from './types';

/** Neural Synaptic Graph — interconnected node web firing on transients */
export function drawNeuralWeb(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const nodes = Math.round(24 + complexity * 20);
  const pts: Array<{ x: number; y: number; e: number }> = [];
  for (let i = 0; i < nodes; i++) {
    const e = specAt(frame, i / nodes);
    const x = mx + w * (0.08 + 0.84 * (0.5 + 0.45 * Math.sin(phase * (0.35 + hash2(i, 1, seedOffset) * 0.4) + i)));
    const y = my + h * (0.08 + 0.84 * (0.5 + 0.45 * Math.cos(phase * (0.3 + hash2(i, 2, seedOffset) * 0.4) + i * 1.4)));
    pts.push({ x, y, e });
  }
  const fg = new Path2D();
  const red = new Path2D();
  const maxD = Math.min(w, h) * 0.28;
  for (let i = 0; i < nodes; i++) {
    for (let j = i + 1; j < nodes; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < maxD) {
        const t = pts[i].e > 0.58 || pts[j].e > 0.58 ? red : fg;
        t.moveTo(pts[i].x, pts[i].y);
        t.lineTo(pts[j].x, pts[j].y);
      }
    }
    const sz = Math.max(3, (4 + pts[i].e * 8) * s);
    (pts[i].e > 0.5 ? red : fg).rect(pts[i].x - sz * 0.5, pts[i].y - sz * 0.5, sz, sz);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(0.9, 1.1 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.3, 1.8 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Flock Boids Vectors — schooling arrow triangles steering around center */
export function drawBoidsSwarm(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const count = Math.round(48 + complexity * 54);
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < count; i++) {
    const t = phase * (0.45 + hash2(i, 1, seedOffset) * 0.3) + i * 0.14;
    const x = mx + w * (0.5 + 0.42 * Math.sin(t + Math.cos(t * 0.5)));
    const y = my + h * (0.5 + 0.4 * Math.cos(t * 0.8 + Math.sin(t * 0.6)));
    const ang = t * 1.1 + frame.phaseCorrelation * 0.4;
    const sz = Math.max(5, (8 + frame.highEnergy * 8) * s);
    const p = i % 5 === 0 ? red : fg;
    p.moveTo(x + Math.cos(ang) * sz, y + Math.sin(ang) * sz);
    p.lineTo(x + Math.cos(ang + 2.4) * sz * 0.7, y + Math.sin(ang + 2.4) * sz * 0.7);
    p.lineTo(x + Math.cos(ang - 2.4) * sz * 0.7, y + Math.sin(ang - 2.4) * sz * 0.7);
    p.closePath();
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Lightning Branch Bolts — recursive midpoint fractal discharges on peaks */
export function drawLightningArcs(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s } = rc;
  const bolts = 4 + Math.round(frame.clickPulse * 4);
  const fg = new Path2D();
  const red = new Path2D();
  const seed = Math.floor(phase * 8);

  const bolt = (x0: number, y0: number, x1: number, y1: number, depth: number, idx: number, target: Path2D) => {
    if (depth === 0) {
      target.moveTo(x0, y0);
      target.lineTo(x1, y1);
      return;
    }
    const mxp = (x0 + x1) * 0.5 + (hash2(idx, depth, seedOffset + seed) - 0.5) * 90 * s;
    const myp = (y0 + y1) * 0.5 + (hash2(depth, idx, seedOffset + seed) - 0.5) * 60 * s;
    bolt(x0, y0, mxp, myp, depth - 1, idx * 2, target);
    bolt(mxp, myp, x1, y1, depth - 1, idx * 2 + 1, target);
  };

  for (let b = 0; b < bolts; b++) {
    const startX = mx + (b / Math.max(1, bolts - 1)) * w;
    bolt(startX, my, startX + (hash2(b, 9, seed) - 0.5) * w * 0.4, my + h, 4, b + 1, b % 2 === 0 ? red : fg);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.8 * s);
  ctx.stroke(red);
}

/** Seismic Fault Waves — horizontal tectonic strata buckling cleanly */
export function drawTectonicStrata(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const strata = Math.round(14 + complexity * 14);
  const gap = h / strata;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < strata; i++) {
    const baseY = my + (i + 0.5) * gap;
    const sp = specAt(frame, i / strata);
    const t = sp > 0.62 ? red : fg;
    for (let xStep = 0; xStep <= 48; xStep++) {
      const u = xStep / 48;
      const x = mx + u * w;
      const fault = u > 0.48 && u < 0.52 ? 18 * s * (frame.subPulse + 0.3) : 0;
      const y = baseY + Math.sin(u * 8 + phase * 1.4 + i * 0.4) * gap * 0.42 * (0.6 + sp) + fault;
      if (xStep === 0) t.moveTo(x, y);
      else t.lineTo(x, y);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Audio Sand Dunes — crisp overlapping parabolic desert ridge waves */
export function drawSandDunes(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const layers = 9;
  for (let l = 0; l < layers; l++) {
    const baseY = my + h * (0.18 + (l / layers) * 0.72);
    const sp = specAt(frame, l / layers);
    const p = new Path2D();
    p.moveTo(mx, my + h);
    for (let i = 0; i <= 50; i++) {
      const t = i / 50;
      const y = baseY - (Math.sin(t * Math.PI * 2 + phase * 0.8 + l * 0.9) * 0.5 + 0.5) * h * (0.09 + sp * 0.14);
      p.lineTo(mx + t * w, y);
    }
    p.lineTo(mx + w, my + h);
    p.closePath();
    ctx.fillStyle = pal.bg;
    ctx.fill(p);
    ctx.strokeStyle = l % 3 === 0 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1.4, 2.2 * s);
    ctx.stroke(p);
  }
}

/** Plasma Filament Web — high-energy arcing sine tendrils from center */
export function drawPlasmaFilaments(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const arms = 18;
  const fg = new Path2D();
  const red = new Path2D();

  for (let aIdx = 0; aIdx < arms; aIdx++) {
    const baseAng = (aIdx / arms) * Math.PI * 2 + phase * 0.25;
    const sp = specAt(frame, aIdx / arms);
    const t = sp > 0.56 ? red : fg;
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const r = u * maxR;
      const ang = baseAng + Math.sin(u * 6 - phase * 3 + aIdx) * 0.32 * (0.5 + sp);
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) t.moveTo(px, py);
      else t.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.1, 1.5 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.stroke(red);
}

/** Pulsar Timing Jets — rotating dual relativistic beam cones */
export function drawPulsarJets(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.46 * vectorScale;
  const rot = phase * 0.9;
  const spread = 0.22 + frame.subPulse * 0.16;

  ctx.fillStyle = pal.accent;
  for (const dir of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, rot + dir - spread, rot + dir + spread);
    ctx.closePath();
    ctx.fill();
  }
  const rings = new Path2D();
  for (let i = 1; i <= 8; i++) {
    const r = (maxR * i) / 8;
    rings.moveTo(cx + r, cy);
    rings.arc(cx, cy, r, 0, Math.PI * 2);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(rings);
  ctx.fillStyle = pal.bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 18 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/** Standing Wave Strings — orthogonal acoustic drumhead grid */
export function drawDrumheadGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const n = 12;
  const fg = new Path2D();
  const red = new Path2D();
  for (let r = 0; r <= n; r++) {
    const t = r % 4 === 0 ? red : fg;
    for (let c = 0; c <= 40; c++) {
      const u = c / 40;
      const v = r / n;
      const disp = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * Math.sin(u * Math.PI * 3 + phase * 3) * (22 + frame.subEnergy * 55) * s;
      const px = mx + u * w;
      const py = my + v * h + disp;
      if (c === 0) t.moveTo(px, py);
      else t.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Magnetic Ferrofluid Spikes — spiked organic crown radiating from dark sphere */
export function drawFerrofluidCrown(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const baseR = Math.min(w, h) * 0.2 * vectorScale;
  const spikes = 36;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2 + phase * 0.25;
    const sp = specAt(frame, i / spikes);
    const len = baseR * (0.35 + sp * 1.1 + frame.subPulse * 0.35);
    const t = sp > 0.62 ? red : fg;
    t.moveTo(cx + Math.cos(a - 0.06) * baseR, cy + Math.sin(a - 0.06) * baseR);
    t.lineTo(cx + Math.cos(a) * (baseR + len), cy + Math.sin(a) * (baseR + len));
    t.lineTo(cx + Math.cos(a + 0.06) * baseR, cy + Math.sin(a + 0.06) * baseR);
    t.closePath();
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.fillStyle = pal.fg;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
  ctx.fill();
  void s;
}

/** Streamline Rain — slanted diagonal velocity streaks modulated by highEnergy */
export function drawVelocityRain(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const drops = Math.round(90 + complexity * 140);
  const fg = new Path2D();
  const red = new Path2D();
  const angle = 0.22 + frame.phaseCorrelation * 0.14;
  const dx = Math.sin(angle);
  const dy = Math.cos(angle);

  for (let i = 0; i < drops; i++) {
    const bx = hash2(i, 1, seedOffset) * w;
    const fall = ((hash2(i, 2, seedOffset) + phase * (0.65 + (i % 4) * 0.28)) % 1);
    const x = mx + bx;
    const y = my + fall * h;
    const len = (18 + frame.highEnergy * 54 + (i % 7) * 5) * s;
    const t = i % 7 === 0 || frame.clickPulse > 0.55 ? red : fg;
    t.moveTo(x, y);
    t.lineTo(x + dx * len, y + dy * len);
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
