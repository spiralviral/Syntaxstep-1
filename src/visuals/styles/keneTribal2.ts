import { StyleRenderCtx, specAt, waveAt } from './types';

/** 242 — Ndebele Stepped Southern African architectural chevron facade */
export function drawNdebeleSteppedFacade(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const zoom = Math.max(0.55, Math.min(1.4, vectorScale));
  const tiers = Math.round((4 + complexity * 2.5) / Math.sqrt(zoom));
  const stepH = h / tiers;

  for (let t = 0; t < tiers; t++) {
    const y0 = my + t * stepH;
    const cells = 2 + (t % 2 === 0 ? 1 : 2);
    const cw = w / cells;
    for (let c = 0; c < cells; c++) {
      const cx = mx + (c + 0.5) * cw;
      const sp = specAt(frame, (t * cells + c) / (tiers * 4));
      const hot = sp > 0.52 || ((c + t) % 2 === 0 && frame.subPulse > 0.5);

      ctx.fillStyle = pal.bg;
      ctx.fillRect(mx + c * cw, y0, cw, stepH);
      ctx.strokeStyle = pal.fgHigh;
      ctx.lineWidth = Math.max(2, 3.2 * s);
      ctx.strokeRect(mx + c * cw, y0, cw, stepH);

      const steps = 4;
      for (let k = 0; k < steps; k++) {
        const u = 1 - k * (0.2 + sp * 0.025);
        const pw = cw * 0.88 * u;
        const ph = stepH * (0.22 + k * 0.18 + Math.sin(phase * 1.4 + t + c) * 0.02);
        ctx.fillStyle = k === steps - 1 && hot ? pal.accent : k % 2 === 0 ? pal.fgHigh : pal.bg;
        ctx.fillRect(cx - pw * 0.5, y0 + stepH - ph, pw, ph);
        ctx.strokeStyle = k % 2 === 0 ? pal.bg : pal.fgHigh;
        ctx.lineWidth = Math.max(1.2, 1.8 * s);
        ctx.strokeRect(cx - pw * 0.5, y0 + stepH - ph, pw, ph);
      }

      const er = Math.min(cw, stepH) * (0.14 + sp * 0.07);
      const ey = y0 + stepH * 0.24;
      ctx.fillStyle = hot ? pal.accent : pal.fgHigh;
      ctx.beginPath();
      ctx.moveTo(cx, ey - er);
      ctx.lineTo(cx + er * 1.6, ey);
      ctx.lineTo(cx, ey + er);
      ctx.lineTo(cx - er * 1.6, ey);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(cx - er * 0.32, ey - er * 0.32, er * 0.64, er * 0.64);
    }
  }
}

/** 243 — Nazca Linework continuous single-stroke ceremonial spirals & wings */
export function drawNazcaGeoglyphLoom(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const scale = Math.min(w, h) * 0.36 * vectorScale * (0.94 + frame.subPulse * 0.14);
  const lw = Math.max(1.2, (1.7 + frame.clickPulse * 1.4) * s);

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const y = my + ((i + 0.5) / 6) * h;
    ctx.moveTo(mx, y);
    ctx.lineTo(mx + w, y);
  }
  ctx.stroke();

  ctx.strokeStyle = frame.subPulse > 0.45 ? pal.accent : pal.fgHigh;
  ctx.lineWidth = lw;
  ctx.beginPath();
  const turns = 5.5 + Math.round(complexity * 3);
  const steps = 220;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * Math.PI * 2 * turns + phase * 0.6;
    const rr = scale * 0.55 * u * (0.94 + frame.subEnergy * 0.12 + waveAt(frame.leftTime, u) * 0.14);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  for (const side of [-1, 1]) {
    ctx.strokeStyle = pal.fgHigh;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(cx + side * scale * 0.55, cy);
    for (let k = 0; k < 6; k++) {
      const sp = specAt(frame, k * 0.14);
      const wx = cx + side * scale * (0.62 + k * 0.085);
      const wy = scale * (0.28 + (k % 2 === 0 ? 0.14 : -0.02) + sp * 0.16);
      ctx.lineTo(wx, cy - wy);
      ctx.lineTo(wx + side * scale * 0.04, cy - wy);
      ctx.lineTo(wx + side * scale * 0.04, cy + wy);
      ctx.lineTo(wx + side * scale * 0.08, cy + wy);
    }
    ctx.stroke();

    const tickU = (phase * 0.7) % 1;
    const tx = cx + side * scale * (0.55 + tickU * 0.55);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(tx - 3 * s, cy - scale * 0.48, 6 * s, 14 * s);
    ctx.fillRect(tx - 3 * s, cy + scale * 0.48 - 14 * s, 6 * s, 14 * s);
  }
}

