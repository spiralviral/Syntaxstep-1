import { StyleRenderCtx, specAt, waveAt } from './types';

/** 37: Vector Flow Field — directional needle array driven by smooth audio curl */
export function drawCurlFlowfield(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(18 + complexity * 16);
  const rows = Math.max(10, Math.round(cols * (h / Math.max(1, w))));
  const cw = w / cols;
  const ch = h / rows;
  const len = Math.min(cw, ch) * 0.44;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = mx + (c + 0.5) * cw;
      const py = my + (r + 0.5) * ch;
      const nx = c / cols;
      const ny = r / rows;
      const sp = specAt(frame, Math.hypot(nx - 0.5, ny - 0.5) * 1.3);
      const ang =
        Math.sin(nx * 4.5 + phase * 0.7) * Math.PI +
        Math.cos(ny * 4.2 - phase * 0.6) * Math.PI * 0.8 +
        sp * 2.2;
      const curLen = len * (0.45 + sp * 0.95 + frame.subPulse * 0.25);
      const ex = px + Math.cos(ang) * curLen;
      const ey = py + Math.sin(ang) * curLen;
      const target = sp > 0.6 ? red : fg;
      target.moveTo(px - Math.cos(ang) * curLen * 0.35, py - Math.sin(ang) * curLen * 0.35);
      target.lineTo(ex, ey);
      target.rect(ex - 1.5 * s, ey - 1.5 * s, 3 * s, 3 * s);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(red);
}

