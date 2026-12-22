import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

function drawDoubleSteppedKey(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  accent: string,
  lw: number,
  active: boolean
): void {
  ctx.lineWidth = lw;
  ctx.strokeStyle = active ? accent : color;
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx - rx, cy - ry * 0.55);
  ctx.lineTo(cx - rx * 0.55, cy - ry * 0.55);
  ctx.lineTo(cx - rx * 0.55, cy - ry);
  ctx.lineTo(cx + rx * 0.55, cy - ry);
  ctx.lineTo(cx + rx * 0.55, cy - ry * 0.55);
  ctx.lineTo(cx + rx, cy - ry * 0.55);
  ctx.lineTo(cx + rx, cy + ry * 0.55);
  ctx.lineTo(cx + rx * 0.55, cy + ry * 0.55);
  ctx.lineTo(cx + rx * 0.55, cy + ry);
  ctx.lineTo(cx - rx * 0.55, cy + ry);
  ctx.lineTo(cx - rx * 0.55, cy + ry * 0.55);
  ctx.lineTo(cx - rx, cy + ry * 0.55);
  ctx.closePath();
  ctx.stroke();

  const ix = rx * 0.44;
  const iy = ry * 0.44;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, lw * 0.72);
  ctx.strokeRect(cx - ix, cy - iy, ix * 2, iy * 2);

  ctx.fillStyle = active ? accent : color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - iy * 0.55);
  ctx.lineTo(cx + ix * 0.55, cy);
  ctx.lineTo(cx, cy + iy * 0.55);
  ctx.lineTo(cx - ix * 0.55, cy);
  ctx.closePath();
  ctx.fill();
}

