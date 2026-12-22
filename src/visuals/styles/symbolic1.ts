import { StyleRenderCtx, hash2, project3D, specAt } from './types';

/** Astrolabe Dial — stereographic celestial dial with rotating rete & red ecliptic */
export function drawAstrolabeDial(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.44 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();

  // Outer degree limb ticks
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = R * (major ? 0.88 : 0.94);
    (major ? red : fg).moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    (major ? red : fg).lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
  }
  // Concentric stereographic altitude rings
  for (let i = 1; i <= 5; i++) {
    const rr = R * (i / 6) * 0.88;
    const oy = (i - 3) * R * 0.04;
    fg.moveTo(cx + rr, cy + oy);
    fg.arc(cx, cy + oy, rr, 0, Math.PI * 2);
  }
  // Rotating eccentric ecliptic circle
  const eAng = phase * 0.35 + frame.subEnergy * 0.3;
  const ecX = cx + Math.cos(eAng) * R * 0.16;
  const ecY = cy + Math.sin(eAng) * R * 0.16;
  red.moveTo(ecX + R * 0.56, ecY);
  red.arc(ecX, ecY, R * 0.56, 0, Math.PI * 2);
  // Rule alidade pointer
  const ruleA = -phase * 0.52 + frame.clickPulse * 0.25;
  red.moveTo(cx - Math.cos(ruleA) * R * 0.92, cy - Math.sin(ruleA) * R * 0.92);
  red.lineTo(cx + Math.cos(ruleA) * R * 0.92, cy + Math.sin(ruleA) * R * 0.92);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.8 * s);
  ctx.stroke(red);
}

