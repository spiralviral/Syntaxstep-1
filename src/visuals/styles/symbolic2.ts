import { StyleRenderCtx, hash2, project3D, specAt } from './types';

/** Isotype Tally Wall — crisp geometric pictogram rows quantifying live FFT bands */
export function drawIsotypeChart(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, complexity } = rc;
  const rows = Math.round(10 + complexity * 6);
  const cols = 20;
  const cw = w / cols;
  const rh = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    const sp = specAt(frame, r / rows);
    const lit = Math.round(sp * cols);
    const cy = my + (r + 0.5) * rh;
    for (let c = 0; c < lit; c++) {
      const cx = mx + (c + 0.5) * cw;
      const sz = Math.min(cw, rh) * 0.34;
      const target = c >= cols - 5 ? red : fg;
      if (r % 3 === 0) {
        // Diamond glyph
        target.moveTo(cx, cy - sz);
        target.lineTo(cx + sz, cy);
        target.lineTo(cx, cy + sz);
        target.lineTo(cx - sz, cy);
        target.closePath();
      } else if (r % 3 === 1) {
        target.moveTo(cx + sz, cy);
        target.arc(cx, cy, sz, 0, Math.PI * 2);
      } else {
        target.rect(cx - sz, cy - sz * 0.7, sz * 2, sz * 1.4);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Mechanical Escapement — sawtooth gear wheel ticking to quantized step phase */
export function drawClockworkEscapement(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, currentStep, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.54;
  const R = Math.min(w, h) * 0.36 * vectorScale;
  const teeth = 24;
  const rot = (currentStep >= 0 ? currentStep * (Math.PI * 2 / teeth) : phase * 0.4);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < teeth; i++) {
    const a0 = rot + (i / teeth) * Math.PI * 2;
    const a1 = rot + ((i + 0.35) / teeth) * Math.PI * 2;
    const a2 = rot + ((i + 0.9) / teeth) * Math.PI * 2;
    const tip = R * (1.14 + specAt(frame, i / teeth) * 0.14);
    fg.moveTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
    fg.lineTo(cx + Math.cos(a1) * tip, cy + Math.sin(a1) * tip);
    fg.lineTo(cx + Math.cos(a2) * R, cy + Math.sin(a2) * R);
  }
  fg.closePath();
  // Anchor lever above wheel
  const swing = Math.sin(currentStep * 1.5 + phase) * 0.22;
  const ax = cx;
  const ay = cy - R * 1.24;
  red.moveTo(ax - Math.cos(swing) * R * 0.65, ay - Math.sin(swing) * R * 0.65);
  red.lineTo(ax, ay - 22 * s);
  red.lineTo(ax + Math.cos(swing) * R * 0.65, ay + Math.sin(swing) * R * 0.65);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(3, 6 * s);
  ctx.stroke(red);
}

/** Lunar Ephemeris — 28-phase binary moon almanac flipping terminator arcs */
export function drawLunarEphemeris(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cols = 7;
  const rows = 4;
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const fgStroke = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const p = ((idx / 28) + phase * 0.12) % 1;
      const sp = specAt(frame, idx / 28);
      const cx = mx + (c + 0.5) * cw;
      const cy = my + (r + 0.5) * ch;
      const rad = Math.min(cw, ch) * 0.34;
      fgStroke.moveTo(cx + rad, cy);
      fgStroke.arc(cx, cy, rad, 0, Math.PI * 2);
      const target = Math.abs(p - 0.5) < 0.09 || sp > 0.68 ? red : fg;
      const ang = p < 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5;
      target.moveTo(cx, cy);
      target.arc(cx, cy, rad * 0.96, ang, ang + Math.PI);
      target.closePath();
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fgStroke);
}