/** 237 — Shipibo Kené double-lined song-line labyrinth lit by live FFT pulses */
export function drawShipiboKeneMaze(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity, currentStep, vectorScale } = rc;
  const zoom = Math.max(0.55, Math.min(1.4, vectorScale));
  const cols = Math.round((6 + complexity * 6) / Math.sqrt(zoom));
  const rows = Math.round((4 + complexity * 3) / Math.sqrt(zoom));
  const cw = w / cols;
  const ch = h / rows;
  const lw = Math.max(1.0, 1.55 * s);

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  const corridor = new Path2D();
  for (let r = 0; r <= rows; r++) {
    const y = my + r * ch;
    corridor.rect(mx, y - 3 * s, w, lw * 0.8);
    corridor.rect(mx, y + 3 * s, w, lw * 0.8);
  }
  for (let c = 0; c <= cols; c++) {
    const x = mx + c * cw;
    corridor.rect(x - 3 * s, my, lw * 0.8, h);
    corridor.rect(x + 3 * s, my, lw * 0.8, h);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(corridor);

  const scrollBand = (phase * 1.6) % (cols + rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = mx + (c + 0.5) * cw;
      const cy = my + (r + 0.5) * ch;
      const t = (r * cols + c) / Math.max(1, cols * rows - 1);
      const sp = specAt(frame, t * 0.85);
      const dist = Math.abs(c + r - scrollBand);
      const hot = sp > 0.48 || dist < 1.05 || ((c + r) % 4 === Math.max(0, currentStep) % 4 && frame.subPulse > 0.45);
      const breathe = 0.72 + sp * 0.24 + frame.subPulse * 0.1;

      drawDoubleSteppedKey(ctx, cx, cy, cw * 0.4 * breathe, ch * 0.4 * breathe, pal.fgHigh, pal.accent, lw, hot);

      const bridgeLen = Math.min(cw, ch) * (0.14 + sp * 0.12);
      ctx.strokeStyle = hot ? pal.accent : pal.fg;
      ctx.lineWidth = lw * 0.9;
      const dir = (r + c + Math.floor(hash2(c, r, seedOffset) * 2)) % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx - cw * 0.5, cy);
      ctx.lineTo(cx - cw * 0.5 + bridgeLen * dir, cy - bridgeLen * 0.5);
      ctx.moveTo(cx + cw * 0.5, cy);
      ctx.lineTo(cx + cw * 0.5 - bridgeLen * dir, cy + bridgeLen * 0.5);
      ctx.stroke();

      const d = (4 + sp * 7) * s;
      ctx.fillStyle = (c + r) % 2 === 0 && (frame.clickPulse > 0.35 || sp > 0.42) ? pal.accent : pal.fgHigh;
      ctx.beginPath();
      ctx.moveTo(mx + c * cw, my + r * ch - d);
      ctx.lineTo(mx + c * cw + d, my + r * ch);
      ctx.lineTo(mx + c * cw, my + r * ch + d);
      ctx.lineTo(mx + c * cw - d, my + r * ch);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/** 238 — Kené Ronin cosmic anaconda braided diamond scales & red acoustic spine */
export function drawShipiboAnacondaWeb(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const zoom = Math.max(0.55, Math.min(1.4, vectorScale));
  const rows = Math.round((5 + complexity * 5) / Math.sqrt(zoom));
  const cols = Math.round((8 + complexity * 7) / Math.sqrt(zoom));
  const lw = Math.max(1.0, 1.65 * s);

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  for (let r = 0; r < rows; r++) {
    const ry = my + ((r + 0.5) / rows) * h;
    const rowH = (h / rows) * (0.44 + frame.subEnergy * 0.08);
    const shift = ((phase * 0.45 * (r % 2 === 0 ? 1 : -1)) % 1) * (w / cols);

    for (let c = -1; c <= cols + 1; c++) {
      const cx = mx + (c / cols) * w + shift;
      const cw = (w / cols) * 0.5;
      const sp = specAt(frame, Math.abs(c / cols) * 0.8 + (r / rows) * 0.2);
      const wv = waveAt(frame.leftTime, Math.abs((c + 1) / (cols + 2)));
      const y = ry + wv * rowH * 0.55;
      const active = sp > 0.5 || (frame.tonePulse > 0.52 && (c + r) % 3 === 0);

      ctx.strokeStyle = active ? pal.accent : pal.fgHigh;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(cx, y - rowH);
      ctx.lineTo(cx + cw, y);
      ctx.lineTo(cx, y + rowH);
      ctx.lineTo(cx - cw, y);
      ctx.closePath();
      ctx.stroke();

      const k = 0.62 - sp * 0.12;
      ctx.strokeStyle = pal.fg;
      ctx.lineWidth = Math.max(1, lw * 0.65);
      ctx.beginPath();
      ctx.moveTo(cx, y - rowH * k);
      ctx.lineTo(cx + cw * k, y);
      ctx.lineTo(cx, y + rowH * k);
      ctx.lineTo(cx - cw * k, y);
      ctx.closePath();
      ctx.stroke();

      const gx = cw * (0.28 + sp * 0.18);
      const gy = rowH * (0.28 + sp * 0.18);
      ctx.fillStyle = active ? pal.accent : pal.fgHigh;
      ctx.fillRect(cx - gx, y - lw * 0.7, gx * 2, lw * 1.4);
      ctx.fillRect(cx - lw * 0.7, y - gy, lw * 1.4, gy * 2);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(cx - gx * 0.35, y - gy * 0.35, gx * 0.7, gy * 0.7);
      ctx.fillStyle = active ? pal.accent : pal.fg;
      ctx.fillRect(cx - 2 * s, y - 2 * s, 4 * s, 4 * s);
    }

    ctx.strokeStyle = r % 2 === 0 && frame.subPulse > 0.3 ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.2, 2.2 * s);
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const sx = mx + u * w;
      const sy = ry + Math.sin(u * Math.PI * 4 + phase * (r % 2 === 0 ? 1.8 : -1.8) + r) * (rowH * 0.32 + frame.midEnergy * 12 * s);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** 239 — Kené Mandala 8-fold rotational stepped-key sanctuary */
export function drawShipiboRadialCosmos(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale, currentStep } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.39 * vectorScale * (0.94 + frame.subPulse * 0.14);
  const rings = Math.round(5 + complexity * 5);
  const folds = 6 + ((Math.max(0, currentStep) % 4 === 0 && frame.subPulse > 0.55) ? 4 : frame.tonePulse > 0.5 ? 2 : 0) + (frame.highEnergy > 0.55 ? 2 : 0);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(phase * 0.12);

  for (let r = rings; r >= 1; r--) {
    const frac = r / rings;
    const rad = maxR * frac * (0.94 + frame.subPulse * 0.08);
    const sp = specAt(frame, frac * 0.85);
    const hot = sp > 0.5 || (r % 2 === 0 && frame.subPulse > 0.45);
    const rotOff = r % 2 === 0 ? Math.PI / folds : 0;

    ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.2, (2.2 + sp * 2) * s);
    ctx.beginPath();
    for (let k = 0; k < folds; k++) {
      const a0 = (k / folds) * Math.PI * 2 + rotOff + Math.sin(phase * 0.5 + r) * 0.06;
      const da = Math.PI / folds;
      const rIn = rad * (0.76 - sp * 0.08);
      const rMid = rad * 0.9;
      ctx.moveTo(Math.cos(a0 - da * 0.82) * rIn, Math.sin(a0 - da * 0.82) * rIn);
      ctx.lineTo(Math.cos(a0 - da * 0.52) * rIn, Math.sin(a0 - da * 0.52) * rIn);
      ctx.lineTo(Math.cos(a0 - da * 0.52) * rMid, Math.sin(a0 - da * 0.52) * rMid);
      ctx.lineTo(Math.cos(a0 - da * 0.28) * rad, Math.sin(a0 - da * 0.28) * rad);
      ctx.lineTo(Math.cos(a0 + da * 0.28) * rad, Math.sin(a0 + da * 0.28) * rad);
      ctx.lineTo(Math.cos(a0 + da * 0.52) * rMid, Math.sin(a0 + da * 0.52) * rMid);
      ctx.lineTo(Math.cos(a0 + da * 0.52) * rIn, Math.sin(a0 + da * 0.52) * rIn);
      ctx.lineTo(Math.cos(a0 + da * 0.82) * rIn, Math.sin(a0 + da * 0.82) * rIn);
    }
    ctx.stroke();

    ctx.fillStyle = hot ? pal.accent : pal.fg;
    for (let k = 0; k < folds; k++) {
      const a = (k / folds) * Math.PI * 2 + rotOff;
      const nr = rad * 0.83;
      const nx = Math.cos(a) * nr;
      const ny = Math.sin(a) * nr;
      const d = (4 + sp * 7) * s;
      ctx.beginPath();
      ctx.moveTo(nx, ny - d);
      ctx.lineTo(nx + d, ny);
      ctx.lineTo(nx, ny + d);
      ctx.lineTo(nx - d, ny);
      ctx.closePath();
      ctx.fill();
    }
  }

  const cr = maxR * (0.14 + frame.subPulse * 0.08);
  ctx.fillStyle = frame.subPulse > 0.35 ? pal.accent : pal.fgHigh;
  ctx.fillRect(-cr, -cr * 0.3, cr * 2, cr * 0.6);
  ctx.fillRect(-cr * 0.3, -cr, cr * 0.6, cr * 2);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(-cr * 0.22, -cr * 0.22, cr * 0.44, cr * 0.44);
  ctx.restore();
}