/** 244 — Koru Unfurl interlocking logarithmic double-helix fern curls */
export function drawMaoriKoruSpiral(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const zoom = Math.max(0.55, Math.min(1.4, vectorScale));
  const cols = Math.round((6 + complexity * 4) / Math.sqrt(zoom));
  const rows = Math.round((3 + complexity * 3) / Math.sqrt(zoom));
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = mx + (c + 0.5) * cw;
      const cy = my + (r + 0.5) * ch;
      const sp = specAt(frame, (r * cols + c) / (cols * rows));
      const baseR = Math.min(cw, ch) * 0.44 * (0.9 + frame.subPulse * 0.14);
      const dir = (r + c) % 2 === 0 ? 1 : -1;
      const hot = sp > 0.5 || frame.clickPulse > 0.55;

      ctx.strokeStyle = hot && (r + c) % 3 === 0 ? pal.accent : pal.fgHigh;
      ctx.lineWidth = Math.max(1.8, (2.4 + sp * 2.8) * s);
      ctx.beginPath();
      for (let i = 0; i <= 54; i++) {
        const u = i / 54;
        const a = u * Math.PI * 3.4 * dir + phase * 0.55 * dir + c * 0.4;
        const rr = baseR * Math.pow(u, 0.85);
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = hot ? pal.accent : pal.fgHigh;
      ctx.beginPath();
      ctx.arc(cx, cy, (4 + sp * 8) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** 245 — Ollin Quincunx Mesoamerican stepped-fret arms around a rotating sun-eye */
export function drawAztecOllinSyntax(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.37 * vectorScale * (0.92 + frame.subPulse * 0.16);
  const lw = Math.max(1.5, (2.2 + frame.subPulse * 1.8) * s);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(phase * 0.16);

  const frets = Math.round(12 + complexity * 8);
  for (let i = 0; i < frets; i++) {
    const a = (i / frets) * Math.PI * 2;
    const sp = specAt(frame, i / frets);
    ctx.save();
    ctx.rotate(a);
    ctx.strokeStyle = i % 4 === 0 || sp > 0.58 ? pal.accent : pal.fgHigh;
    ctx.lineWidth = lw;
    const fR = R * (0.9 + sp * 0.08);
    ctx.beginPath();
    ctx.moveTo(fR * 0.68, -R * 0.08);
    ctx.lineTo(fR, -R * 0.08);
    ctx.lineTo(fR, R * 0.08);
    ctx.lineTo(fR * 0.8, R * 0.08);
    ctx.lineTo(fR * 0.8, -R * 0.02);
    ctx.lineTo(fR * 0.9, -R * 0.02);
    ctx.stroke();
    ctx.restore();
  }

  for (let q = 0; q < 4; q++) {
    ctx.save();
    ctx.rotate(q * Math.PI * 0.5 + Math.PI * 0.25);
    const pulse = frame.subPulse * R * 0.08;
    ctx.fillStyle = q % 2 === 0 ? pal.fgHigh : pal.accent;
    ctx.beginPath();
    ctx.moveTo(R * 0.22, -R * 0.14);
    ctx.lineTo(R * 0.66 + pulse, -R * 0.28);
    ctx.lineTo(R * 0.56 + pulse, 0);
    ctx.lineTo(R * 0.66 + pulse, R * 0.28);
    ctx.lineTo(R * 0.22, R * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(R * 0.34, -R * 0.04, R * 0.14, R * 0.08);
    ctx.restore();
  }

  ctx.fillStyle = pal.bg;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.fgHigh;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.fillStyle = frame.subPulse > 0.3 ? pal.accent : pal.fgHigh;
  ctx.beginPath();
  ctx.arc(0, 0, R * (0.09 + frame.subEnergy * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 246 — Tapa Barkcloth Oceanic serrated grids, hourglass lozenges & comb-dots */
export function drawTapaBarkclothGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const zoom = Math.max(0.55, Math.min(1.4, vectorScale));
  const cols = Math.round((8 + complexity * 6) / Math.sqrt(zoom));
  const rows = Math.round((5 + complexity * 4) / Math.sqrt(zoom));
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = mx + c * cw;
      const y = my + r * ch;
      const sp = specAt(frame, (c / cols) * 0.6 + (r / rows) * 0.3);
      const mode = (r + c + Math.floor(phase * 0.4)) % 3;
      const hot = sp > 0.56;

      ctx.fillStyle = hot ? pal.accent : pal.bg;
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = pal.fgHigh;
      ctx.lineWidth = Math.max(1.5, 2.2 * s);
      ctx.strokeRect(x, y, cw, ch);

      if (mode === 0) {
        ctx.fillStyle = pal.fgHigh;
        ctx.beginPath();
        ctx.moveTo(x + cw * 0.1, y + ch * 0.1);
        ctx.lineTo(x + cw * 0.9, y + ch * 0.1);
        ctx.lineTo(x + cw * 0.5, y + ch * 0.5);
        ctx.lineTo(x + cw * 0.9, y + ch * 0.9);
        ctx.lineTo(x + cw * 0.1, y + ch * 0.9);
        ctx.lineTo(x + cw * 0.5, y + ch * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = hot ? pal.bg : pal.accent;
        ctx.beginPath();
        ctx.arc(x + cw * 0.5, y + ch * 0.5, (3 + sp * 7) * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === 1) {
        const teeth = 6;
        ctx.fillStyle = pal.fgHigh;
        ctx.beginPath();
        for (let k = 0; k < teeth; k++) {
          const tx = x + (k / teeth) * cw;
          const tw = cw / teeth;
          ctx.moveTo(tx, y + ch);
          ctx.lineTo(tx + tw * 0.5, y + ch * (0.28 - sp * 0.18));
          ctx.lineTo(tx + tw, y + ch);
        }
        ctx.fill();
      } else {
        const dN = 4;
        const rad = Math.min(cw, ch) * (0.065 + sp * 0.045);
        ctx.fillStyle = hot ? pal.bg : pal.fgHigh;
        for (let dy = 0; dy < dN; dy++) {
          for (let dx = 0; dx < dN; dx++) {
            if ((dx + dy) % 2 === 0 || sp > 0.45) {
              ctx.fillRect(x + (dx + 0.5) * (cw / dN) - rad, y + (dy + 0.5) * (ch / dN) - rad, rad * 2, rad * 2);
            }
          }
        }
      }
    }
  }
}