/** Origami Fold Blueprint — mountain/valley crease diagram pulsing to stereo FFT */
export function drawOrigamiCraneNet(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const sz = Math.min(w, h) * 0.82 * vectorScale;
  const hs = sz * 0.5;
  const mid = Math.sin(phase * 0.5) * 0.12 + frame.subEnergy * 0.16;
  const fg = new Path2D();
  const red = new Path2D();

  // Outer square & diagonals
  fg.rect(cx - hs, cy - hs, sz, sz);
  fg.moveTo(cx - hs, cy - hs); fg.lineTo(cx + hs, cy + hs);
  fg.moveTo(cx + hs, cy - hs); fg.lineTo(cx - hs, cy + hs);
  fg.moveTo(cx - hs, cy); fg.lineTo(cx + hs, cy);
  fg.moveTo(cx, cy - hs); fg.lineTo(cx, cy + hs);
  // Symmetric mountain folds pulsing inward
  const d = hs * (0.45 + mid);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      red.moveTo(cx + sx * hs, cy + sy * hs);
      red.lineTo(cx + sx * d, cy);
      red.moveTo(cx + sx * hs, cy + sy * hs);
      red.lineTo(cx, cy + sy * d);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.8 * s);
  ctx.stroke(red);
}

/** Ecliptic Aspect Chart — 12-house zodiac wheel drawing live aspect chords */
export function drawZodiacOrrery(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.44 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();
  const pts: Array<[number, number]> = [];

  fg.moveTo(cx + R, cy);
  fg.arc(cx, cy, R, 0, Math.PI * 2);
  fg.moveTo(cx + R * 0.82, cy);
  fg.arc(cx, cy, R * 0.82, 0, Math.PI * 2);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + phase * 0.1;
    fg.moveTo(cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82);
    fg.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    pts.push([cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82]);
  }
  for (let i = 0; i < 12; i++) {
    const sp = specAt(frame, i / 12);
    if (sp < 0.28) continue;
    const j = (i + (sp > 0.65 ? 6 : sp > 0.45 ? 4 : 3)) % 12;
    (sp > 0.62 ? red : fg).moveTo(pts[i][0], pts[i][1]);
    (sp > 0.62 ? red : fg).lineTo(pts[j][0], pts[j][1]);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.8 * s);
  ctx.stroke(red);
}

/** Reel-to-Reel Tape Deck — twin brutalist spinning spools with red splice mark */
export function drawTapeLoopSpools(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cy = my + h * 0.46;
  const r = Math.min(w * 0.22, h * 0.34);
  const lx = mx + w * 0.28;
  const rx = mx + w * 0.72;
  const rot = phase * (1.2 + frame.subEnergy * 1.4);
  const fg = new Path2D();
  const red = new Path2D();

  for (const cx of [lx, rx]) {
    fg.moveTo(cx + r, cy);
    fg.arc(cx, cy, r, 0, Math.PI * 2);
    fg.moveTo(cx + r * 0.3, cy);
    fg.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
    for (let k = 0; k < 3; k++) {
      const a = rot + (k * Math.PI * 2) / 3;
      const target = k === 0 ? red : fg;
      target.moveTo(cx + Math.cos(a) * r * 0.32, cy + Math.sin(a) * r * 0.32);
      target.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    }
  }
  // Tape path over tension guides
  const gy = my + h * 0.84;
  red.moveTo(lx - r, cy);
  red.lineTo(mx + w * 0.16, gy);
  red.lineTo(mx + w * 0.84, gy);
  red.lineTo(rx + r, cy);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 3.6 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2.5, 4 * s);
  ctx.stroke(red);
}

/** Jacquard Loom Punch Card — scrolling binary holes feeding vertical warp threads */
export function drawPunchJacquard(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cols = Math.round(28 + complexity * 18);
  const rows = 14;
  const cw = w / cols;
  const ch = (h * 0.62) / rows;
  const fg = new Path2D();
  const red = new Path2D();
  const scroll = Math.floor(phase * 3);

  // Vertical warp threads spanning entire frame
  for (let c = 0; c < cols; c++) {
    fg.moveTo(mx + (c + 0.5) * cw, my);
    fg.lineTo(mx + (c + 0.5) * cw, my + h);
  }
  // Punch card band in upper area
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, c / cols);
      const punched = hash2(c, r + scroll, seedOffset) + sp * 0.5 > 0.72;
      if (!punched) continue;
      (r === rows - 2 || sp > 0.68 ? red : fg).rect(
        mx + c * cw + 3 * s,
        my + r * ch + 3 * s,
        Math.max(2, cw - 6 * s),
        Math.max(2, ch - 6 * s)
      );
    }
  }
  // Moving horizontal red shuttle bar
  const shuttleX = mx + ((Math.sin(phase * 2.2) * 0.5 + 0.5) * (w - 80 * s));
  red.rect(shuttleX, my + h * 0.72, 80 * s, 14 * s);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Metronome Array — seven coupled brutalist pendulum arms phasing red bobs */