/** 38: Moiré Interference — overlapping concentric rings generating optical beats */
export function drawMoireInterference(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.hypot(w, h) * 0.52;
  const ringStep = Math.max(8, (22 - complexity * 8) * s);
  const offset = (0.08 + frame.midEnergy * 0.14 + frame.subPulse * 0.06) * Math.min(w, h);
  const centers = [
    [cx + Math.cos(phase * 0.65) * offset, cy + Math.sin(phase * 0.52) * offset],
    [cx - Math.cos(phase * 0.58) * offset, cy - Math.sin(phase * 0.72) * offset],
  ];

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  const fg = new Path2D();
  const red = new Path2D();
  for (let ci = 0; ci < centers.length; ci++) {
    const [ox, oy] = centers[ci];
    const target = ci === 1 && frame.subPulse > 0.55 ? red : fg;
    for (let r = ringStep; r < maxR; r += ringStep) {
      target.moveTo(ox + r, oy);
      target.arc(ox, oy, r, 0, Math.PI * 2);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.5 * s);
  ctx.stroke(red);
  ctx.restore();
}

/** 39: Magnetic Dipole Flux — true field streamlines between orbiting poles */
export function drawMagneticDipoles(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const span = Math.min(w, h) * (0.24 + frame.subEnergy * 0.14);
  const p1 = { x: cx + Math.cos(phase * 0.6) * span, y: cy + Math.sin(phase * 0.45) * span * 0.6 };
  const p2 = { x: cx - Math.cos(phase * 0.6) * span, y: cy - Math.sin(phase * 0.45) * span * 0.6 };

  const lines = Math.round(24 + complexity * 24);
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < lines; i++) {
    let x = p1.x + Math.cos((i / lines) * Math.PI * 2) * 14 * s;
    let y = p1.y + Math.sin((i / lines) * Math.PI * 2) * 14 * s;
    const target = i % 5 === 0 ? red : fg;
    target.moveTo(x, y);
    for (let step = 0; step < 52; step++) {
      const dx1 = x - p1.x;
      const dy1 = y - p1.y;
      const d1 = Math.max(100, dx1 * dx1 + dy1 * dy1);
      const dx2 = x - p2.x;
      const dy2 = y - p2.y;
      const d2 = Math.max(100, dx2 * dx2 + dy2 * dy2);
      const fx = dx1 / d1 - dx2 / d2;
      const fy = dy1 / d1 - dy2 / d2;
      const mag = Math.max(1e-6, Math.hypot(fx, fy));
      x += (fx / mag) * 14 * s;
      y += (fy / mag) * 14 * s;
      if (x < mx || x > mx + w || y < my || y > my + h) break;
      target.lineTo(x, y);
      if (Math.hypot(x - p2.x, y - p2.y) < 16 * s) break;
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(red);

  // Pole nodes
  ctx.fillStyle = pal.accent;
  ctx.fillRect(p1.x - 8 * s, p1.y - 8 * s, 16 * s, 16 * s);
  ctx.fillStyle = pal.fg;
  ctx.fillRect(p2.x - 8 * s, p2.y - 8 * s, 16 * s, 16 * s);
}

/** 40: Ripple Tank — multi-source circular standing-wave binary interference */
export function drawRippleTank(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, complexity } = rc;
  const gx = Math.round(52 + complexity * 28);
  const gy = Math.max(28, Math.round(gx * (h / Math.max(1, w))));
  const cw = w / gx;
  const ch = h / gy;
  const srcs = [
    [0.32 + Math.sin(phase * 0.4) * 0.08, 0.42],
    [0.68 - Math.cos(phase * 0.35) * 0.08, 0.58],
    [0.5, 0.5 + Math.sin(phase * 0.6) * 0.12],
  ];
  const k = 18 + frame.spectralCentroid * 26;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < gy; r++) {
    const ny = r / gy;
    for (let c = 0; c < gx; c++) {
      const nx = c / gx;
      let sum = 0;
      for (let sIdx = 0; sIdx < srcs.length; sIdx++) {
        const d = Math.hypot(nx - srcs[sIdx][0], (ny - srcs[sIdx][1]) * (h / w));
        sum += Math.sin(d * k - phase * 3.5);
      }
      if (sum > 1.35) {
        red.rect(mx + c * cw, my + r * ch, cw + 0.5, ch + 0.5);
      } else if (sum > 0.35) {
        fg.rect(mx + c * cw, my + r * ch, cw + 0.5, ch + 0.5);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 41: Resonant String Harp — plucked tension strings with harmonic standing waves */
export function drawStringHarp(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const strings = Math.round(14 + complexity * 14);
  const gap = w / (strings + 1);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 1; i <= strings; i++) {
    const bx = mx + i * gap;
    const sp = specAt(frame, i / strings);
    const modeN = 1 + (i % 4);
    const amp = (sp * 0.7 + Math.abs(waveAt(frame.leftTime, i / strings)) * 0.5) * gap * 1.45;
    const hot = sp > 0.6 || (i % 4 === 0 && frame.subPulse > 0.5);
    const target = hot ? red : fg;
    const segs = 40;
    for (let j = 0; j <= segs; j++) {
      const t = j / segs;
      const env = Math.sin(t * Math.PI * modeN);
      const vib = Math.sin(phase * (6 + i * 0.4) + t * 2);
      const px = bx + env * vib * amp;
      const py = my + t * h;
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(red);
}

/** 42: Topographic Contours — binary elevation bands through 2D harmonic field */
export function drawContourTopo(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, complexity } = rc;
  const gx = Math.round(54 + complexity * 24);
  const gy = Math.max(28, Math.round(gx * (h / Math.max(1, w))));
  const cw = w / gx;
  const ch = h / gy;
  const fg = new Path2D();
  const red = new Path2D();
  const levels = 6;

  for (let r = 0; r < gy; r++) {
    const ny = r / gy;
    for (let c = 0; c < gx; c++) {
      const nx = c / gx;
      const v =
        (Math.sin(nx * 6 + phase * 0.8) * Math.cos(ny * 5 - phase * 0.5) +
          Math.sin((nx + ny) * 4 + frame.subEnergy * 3) * 0.6 +
          specAt(frame, Math.hypot(nx - 0.5, ny - 0.5) * 1.4) * 0.9) *
        0.5 +
        0.5;
      const band = Math.floor(v * levels);
      const frac = v * levels - band;
      if (frac < 0.14) {
        (band >= levels - 1 ? red : fg).rect(mx + c * cw, my + r * ch, cw + 0.5, ch + 0.5);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** 43: Harmonic Orbital Orrery — nested orbits linked by chord vectors */
export function drawOrbitalOrrery(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.44 * vectorScale;
  const bodies = Math.round(7 + complexity * 6);
  const coords: Array<[number, number, number]> = [];

  const orbits = new Path2D();
  const chords = new Path2D();
  const red = new Path2D();
  for (let i = 0; i < bodies; i++) {
    const r = maxR * (0.14 + (i / bodies) * 0.84);
    const sp = specAt(frame, i / bodies);
    const speed = 0.28 + (bodies - i) * 0.11;
    const ang = phase * speed + i * 1.1;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    coords.push([px, py, sp]);
    orbits.moveTo(cx + r, cy);
    orbits.arc(cx, cy, r, 0, Math.PI * 2);
    const rad = Math.max(3, (4 + sp * 9) * s);
    (sp > 0.55 || i === 0 ? red : orbits).rect(px - rad * 0.5, py - rad * 0.5, rad, rad);
  }
  for (let i = 0; i < coords.length; i++) {
    const [x0, y0, e0] = coords[i];
    const [x1, y1] = coords[(i + 2) % coords.length];
    const [x2, y2] = coords[(i + 3) % coords.length];
    chords.moveTo(x0, y0);
    chords.lineTo(x1, y1);
    if (e0 > 0.45) {
      red.moveTo(x0, y0);
      red.lineTo(x2, y2);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(orbits);
  ctx.stroke(chords);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