/** 240 — Huichol Nierika concentric yarn-tablet diamond portal & flame spokes */
export function drawHuicholNierika(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.38 * vectorScale * (0.94 + frame.subPulse * 0.14);
  const layers = Math.round(12 + complexity * 12);
  const rays = frame.subPulse > 0.55 ? 24 : 16;

  ctx.save();
  ctx.translate(cx, cy);

  for (let i = layers; i >= 1; i--) {
    const t = i / layers;
    const rad = maxR * t * (0.94 + frame.subPulse * 0.09);
    const sp = specAt(frame, t * 0.8);
    const pulseShift = Math.floor(phase * 3.5);
    const col = (i + pulseShift) % 5 === 0 || sp > 0.62 ? pal.accent : i % 2 === 0 ? pal.fgHigh : pal.bg;

    ctx.beginPath();
    const pts = i % 2 === 0 ? 4 : 8;
    const rot = phase * (i % 2 === 0 ? 0.14 : -0.1) + (i % 2 === 0 ? 0 : Math.PI / 8);
    for (let k = 0; k <= pts; k++) {
      const a = (k / pts) * Math.PI * 2 + rot;
      const rr = rad * (1 + (k % 2 === 0 ? 0.08 : -0.08) * (0.5 + sp));
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = col === pal.bg ? pal.fg : pal.bg;
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.stroke();
  }

  for (let r = 0; r < rays; r++) {
    const a = (r / rays) * Math.PI * 2 + phase * 0.25;
    const sp = specAt(frame, r / rays);
    ctx.strokeStyle = r % 4 === 0 && frame.clickPulse > 0.35 ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1, (1.2 + sp * 2.5) * s);
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      const rr = maxR * (0.12 + u * (0.86 + sp * 0.1));
      const wob = Math.sin(u * Math.PI * 4 - phase * 3.8 + r) * 10 * s * (0.5 + frame.midEnergy);
      const px = Math.cos(a) * rr - Math.sin(a) * wob;
      const py = Math.sin(a) * rr + Math.cos(a) * wob;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** 241 — Kuba Raffia Congo shoowa velvet interlocking hatched panels */
export function drawKubaRaffiaWeave(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity, currentStep, vectorScale } = rc;
  const zoom = Math.max(0.55, Math.min(1.4, vectorScale));
  const cols = Math.round((8 + complexity * 6) / Math.sqrt(zoom));
  const rows = Math.round((5 + complexity * 4) / Math.sqrt(zoom));
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = mx + c * cw;
      const y = my + r * ch;
      const hVal = hash2(c + Math.floor(phase * 0.5), r, seedOffset);
      const sp = specAt(frame, ((r * cols + c) / (cols * rows)) * 0.85);
      const flip = ((c + r + Math.max(0, currentStep)) % 6 === 0 && frame.subPulse > 0.45) || sp > 0.6;
      const base = flip ? pal.accent : hVal > 0.5 ? pal.fgHigh : pal.bg;
      const lineCol = base === pal.bg ? pal.fgHigh : pal.bg;

      ctx.fillStyle = base;
      ctx.fillRect(x, y, cw, ch);

      const orient = Math.floor(hVal * 4);
      const hatches = Math.max(4, Math.round(6 + sp * 7));
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = Math.max(1.2, 2.2 * s);
      ctx.beginPath();
      for (let i = 0; i < hatches; i++) {
        const u = i / hatches;
        if (orient === 0) {
          ctx.moveTo(x + u * cw, y);
          ctx.lineTo(x + u * cw, y + ch);
        } else if (orient === 1) {
          ctx.moveTo(x, y + u * ch);
          ctx.lineTo(x + cw, y + u * ch);
        } else if (orient === 2) {
          ctx.moveTo(x, y + u * ch);
          ctx.lineTo(x + (1 - u) * cw, y + ch);
          ctx.moveTo(x + u * cw, y);
          ctx.lineTo(x + cw, y + (1 - u) * ch);
        } else {
          const inset = u * Math.min(cw, ch) * 0.45;
          ctx.rect(x + inset, y + inset, cw - inset * 2, ch - inset * 2);
        }
      }
      ctx.stroke();

      ctx.fillStyle = flip ? pal.fgHigh : pal.accent;
      if (sp > 0.42) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cw * 0.34, y);
        ctx.lineTo(x, y + ch * 0.34);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = pal.fg;
      ctx.lineWidth = Math.max(1.2, 1.8 * s);
      ctx.strokeRect(x, y, cw, ch);
    }
  }
}
