import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

/** Aztec Code — concentric bullseye target with audio-coded spiral rings */
export function drawAztecBullseye(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const rings = Math.round(13 + complexity * 7);
  const cell = (Math.min(w, h) * 0.88) / (rings * 2 + 1);
  const fg = new Path2D();
  const red = new Path2D();
  const tick = Math.floor(phase * 3);

  for (let r = 0; r <= rings; r++) {
    const isBull = r < 5;
    const sp = specAt(frame, r / rings);
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (Math.max(Math.abs(x), Math.abs(y)) !== r) continue;
        const on = isBull
          ? r % 2 === 0
          : hash2(x + tick, y - r, seedOffset) < 0.35 + sp * 0.5;
        if (!on) continue;
        const px = cx + (x - 0.5) * cell;
        const py = cy + (y - 0.5) * cell;
        const target = (isBull && r === 0) || (isBull && r === 2 && frame.subPulse > 0.45) || sp > 0.68 ? red : fg;
        target.rect(px, py, Math.max(1, cell - 0.6), Math.max(1, cell - 0.6));
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** PDF417 Stacked Barcode — horizontal start/stop guard bars + data codewords */
export function drawPdf417Stack(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const rows = Math.round(14 + complexity * 14);
  const rh = h / rows;
  const cols = 48;
  const cw = (w * 0.88) / cols;
  const ox = mx + w * 0.06;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    const y = my + r * rh + 1;
    const bh = Math.max(2, rh - 2);
    const sp = specAt(frame, r / rows);
    // Guard patterns
    fg.rect(ox, y, cw * 1.4, bh);
    fg.rect(ox + cw * 2, y, cw * 0.6, bh);
    red.rect(ox + w * 0.88 - cw * 1.4, y, cw * 1.4, bh);
    for (let c = 4; c < cols - 4; c++) {
      const hVal = hash2(c + Math.floor(phase * 4), r, seedOffset);
      if (hVal < 0.36 + sp * 0.48) {
        const bw = cw * (0.4 + hVal * 0.65);
        (sp > 0.65 || (c % 12 === 0 && frame.subPulse > 0.5) ? red : fg).rect(ox + c * cw, y, bw, bh);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** DataMatrix L-Border — solid finder edges + dashed timing rails */
export function drawDataMatrixGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, complexity } = rc;
  const n = Math.round(20 + complexity * 14);
  const sz = Math.min(w, h) * 0.88;
  const cell = sz / n;
  const ox = mx + (w - sz) * 0.5;
  const oy = my + (h - sz) * 0.5;
  const fg = new Path2D();
  const red = new Path2D();
  const tick = Math.floor(phase * 5);

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (c === 0 || r === n - 1) {
        red.rect(ox + c * cell, oy + r * cell, cell - 0.8, cell - 0.8);
      } else if (r === 0 || c === n - 1) {
        if ((r + c) % 2 === 0) fg.rect(ox + c * cell, oy + r * cell, cell - 0.8, cell - 0.8);
      } else {
        const sp = specAt(frame, c / n);
        const on = hash2(c, r + tick, seedOffset) < 0.25 + sp * 0.62;
        if (on) (sp > 0.66 ? red : fg).rect(ox + c * cell, oy + r * cell, cell - 1, cell - 1);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Radial Circular Barcode — vinyl/CD optical pit track ring */
export function drawRadialBarcode(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45;
  const segs = Math.round(96 + complexity * 64);
  const tracks = 6;
  const fg = new Path2D();
  const red = new Path2D();

  for (let t = 0; t < tracks; t++) {
    const r0 = maxR * (0.24 + t * 0.12);
    const r1 = r0 + maxR * 0.085;
    const rot = phase * (t % 2 === 0 ? 0.35 : -0.28);
    for (let i = 0; i < segs; i++) {
      const sp = specAt(frame, ((i + t * 11) % segs) / segs);
      if (hash2(i, t, seedOffset) > sp * 0.85 + 0.18) continue;
      const a = (i / segs) * Math.PI * 2 + rot;
      const target = sp > 0.66 || (t === 0 && frame.subPulse > 0.55) ? red : fg;
      target.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      target.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.6, 2.8 * s);
  ctx.stroke(red);
}

/** DNA Gel Electrophoresis — UV-style migrating molecular band lanes */
export function drawDnaGelLanes(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const lanes = Math.round(8 + complexity * 8);
  const lw = w / lanes;
  const fg = new Path2D();
  const red = new Path2D();

  for (let l = 0; l < lanes; l++) {
    const x = mx + l * lw + lw * 0.14;
    const bw = lw * 0.72;
    // Loading well
    red.rect(x, my + 8 * s, bw, Math.max(4, 8 * s));
    const bands = 10 + Math.floor(hash2(l, 1, seedOffset) * 8);
    for (let b = 0; b < bands; b++) {
      const pos = (hash2(l, b + 5, seedOffset) + phase * (0.04 + (l % 3) * 0.02)) % 1;
      const sp = specAt(frame, pos);
      const y = my + 24 * s + pos * (h - 36 * s);
      const bh = Math.max(2, (2 + sp * 10) * s);
      (sp > 0.62 || (l === 0 && b % 3 === 0) ? red : fg).rect(x, y, bw, bh);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** LiDAR Point-Cloud Sweep — rotating laser slice measuring stereo contour depth */
export function drawLidarSlice(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.44;
  const rays = Math.round(120 + complexity * 100);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < rays; i++) {
    const t = i / rays;
    const a = t * Math.PI * 2 + phase * 0.25;
    const sp = specAt(frame, Math.abs(Math.sin(t * Math.PI * 4)));
    const wv = Math.abs(waveAt(frame.leftTime, t));
    const dist = maxR * (0.28 + 0.56 * Math.min(1, sp * 0.65 + wv * 0.45 + hash2(i, 9, seedOffset) * 0.2));
    const px = cx + Math.cos(a) * dist;
    const py = cy + Math.sin(a) * dist;
    const sz = Math.max(2, (2.5 + sp * 5) * s);
    (sp > 0.6 ? red : fg).rect(px - sz * 0.5, py - sz * 0.5, sz, sz);
    if (i % 6 === 0) {
      fg.rect(cx + Math.cos(a) * (dist * 0.5), cy + Math.sin(a) * (dist * 0.5), 1.5 * s, 1.5 * s);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Drum Seismograph — continuous needle-scroll earthquake strip recorder */
export function drawSeismoDrum(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, specHistory, specHistoryCols, specHistoryBins, specHistoryPtr } = rc;
  const tracks = 10;
  const th = h / tracks;
  const fg = new Path2D();
  const red = new Path2D();

  for (let tr = 0; tr < tracks; tr++) {
    const baseY = my + (tr + 0.5) * th;
    const bin = Math.floor((tr / tracks) * (specHistoryBins - 1));
    let hot = false;
    for (let c = 0; c < specHistoryCols; c++) {
      const col = (specHistoryPtr + c) % specHistoryCols;
      const v = specHistory[col * specHistoryBins + bin] ?? 0;
      const x = mx + (c / (specHistoryCols - 1)) * w;
      const sign = Math.sin(c * 2.1 + phase * 18 + tr * 1.4);
      const y = baseY + sign * v * th * 0.48;
      if (v > 0.7) hot = true;
      if (c === 0) (hot ? red : fg).moveTo(x, y);
      else (hot ? red : fg).lineTo(x, y);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.3, 1.8 * s);
  ctx.stroke(red);
}

/** Film Sprocket Gate — celluloid 35mm vertical frame strip with optical soundtrack */
export function drawFilmSprocketGate(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const railW = Math.max(24, w * 0.08);
  const perfCount = 12;
  const perfGap = h / perfCount;
  const scroll = (phase * 110) % perfGap;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = -1; i <= perfCount; i++) {
    const py = my + i * perfGap + scroll;
    fg.rect(mx + railW * 0.25, py, railW * 0.5, perfGap * 0.48);
    fg.rect(mx + w - railW * 0.75, py, railW * 0.5, perfGap * 0.48);
  }
  // Optical stereo soundtrack ribbon along left inner rail
  const trackX = mx + railW * 1.35;
  const trackW = Math.max(14, w * 0.06);
  const steps = 64;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const amp = Math.abs(waveAt(frame.leftTime, t)) * trackW * 0.95;
    red.rect(trackX - amp * 0.5, my + t * h, Math.max(2, amp), Math.max(2, h / steps));
  }
  // Main aperture bars
  const innerX = trackX + trackW * 1.2;
  const innerW = w - (innerX - mx) - railW * 1.2;
  const bars = 24;
  for (let i = 0; i < bars; i++) {
    const sp = specAt(frame, i / bars);
    const bh = sp * h * 0.78;
    (sp > 0.65 ? red : fg).rect(innerX + (i / bars) * innerW, my + (h - bh) * 0.5, Math.max(2, (innerW / bars) * 0.7), bh);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Reticle Optical Sight — sniper/astronomical rangefinder crosshairs */
export function drawReticleSight(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const r = Math.min(w, h) * (0.34 + frame.subPulse * 0.06) * vectorScale;
  const fg = new Path2D();
  const red = new Path2D();

  fg.arc(cx, cy, r, 0, Math.PI * 2);
  fg.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  fg.moveTo(mx, cy);
  fg.lineTo(cx - r * 0.12, cy);
  fg.moveTo(cx + r * 0.12, cy);
  fg.lineTo(mx + w, cy);
  fg.moveTo(cx, my);
  fg.lineTo(cx, cy - r * 0.12);
  fg.moveTo(cx, cy + r * 0.12);
  fg.lineTo(cx, my + h);

  // Mil-dot range ticks
  for (let i = -8; i <= 8; i++) {
    if (i === 0) continue;
    const off = i * (r * 0.12);
    const th = i % 2 === 0 ? 10 * s : 5 * s;
    fg.moveTo(cx + off, cy - th);
    fg.lineTo(cx + off, cy + th);
    fg.moveTo(cx - th, cy + off);
    fg.lineTo(cx + th, cy + off);
  }
  // Rotating locking brackets
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + phase * 0.4 + frame.subPulse * 0.15;
    red.arc(cx, cy, r * 1.12, a - 0.18, a + 0.18);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke(red);
}

/** Biochip Microarray — high-density lab assay spot grid */
export function drawBiochipArray(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cols = Math.round(24 + complexity * 18);
  const rows = Math.max(12, Math.round(cols * (h / Math.max(1, w))));
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, (c + r * 0.4) / (cols + rows * 0.4));
      const hVal = hash2(c, r, seedOffset + Math.floor(phase * 2));
      const rad = Math.min(cw, ch) * (0.14 + (sp * 0.65 + hVal * 0.35) * 0.28);
      const px = mx + (c + 0.5) * cw;
      const py = my + (r + 0.5) * ch;
      if (hVal < 0.16 && sp < 0.4) continue;
      (sp > 0.62 || hVal > 0.88 ? red : fg).moveTo(px + rad, py);
      (sp > 0.62 || hVal > 0.88 ? red : fg).arc(px, py, rad, 0, Math.PI * 2);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}