/** Armillary Sphere — tumbling interlocking celestial rings around red core */
export function drawArmillarySphere(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.38 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();
  const rings = 7;
  const segs = 64;

  for (let r = 0; r < rings; r++) {
    const rad = 0.45 + (r / rings) * 0.62;
    const rx = phase * (0.2 + r * 0.08) + r * 0.4;
    const ry = phase * (0.31 - r * 0.05) + r * 0.7;
    const target = r % 3 === 0 ? red : fg;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const [px, py] = project3D(Math.cos(a) * rad, Math.sin(a) * rad, 0, rx, ry, cx, cy, scale, 4.4);
      if (j === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.8 * s);
  ctx.stroke(red);
  const core = (10 + frame.subPulse * 24) * s;
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(cx, cy, core, 0, Math.PI * 2);
  ctx.fill();
}

/** Tarot Sigil Frame — brutalist architectural frame & live sacred sigil core */
export function drawTarotDiagram(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const fw = Math.min(w * 0.76, h * 0.66) * vectorScale;
  const fh = fw * 1.36;
  const drawW = Math.min(w * 0.86, fh / 1.36);
  const drawH = Math.min(h * 0.88, drawW * 1.36);
  const fg = new Path2D();
  const red = new Path2D();

  fg.rect(cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);
  fg.rect(cx - drawW * 0.44, cy - drawH * 0.44, drawW * 0.88, drawH * 0.88);
  const r = drawW * 0.34;
  fg.moveTo(cx + r, cy);
  fg.arc(cx, cy, r, 0, Math.PI * 2);
  // Rotating hexagram star
  for (let tri = 0; tri < 2; tri++) {
    const base = phase * (tri === 0 ? 0.3 : -0.3) + (tri * Math.PI) / 3;
    const target = tri === 0 ? red : fg;
    for (let k = 0; k < 3; k++) {
      const a = base + (k * Math.PI * 2) / 3;
      const px = cx + Math.cos(a) * r * (0.94 + frame.subPulse * 0.1);
      const py = cy + Math.sin(a) * r * (0.94 + frame.subPulse * 0.1);
      if (k === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
    target.closePath();
  }
  // Vertical axis spear
  red.moveTo(cx, cy - drawH * 0.44);
  red.lineTo(cx, cy + drawH * 0.44);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.5, 2.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke(red);
}

/** Runic Glyph Matrix — procedurally synthesized angular sigils mutating to beat */
export function drawRunicGlyphs(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, currentStep, phase, seedOffset, pal, s, complexity } = rc;
  const cols = Math.round(8 + complexity * 6);
  const rows = Math.round(4 + complexity * 4);
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  const tick = Math.floor(phase * 1.4) + currentStep;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, (r * cols + c) / (cols * rows));
      const x = mx + (c + 0.5) * cw;
      const y = my + (r + 0.5) * ch;
      const rx = cw * 0.28;
      const ry = ch * 0.34;
      const target = sp > 0.6 || (c + r === currentStep % (cols + rows)) ? red : fg;
      const segs = 3 + Math.floor(hash2(c, r + tick, seedOffset) * 4);
      const pts: Array<[number, number]> = [
        [x - rx, y - ry], [x, y - ry], [x + rx, y - ry],
        [x - rx, y], [x, y], [x + rx, y],
        [x - rx, y + ry], [x, y + ry], [x + rx, y + ry],
      ];
      // Vertical spine
      target.moveTo(x, y - ry);
      target.lineTo(x, y + ry);
      for (let k = 0; k < segs; k++) {
        const a = pts[Math.floor(hash2(k + r * 3, c + tick, seedOffset) * pts.length)];
        const b = pts[Math.floor(hash2(c + k * 5, r + tick, seedOffset + 7) * pts.length)];
        target.moveTo(a[0], a[1]);
        target.lineTo(b[0], b[1]);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.8, 2.8 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3.2 * s);
  ctx.stroke(red);
}

/** Graphic Score — avant-garde experimental music staves, wedges & red glissandi */
export function drawGraphicScore(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s } = rc;
  const staves = 5;
  const sh = h / staves;
  const fg = new Path2D();
  const fgFill = new Path2D();
  const red = new Path2D();
  const scroll = (phase * 90) % w;

  for (let st = 0; st < staves; st++) {
    const sy = my + (st + 0.5) * sh;
    for (let l = -2; l <= 2; l++) {
      fg.moveTo(mx, sy + l * 8 * s);
      fg.lineTo(mx + w, sy + l * 8 * s);
    }
    const notes = 12;
    for (let n = 0; n < notes; n++) {
      const sp = specAt(frame, (st * notes + n) / (staves * notes));
      const nx = mx + ((n / notes) * w - scroll + w) % w;
      const ny = sy + (hash2(st, n, seedOffset) - 0.5) * sh * 0.6;
      const kind = n % 3;
      if (kind === 0) {
        fgFill.rect(nx, ny - 6 * s, (14 + sp * 48) * s, 12 * s);
      } else if (kind === 1) {
        red.moveTo(nx, ny);
        red.lineTo(nx + 42 * s, ny + (sp - 0.5) * 44 * s);
      } else {
        const rr = (5 + sp * 18) * s;
        fgFill.moveTo(nx + rr, ny);
        fgFill.arc(nx, ny, rr, 0, Math.PI * 2);
      }
    }
  }
  // Live vertical playhead
  red.moveTo(mx + w * 0.25, my);
  red.lineTo(mx + w * 0.25, my + h);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.fg;
  ctx.fill(fgFill);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke(red);
}

