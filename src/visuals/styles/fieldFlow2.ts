import { StyleRenderCtx, hash2, specAt } from './types';

/** Chladni Nodal Plate — authentic acoustic standing-wave plate patterns */
export function drawChladniPlate(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, complexity } = rc;
  const gx = Math.round(56 + complexity * 24);
  const gy = Math.max(30, Math.round(gx * (h / Math.max(1, w))));
  const cw = w / gx;
  const ch = h / gy;
  const m = 1 + Math.round(frame.spectralCentroid * 5);
  const n = 2 + ((Math.floor(phase * 0.4) + Math.round(frame.lastRatio * 2)) % 6);
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < gy; r++) {
    const ny = (r / gy) * Math.PI;
    for (let c = 0; c < gx; c++) {
      const nx = (c / gx) * Math.PI;
      const val =
        Math.cos(n * nx) * Math.cos(m * ny) -
        Math.cos(m * nx) * Math.cos(n * ny);
      const av = Math.abs(val);
      if (av < 0.08 + frame.subPulse * 0.06) {
        red.rect(mx + c * cw, my + r * ch, cw + 0.5, ch + 0.5);
      } else if (av < 0.22) {
        fg.rect(mx + c * cw, my + r * ch, cw + 0.5, ch + 0.5);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Gravity Slingshot Streamlines — orbital trajectories curving around twin masses */
export function drawGravityStreams(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const m1 = { x: cx - w * 0.2, y: cy + Math.sin(phase * 0.6) * h * 0.16 };
  const m2 = { x: cx + w * 0.2, y: cy - Math.sin(phase * 0.5) * h * 0.16 };
  const rays = Math.round(18 + complexity * 14);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < rays; i++) {
    let x = mx;
    let y = my + ((i + 0.5) / rays) * h;
    let vx = 8 * s;
    let vy = 0;
    const t = i % 4 === 0 ? red : fg;
    t.moveTo(x, y);
    for (let st = 0; st < 110; st++) {
      for (const m of [m1, m2]) {
        const dx = m.x - x;
        const dy = m.y - y;
        const d2 = Math.max(900, dx * dx + dy * dy);
        const f = (1200 + frame.subEnergy * 1800) * s / d2;
        vx += (dx / Math.sqrt(d2)) * f;
        vy += (dy / Math.sqrt(d2)) * f;
      }
      x += vx;
      y += vy;
      if (x > mx + w || y < my || y > my + h) break;
      t.lineTo(x, y);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(m1.x - 8 * s, m1.y - 8 * s, 16 * s, 16 * s);
  ctx.fillRect(m2.x - 8 * s, m2.y - 8 * s, 16 * s, 16 * s);
}

/** Solar Flare Loops — arching coronal plasma ribbons around dark disk */
export function drawSolarCorona(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const r = Math.min(w, h) * 0.2 * vectorScale;
  const loops = 28;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < loops; i++) {
    const a0 = (i / loops) * Math.PI * 2 + phase * 0.25;
    const sp = specAt(frame, i / loops);
    const a1 = a0 + 0.35 + sp * 0.55;
    const mid = (a0 + a1) * 0.5;
    const peak = r * (1.25 + sp * 1.15 + frame.subPulse * 0.25);
    const t = sp > 0.58 || i % 7 === 0 ? red : fg;
    t.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    t.quadraticCurveTo(cx + Math.cos(mid) * peak, cy + Math.sin(mid) * peak, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke();
}

/** Isobaric Weather Front — swirling cyclonic pressure contours */
export function drawWeatherIsobars(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5 + Math.cos(phase * 0.4) * w * 0.14;
  const cy = my + h * 0.5 + Math.sin(phase * 0.35) * h * 0.12;
  const rings = 16;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 1; r <= rings; r++) {
    const base = Math.min(w, h) * 0.045 * r;
    const t = r % 4 === 0 ? red : fg;
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const wob = Math.sin(a * 3 + phase + r * 0.35) * 14 * s * (1 + frame.subEnergy);
      const px = cx + Math.cos(a) * (base + wob) * 1.15;
      const py = cy + Math.sin(a) * (base - wob * 0.6) * 0.85;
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
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
  ctx.restore();
}

/** Fluid Vortex Field — counter-rotating twin whirlpools of particle dashes */
export function drawTwinVortex(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const count = Math.round(180 + complexity * 180);
  const v1 = { x: mx + w * 0.34, y: my + h * 0.5 };
  const v2 = { x: mx + w * 0.66, y: my + h * 0.5 };
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < count; i++) {
    const pole = i % 2 === 0 ? v1 : v2;
    const dir = i % 2 === 0 ? 1 : -1;
    const rad = Math.min(w, h) * (0.06 + hash2(i, 1, seedOffset) * 0.38);
    const ang = hash2(i, 2, seedOffset) * Math.PI * 2 + phase * dir * (0.5 + 0.12 / Math.max(0.08, rad / w));
    const px = pole.x + Math.cos(ang) * rad;
    const py = pole.y + Math.sin(ang) * rad;
    const len = (6 + frame.highEnergy * 18 + (i % 5) * 2) * s;
    const t = i % 6 === 0 ? red : fg;
    t.moveTo(px, py);
    t.lineTo(px - Math.sin(ang) * len * dir, py + Math.cos(ang) * len * dir);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Acoustic Wavefront — expanding circular pressure pulses from beat center */
export function drawAcousticWavefront(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.hypot(w, h) * 0.55;
  const count = 18;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < count; i++) {
    const t = ((i / count) + phase * 0.32) % 1;
    const r = t * maxR;
    const sp = specAt(frame, t);
    const target = i % 3 === 0 || sp > 0.62 ? red : fg;
    target.moveTo(cx + r, cy);
    target.arc(cx, cy, r, 0, Math.PI * 2);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.6 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 3 * s);
  ctx.stroke(red);
  ctx.restore();
}

/** Wind Tunnel Streamlines — laminar air ribbons deflecting around airfoil */
export function drawWindTunnel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const lines = Math.round(18 + complexity * 16);
  const cx = mx + w * 0.45;
  const cy = my + h * 0.5;
  const obsR = Math.min(w, h) * (0.12 + frame.subPulse * 0.05);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < lines; i++) {
    const y0 = my + ((i + 0.5) / lines) * h;
    const target = i % 5 === 0 ? red : fg;
    for (let xStep = 0; xStep <= 60; xStep++) {
      const px = mx + (xStep / 60) * w;
      const dx = px - cx;
      const dy = y0 - cy;
      const d = Math.max(obsR * 0.8, Math.hypot(dx, dy));
      const push = (obsR * obsR) / d * Math.sign(dy || 1);
      const wake = px > cx ? Math.sin(px * 0.04 - phase * 6 + i) * frame.midEnergy * 16 * s : 0;
      const py = Math.max(my + 2, Math.min(my + h - 2, y0 + push * 0.85 + wake));
      if (xStep === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
  ctx.fillStyle = pal.bg;
  ctx.beginPath();
  ctx.arc(cx, cy, obsR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke();
}

/** Lissajous Particle Drift — shimmering star-stream ribbons sweeping space */
export function drawStarStream(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const stars = Math.round(140 + complexity * 180);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < stars; i++) {
    const a = hash2(i, 1, seedOffset) * Math.PI * 2;
    const z = ((hash2(i, 2, seedOffset) - phase * (0.45 + frame.subEnergy * 0.6)) % 1 + 1) % 1;
    const r0 = (1 - z) * Math.hypot(w, h) * 0.58;
    const r1 = (1 - Math.max(0, z - 0.06)) * Math.hypot(w, h) * 0.58;
    const t = i % 5 === 0 || z < 0.25 ? red : fg;
    t.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    t.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** Double Pendulum Chaos — coupled kinetic vector arms & orbit trace */
export function drawDoublePendulum(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.44;
  const l1 = Math.min(w, h) * 0.22 * vectorScale;
  const l2 = Math.min(w, h) * 0.2 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < 64; i++) {
    const t = phase - i * 0.06;
    const a1 = Math.sin(t * 1.1) * (1.2 + frame.subEnergy * 0.8);
    const a2 = Math.cos(t * 1.9 + frame.spectralCentroid * 2) * 2.1;
    const x1 = cx + Math.sin(a1) * l1;
    const y1 = cy + Math.cos(a1) * l1;
    const x2 = x1 + Math.sin(a2) * l2;
    const y2 = y1 + Math.cos(a2) * l2;
    if (i === 0) {
      red.moveTo(cx, cy);
      red.lineTo(x1, y1);
      red.lineTo(x2, y2);
      fg.moveTo(x2, y2);
    } else fg.lineTo(x2, y2);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2.5, 4 * s);
  ctx.stroke(red);
}

/** Vector Metronome Fan — synchronized ticking pendulum array */
export function drawPendulumWave(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const count = 20;
  const pivotX = mx + w * 0.5;
  const pivotY = my + 12 * s;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < count; i++) {
    const len = h * (0.28 + (i / count) * 0.62);
    const ang = Math.sin(phase * (1 + i * 0.08)) * (0.48 + frame.subEnergy * 0.25);
    const bx = pivotX + Math.sin(ang) * len;
    const by = pivotY + Math.cos(ang) * len;
    const t = i % 4 === 0 ? red : fg;
    t.moveTo(pivotX, pivotY);
    t.lineTo(bx, by);
    t.rect(bx - 5 * s, by - 5 * s, 10 * s, 10 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
