import { StyleRenderCtx, specAt, waveAt } from './types';

/** 267 — Form Constant I: Klüver hexagonal honeycomb phosphene tunnel */
export function drawKluverFormLattice(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const rings = Math.round(9 + complexity * 8);
  const maxR = Math.hypot(w, h) * 0.48 * vectorScale;

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  for (let r = rings; r >= 1; r--) {
    const z = ((r / rings) + (phase * 0.16)) % 1;
    const rad = Math.pow(z, 2.05) * maxR;
    const sp = specAt(frame, z * 0.85);
    const cells = 12;
    const hot = sp > 0.52 || (z > 0.72 && frame.subPulse > 0.42);
    const hexR = (rad * Math.PI * 2) / cells * 0.52;
    const rot = phase * 0.1 * (r % 2 === 0 ? 1 : -1) + z * 0.5;

    ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.2, (1.4 + z * 2.8) * s);
    for (let c = 0; c < cells; c++) {
      const a = (c / cells) * Math.PI * 2 + rot;
      const hx = cx + Math.cos(a) * rad;
      const hy = cy + Math.sin(a) * rad;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ka = a + (k / 6) * Math.PI * 2;
        const px = hx + Math.cos(ka) * hexR;
        const py = hy + Math.sin(ka) * hexR;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      if (hot && c % 2 === 0) {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(2, hexR * 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** 268 — Form Constant II: logarithmic radial cobweb tunnel twisting with stereo phase */
export function drawKluverCobwebSpiral(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.hypot(w, h) * 0.46 * vectorScale;
  const spokes = Math.round(20 + complexity * 14) + (frame.subPulse > 0.5 ? 6 : 0);
  const arcs = Math.round(14 + complexity * 10);

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  // Twisting logarithmic radial spokes
  for (let i = 0; i < spokes; i++) {
    const baseA = (i / spokes) * Math.PI * 2 + phase * 0.14;
    const sp = specAt(frame, i / spokes);
    ctx.strokeStyle = i % 4 === 0 && sp > 0.45 ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.1, (1.5 + sp * 2.2) * s);
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const u = k / 24;
      const rr = Math.pow(u, 1.8) * maxR;
      const a = baseA + u * (1.2 + frame.phaseCorrelation * 0.6) * Math.sin(phase * 0.4);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Concentric scalloped cobweb arches expanding toward viewer
  for (let r = 0; r < arcs; r++) {
    const z = ((r / arcs) + phase * 0.22) % 1;
    const rr = Math.pow(z, 1.9) * maxR;
    ctx.strokeStyle = z > 0.78 && frame.subPulse > 0.35 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1.2, (1.2 + z * 2.8) * s);
    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + phase * 0.14 + z * (1.2 + frame.phaseCorrelation * 0.6) * Math.sin(phase * 0.4);
      const dip = 0.88;
      const midA = a - Math.PI / spokes;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(cx + Math.cos(midA) * rr * dip, cy + Math.sin(midA) * rr * dip, x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** 269 — Sri Yantra Engine: 9 interlocking sacred triangles pulsing from central bindu */
export function drawYantraSriEngine(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, energyFlux } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.37 * vectorScale;
  const pulse = 1 + frame.subPulse * 0.16 + energyFlux * 0.08;

  ctx.save();
  ctx.translate(cx, cy);

  // Bhupura outer temple square gates
  const bR = R * 1.02;
  ctx.strokeStyle = pal.fgHigh;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.strokeRect(-bR, -bR, bR * 2, bR * 2);
  ctx.fillStyle = pal.accent;
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    ctx.fillRect(dx * bR - 14 * s, dy * bR - 14 * s, 28 * s, 28 * s);
  }

  // Outer 16-petal & inner 8-petal lotus rings
  for (const [petals, pr, dir] of [[16, 0.88, 1], [8, 0.72, -1]] as const) {
    ctx.strokeStyle = petals === 8 && frame.clickPulse > 0.4 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1.2, 1.8 * s);
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + phase * 0.1 * dir;
      const tipX = Math.cos(a) * R * pr * pulse;
      const tipY = Math.sin(a) * R * pr * pulse;
      const s1 = a - Math.PI / petals * 0.75;
      const s2 = a + Math.PI / petals * 0.75;
      ctx.beginPath();
      ctx.moveTo(Math.cos(s1) * R * (pr - 0.14), Math.sin(s1) * R * (pr - 0.14));
      ctx.quadraticCurveTo(tipX, tipY, Math.cos(s2) * R * (pr - 0.14), Math.sin(s2) * R * (pr - 0.14));
      ctx.stroke();
    }
  }

  // 9 interlocking upward (Shiva) & downward (Shakti) triangles
  const triDefs: Array<[number, number, number]> = [
    [1, 0.62, -0.14], [1, 0.56, 0.0], [1, 0.48, 0.12], [1, 0.36, 0.04],
    [-1, 0.64, 0.14], [-1, 0.54, 0.02], [-1, 0.46, -0.1], [-1, 0.34, -0.04], [-1, 0.24, 0.02],
  ];
  for (let i = 0; i < triDefs.length; i++) {
    const [dir, sz, yOff] = triDefs[i];
    const sp = specAt(frame, i / triDefs.length);
    const rr = R * sz * (0.96 + sp * 0.08 + frame.subPulse * 0.05);
    const hot = i === triDefs.length - 1 || sp > 0.56;
    ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.5, (2.2 + sp * 2) * s);
    ctx.beginPath();
    ctx.moveTo(0, (yOff - dir * 0.92) * rr);
    ctx.lineTo(rr * 0.94, (yOff + dir * 0.62) * rr);
    ctx.lineTo(-rr * 0.94, (yOff + dir * 0.62) * rr);
    ctx.closePath();
    ctx.stroke();
  }

  // Central bindu point
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(0, 0, (6 + frame.subPulse * 8) * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 270 — Entoptic Chevrons: counter-sliding zigzag phosphene wave bands */
export function drawEntopticSerpentBraid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale, energyFlux } = rc;
  const bands = Math.max(6, Math.round((10 + complexity * 8) / Math.max(0.55, vectorScale)));
  const teeth = Math.max(10, Math.round((16 + complexity * 12) / Math.max(0.55, vectorScale)));
  const bh = h / bands;

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  for (let b = 0; b < bands; b++) {
    const y0 = my + (b + 0.5) * bh;
    const sp = specAt(frame, b / bands);
    const shift = (((phase * (1.4 + energyFlux * 0.9) + frame.subPulse * 0.45) * (b % 2 === 0 ? 1 : -1)) % 2) * (w / teeth);
    const hot = sp > 0.46 || (b % 4 === 0 && frame.subPulse > 0.35) || (b % 3 === 0 && frame.clickPulse > 0.48);

    ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.8, (2.4 + sp * 3.8 + frame.subPulse * 1.4) * s);
    ctx.beginPath();
    for (let i = -2; i <= teeth + 2; i++) {
      const x = mx + (i / teeth) * w + shift;
      const amp = bh * (0.28 + sp * 0.3 + frame.subPulse * 0.1) * (0.9 + Math.abs(frame.phaseCorrelation) * 0.15);
      const y = y0 + (i % 2 === 0 ? -amp : amp);
      if (i === -2) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** 271 — Resonance Rim: concentric notched drumhead nodal standing waves */
export function drawShamanDrumResonance(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.38 * vectorScale * (0.94 + frame.subPulse * 0.12);
  const rings = Math.round(10 + complexity * 10);

  for (let r = 1; r <= rings; r++) {
    const u = r / rings;
    const rad = maxR * u;
    const mode = 4 + (r % 5) * 2;
    const sp = specAt(frame, u * 0.85);
    ctx.strokeStyle = r === Math.round(rings * 0.5) || sp > 0.55 ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.2, (1.8 + sp * 2.4) * s);
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const wave = Math.sin(a * mode + phase * (r % 2 === 0 ? 2.4 : -2.4)) * (6 + sp * 26) * s * u;
      const rr = rad + wave;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Flashing red striker rim arcs
  if (frame.subPulse > 0.3) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(4, 8 * s);
    for (let k = 0; k < 4; k++) {
      const a0 = k * Math.PI * 0.5 + phase * 0.6;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 1.02, a0, a0 + 0.45);
      ctx.stroke();
    }
  }
}

/** 272 — 8-Way Kaleido: mirror chamber folding live stereo scope waves into cathedrals */
export function drawKaleidoPrismChamber(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, currentStep } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.38 * vectorScale * (0.9 + frame.subPulse * 0.22);
  const folds = 6 + (frame.subPulse > 0.45 ? 4 : frame.tonePulse > 0.45 ? 2 : 0) + (Math.max(0, currentStep) % 8 >= 4 ? 2 : 0);

  ctx.save();
  ctx.translate(cx, cy);
  for (let fold = 0; fold < folds; fold++) {
    ctx.save();
    ctx.rotate((fold / folds) * Math.PI * 2 + phase * 0.18 + frame.phaseCorrelation * 0.3);
    if (fold % 2 === 1) ctx.scale(1, -1);

    ctx.strokeStyle = fold % 2 === 0 ? pal.fgHigh : pal.accent;
    ctx.lineWidth = Math.max(1.2, (1.8 + frame.clickPulse * 2.2) * s);
    ctx.beginPath();
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      const lx = waveAt(frame.leftTime, u);
      const rx = waveAt(frame.rightTime, u);
      const px = u * R;
      const py = (lx + rx * 0.6) * R * 0.28 + Math.sin(u * 10 - phase * 2.5) * R * 0.14;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** 273 — Kolam Pulli: unbroken South Indian sikku kolam looping around dot matrix */
export function drawKolamPulliDance(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const N = Math.round(7 + complexity * 2) | 1;
  const size = Math.min(w, h) * 0.68 * vectorScale;
  const ox = mx + (w - size) * 0.5;
  const oy = my + (h - size) * 0.5;
  const step = size / N;
  const mid = (N - 1) * 0.5;

  // Diamond Pulli dot matrix
  ctx.fillStyle = pal.fgHigh;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (Math.abs(r - mid) + Math.abs(c - mid) > mid + 0.1) continue;
      const x = ox + (c + 0.5) * step;
      const y = oy + (r + 0.5) * step;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2.5, 4 * s), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Continuous interlaced looping knot arcs around every pulli dot
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (Math.abs(r - mid) + Math.abs(c - mid) > mid + 0.1) continue;
      const x = ox + (c + 0.5) * step;
      const y = oy + (r + 0.5) * step;
      const d = Math.abs(r - mid) + Math.abs(c - mid);
      const sp = specAt(frame, d / Math.max(1, N));
      const hot = Math.abs(d - ((phase * 2.2) % (mid + 1))) < 0.7 || sp > 0.56;
      ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
      ctx.lineWidth = Math.max(1.8, (2.6 + sp * 2.4) * s);
      const rr = step * (0.36 + frame.subPulse * 0.08);
      ctx.beginPath();
      ctx.ellipse(x, y, rr * 1.16, rr * 0.84, Math.PI * 0.25 + ((r + c) % 2) * Math.PI * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

/** 274 — Double Ikat Flame: feathered stepped diamond flame plumes shifted by FFT */
export function drawIkatFlameIkat(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cols = Math.round(32 + complexity * 24);
  const cw = w / cols;
  const plumes = Math.max(2, Math.round(3 + (1 - Math.min(1, vectorScale)) * 2 + (frame.subPulse > 0.55 ? 1 : 0)));

  for (let c = 0; c < cols; c++) {
    const u = c / cols;
    const sp = specAt(frame, Math.abs(u - 0.5) * 1.8);
    const warpShift = Math.round(Math.sin(u * (24 + frame.spectralCentroid * 16) + phase * 2.2 + frame.phaseCorrelation) * (10 + sp * 34 + frame.subPulse * 14)) * s;
    const x = mx + c * cw;

    for (let p = 0; p < plumes; p++) {
      const pc = (p + 0.5) / plumes;
      const dist = Math.abs(u - pc) * plumes * 2;
      if (dist > 1) continue;
      const barH = (1 - dist) * h * Math.min(0.92, (0.36 + sp * 0.34 + frame.subPulse * 0.14) * vectorScale);
      const y = my + h * 0.5 - barH * 0.5 + warpShift;
      ctx.fillStyle = dist < 0.24 + frame.bytePulse * 0.12 || sp > 0.5 ? pal.accent : c % 2 === 0 ? pal.fgHigh : pal.fg;
      ctx.fillRect(x, y, Math.max(1, cw - 1 * s), barH);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(x, my + h * 0.5 - barH * (0.14 + frame.clickPulse * 0.1) + warpShift, Math.max(1, cw - 1 * s), barH * (0.28 + frame.clickPulse * 0.2));
    }
  }
}

/** 275 — Kanaga Matrix: West African double-barred stepped ancestral crosses */
export function drawDogonKanagaMatrix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, currentStep, vectorScale, energyFlux } = rc;
  const z = Math.max(0.55, vectorScale);
  const cols = Math.max(3, Math.round((6 + complexity * 4) / z));
  const rows = Math.max(2, Math.round((4 + complexity * 2) / z));
  const cw = w / cols;
  const ch = h / rows;
  const beatFlip = Math.floor(Math.max(0, currentStep) / 2) + (frame.subPulse > 0.55 ? 1 : 0);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = mx + c * cw;
      const y = my + r * ch;
      const sp = specAt(frame, (r * cols + c) / (cols * rows));
      const inv = (r + c + beatFlip) % 2 === 1;
      const bg = inv ? pal.fgHigh : pal.bg;
      const fg = sp > 0.46 || (frame.clickPulse > 0.52 && (r + c) % 3 === 0) ? pal.accent : inv ? pal.bg : pal.fgHigh;
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, cw, ch);

      const cx = x + cw * 0.5;
      const cy = y + ch * 0.5;
      const crossScale = 0.72 + sp * 0.18 + frame.subPulse * 0.08;
      const th = Math.max(2.2, Math.min(cw, ch) * (0.075 + frame.subPulse * 0.035));
      const hw = cw * 0.3 * crossScale;
      const hh = ch * 0.22 * crossScale;
      ctx.fillStyle = fg;
      // Spine + upper & lower Kanaga barred wings
      ctx.fillRect(cx - th * 0.5, cy - ch * 0.34 * crossScale, th, ch * 0.68 * crossScale);
      ctx.fillRect(cx - hw, cy - hh, hw * 2, th);
      ctx.fillRect(cx - hw, cy + hh - th, hw * 2, th);
      // Upward / downward ancestral horns flexing with audio
      const hLen = ch * (0.1 + sp * 0.08 + Math.sin(phase * 1.8 + c + energyFlux) * 0.05) * crossScale;
      ctx.fillRect(cx - hw, cy - hh - hLen, th, hLen + th);
      ctx.fillRect(cx + hw - th, cy - hh - hLen, th, hLen + th);
      ctx.fillRect(cx - hw, cy + hh - th, th, hLen + th);
      ctx.fillRect(cx + hw - th, cy + hh - th, th, hLen + th);
      if (sp > 0.55) {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(cx - th * 0.9, cy - th * 0.9, th * 1.8, th * 1.8);
      }
    }
  }
}

/** 276 — Vesica Diffraction: seed-of-life arc matrix etched with red interference rings */
export function drawSacredFlowerDiffract(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.125 * vectorScale * (0.9 + frame.subPulse * 0.2);
  const rings = Math.round(3 + complexity * 2);

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  const pts: Array<[number, number]> = [[cx, cy]];
  for (let ring = 1; ring <= rings; ring++) {
    const n = ring * 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + phase * 0.08 * (ring % 2 === 0 ? 1 : -1);
      pts.push([cx + Math.cos(a) * R * ring, cy + Math.sin(a) * R * ring]);
    }
  }

  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i];
    const sp = specAt(frame, (i / pts.length) * 0.85);
    ctx.strokeStyle = sp > 0.52 || (i === 0 && frame.subPulse > 0.35) ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.2, (1.5 + sp * 2.2) * s);
    ctx.beginPath();
    ctx.arc(px, py, R * (1 + sp * 0.08), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