/** Swiss Typographic Grid — bold asymmetric poster blocks, bars & giant numeral */
export function drawSwissPoster(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, currentStep, pal, s } = rc;
  const cols = 6;
  const cw = w / cols;
  const fg = new Path2D();
  const red = new Path2D();

  for (let c = 0; c < cols; c++) {
    const sp = specAt(frame, c / cols);
    const bh = (0.15 + sp * 0.72) * h;
    const x = mx + c * cw + 6 * s;
    const bw = cw - 12 * s;
    if (c === currentStep % cols || c === 4) {
      red.rect(x, my + h - bh, bw, bh);
    } else {
      fg.rect(x, my + h - bh, bw, bh);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);

  // Oversized brutalist step numeral anchored top-left
  ctx.fillStyle = pal.bg;
  ctx.font = `900 ${Math.round(Math.min(w, h) * 0.34)}px "Archivo", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.fg;
  ctx.fillText(String(currentStep < 0 ? 0 : currentStep).padStart(2, '0'), mx + 12 * s, my - 10 * s);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(mx, my + h * 0.4, w * (0.25 + frame.subEnergy * 0.75), 14 * s);
}

/** Bauhaus Clock — modernist geometric discs, half-arcs & bold wedge hands */
export function drawBauhausClock(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.42 * vectorScale;

  // Outer white disc arc
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(4, 16 * s);
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Half red semicircle shifting with sub energy
  const baseA = phase * 0.25;
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(cx, cy, R * (0.35 + frame.subEnergy * 0.32), baseA, baseA + Math.PI);
  ctx.closePath();
  ctx.fill();

  // 12 bold hour blocks
  const fg = new Path2D();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    fg.rect(cx + Math.cos(a) * R * 0.82 - 8 * s, cy + Math.sin(a) * R * 0.82 - 8 * s, 16 * s, 16 * s);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);

  // Two geometric hands
  const hA = phase * 0.2 - Math.PI * 0.5;
  const mA = phase * 1.4 - Math.PI * 0.5;
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(6, 18 * s);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hA) * R * 0.52, cy + Math.sin(hA) * R * 0.52);
  ctx.stroke();

  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(4, 9 * s);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(mA) * R * 0.78, cy + Math.sin(mA) * R * 0.78);
  ctx.stroke();
}

/** Cyber Mandala — 16-fold radial PCB trace mandala with red capacitor vias */
export function drawCyberMandala(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const spokes = Math.round(16 + complexity * 8);
  const fg = new Path2D();
  const red = new Path2D();
  const dots = new Path2D();

  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + phase * 0.14;
    const sp = specAt(frame, i / spokes);
    const r1 = maxR * 0.22;
    const r2 = maxR * (0.45 + sp * 0.28);
    const r3 = maxR * (0.72 + sp * 0.26);
    const target = sp > 0.6 || i % 4 === 0 ? red : fg;
    const x1 = cx + Math.cos(a) * r1;
    const y1 = cy + Math.sin(a) * r1;
    const x2 = cx + Math.cos(a) * r2;
    const y2 = cy + Math.sin(a) * r2;
    const aJog = a + (i % 2 === 0 ? 0.1 : -0.1);
    const x3 = cx + Math.cos(aJog) * r3;
    const y3 = cy + Math.sin(aJog) * r3;
    target.moveTo(x1, y1);
    target.lineTo(x2, y2);
    target.lineTo(x3, y3);
    dots.rect(x3 - 4 * s, y3 - 4 * s, 8 * s, 8 * s);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.4, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(dots);
}

/** Endless Knot — orthogonal interlocking geometric ribbon weave */
export function drawKnotCeltic(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const sz = Math.min(w, h) * 0.72 * vectorScale;
  const loops = 5;
  const step = sz / loops;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < loops; i++) {
    const off = (i - (loops - 1) * 0.5) * step;
    const sp = specAt(frame, i / loops);
    const bw = step * (0.28 + sp * 0.24);
    const target = i % 2 === 1 ? red : fg;
    target.rect(cx - sz * 0.5, cy + off - bw * 0.5, sz, bw);
    if (i % 2 === 0) {
      fg.rect(cx + off - bw * 0.5, cy - sz * 0.5, bw, sz);
    }
  }
  // Pulsing red corner anchor squares
  const cSz = (16 + frame.subPulse * 20) * s;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      red.rect(cx + sx * sz * 0.5 - cSz * 0.5, cy + sy * sz * 0.5 - cSz * 0.5, cSz, cSz);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3.2 * s);
  ctx.stroke(red);
  void phase;
}

/** Alchemical Wheel — concentric planetary polygons with red conjunction rays */
export function drawAlchemicalWheel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.44 * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();
  const sidesList = [3, 4, 5, 6, 8];

  for (let i = 0; i < sidesList.length; i++) {
    const n = sidesList[i];
    const rr = R * ((i + 1) / sidesList.length);
    const rot = phase * (i % 2 === 0 ? 0.25 : -0.3) + i * 0.5;
    const sp = specAt(frame, i / sidesList.length);
    const target = sp > 0.58 || i === 0 ? red : fg;
    for (let k = 0; k < n; k++) {
      const a = rot + (k * Math.PI * 2) / n;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (k === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
    target.closePath();
    fg.moveTo(cx + rr, cy);
    fg.arc(cx, cy, rr, 0, Math.PI * 2);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.6 * s);
  ctx.stroke(red);
}