export function drawMetronomeArray(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const count = 7;
  const cw = w / count;
  const py = my + h * 0.88;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < count; i++) {
    const px = mx + (i + 0.5) * cw;
    const sp = specAt(frame, i / count);
    const len = h * (0.58 + (i % 2) * 0.14);
    const ang = Math.sin(phase * (1.2 + i * 0.15)) * (0.32 + sp * 0.25);
    const tx = px + Math.sin(ang) * len;
    const ty = py - Math.cos(ang) * len;
    fg.moveTo(px, py);
    fg.lineTo(tx, ty);
    const bobSz = (12 + sp * 14) * s;
    const bPos = 0.72;
    red.rect(px + Math.sin(ang) * len * bPos - bobSz * 0.5, py - Math.cos(ang) * len * bPos - bobSz * 0.5, bobSz, bobSz);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 3.4 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Graticule Globe — spinning wireframe planet with red great-circle arcs */
export function drawTopographicGlobe(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.42 * vectorScale * (1 + frame.subPulse * 0.08);
  const ry = phase * 0.35;
  const rx = 0.38;
  const fg = new Path2D();
  const red = new Path2D();

  fg.moveTo(cx + R, cy);
  fg.arc(cx, cy, R, 0, Math.PI * 2);

  for (let lat = -60; lat <= 60; lat += 20) {
    const phi = (lat * Math.PI) / 180;
    const target = lat === 0 ? red : fg;
    for (let j = 0; j <= 48; j++) {
      const th = (j / 48) * Math.PI * 2;
      const [px, py, z] = project3D(Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th), rx, ry, cx, cy, R, 4.5);
      if (z < 0.05) {
        if (j === 0) target.moveTo(px, py);
        else target.lineTo(px, py);
      } else target.moveTo(px, py);
    }
  }
  for (let lon = 0; lon < 180; lon += 20) {
    const th = (lon * Math.PI) / 180;
    const target = lon === 0 ? red : fg;
    for (let j = 0; j <= 48; j++) {
      const phi = (j / 48) * Math.PI * 2;
      const [px, py, z] = project3D(Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th), rx, ry, cx, cy, R, 4.5);
      if (z < 0.05) {
        if (j === 0) target.moveTo(px, py);
        else target.lineTo(px, py);
      } else target.moveTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.8 * s);
  ctx.stroke(red);
}

/** Constructivist — El Lissitzky-inspired stark diagonal wedge piercing a white ring */
export function drawConstructivist(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.34 * vectorScale * (1 + frame.subPulse * 0.12);
  const punch = frame.subPulse * 48 * s + frame.clickPulse * 24 * s;
  const tilt = -0.35 + Math.sin(phase * 0.4) * 0.12;

  // Giant white ring
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(12, 34 * s);
  ctx.beginPath();
  ctx.arc(cx + w * 0.08, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Sharp red wedge driving diagonally into the ring
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  const tx = cx + w * 0.06 + Math.cos(tilt) * punch;
  const ty = cy + Math.sin(tilt) * punch;
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - w * 0.48, ty - h * 0.38);
  ctx.lineTo(tx - w * 0.54, ty + h * 0.16);
  ctx.closePath();
  ctx.fill();

  // Stark orthogonal structural beams
  ctx.fillStyle = pal.fg;
  ctx.fillRect(mx + w * 0.06, my + h * 0.72, w * (0.28 + frame.midEnergy * 0.55), 14 * s);
  ctx.fillRect(mx + w * 0.78, my + h * 0.12, 14 * s, h * (0.22 + frame.highEnergy * 0.55));
  ctx.fillStyle = pal.accent;
  ctx.fillRect(mx + w * 0.14, my + h * 0.14, 24 * s, 24 * s);
}
