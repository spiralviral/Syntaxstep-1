import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

/** ATC Airspace Radar — sector wedges, flight altitude tags & moving vectors */
export function drawAtcSectorRadar(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.46;
  const fg = new Path2D();
  const red = new Path2D();
  for (let i = 1; i <= 4; i++) {
    fg.moveTo(cx + (maxR * i) / 4, cy);
    fg.arc(cx, cy, (maxR * i) / 4, 0, Math.PI * 2);
  }
  const tracks = Math.round(10 + complexity * 10);
  const fs = Math.max(8, Math.round(10 * s));
  ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(fg);

  for (let i = 0; i < tracks; i++) {
    const a = hash2(i, 1, seedOffset) * Math.PI * 2 + phase * (0.08 + hash2(i, 2, seedOffset) * 0.18);
    const sp = specAt(frame, i / tracks);
    const rad = maxR * (0.18 + hash2(i, 3, seedOffset) * 0.72);
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    const hot = sp > 0.62;
    const target = hot ? red : fg;
    target.rect(px - 3 * s, py - 3 * s, 6 * s, 6 * s);
    target.moveTo(px, py);
    target.lineTo(px + Math.cos(a + 1.57) * (16 + sp * 36) * s, py + Math.sin(a + 1.57) * (16 + sp * 36) * s);
    ctx.fillStyle = hot ? pal.accent : pal.fg;
    ctx.fillText(`FL${Math.round(100 + sp * 320)}`, px + 8 * s, py);
  }
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
}

/** Satellite Ground-Track — sinusoidal orbital swath paths across world grid */
export function drawSatelliteTrack(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const fg = new Path2D();
  const red = new Path2D();
  for (let x = 0; x <= 12; x++) {
    const lx = mx + (x / 12) * w;
    fg.moveTo(lx, my);
    fg.lineTo(lx, my + h);
  }
  for (let y = 0; y <= 6; y++) {
    const ly = my + (y / 6) * h;
    fg.moveTo(mx, ly);
    fg.lineTo(mx + w, ly);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(0.7, 0.9 * s);
  ctx.stroke(fg);

  const orbits = Math.round(3 + complexity * 4);
  for (let o = 0; o < orbits; o++) {
    const p = new Path2D();
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const x = mx + t * w;
      const y = my + h * (0.5 + Math.sin(t * Math.PI * 2 * (1 + o * 0.25) + phase * 0.6 + o * 0.9) * (0.36 + frame.subEnergy * 0.08));
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    ctx.strokeStyle = o === 0 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1.2, (o === 0 ? 2.4 : 1.3) * s);
    ctx.stroke(p);
    // Active satellite beacon
    const bt = ((phase * (0.14 + o * 0.04)) % 1);
    const bx = mx + bt * w;
    const by = my + h * (0.5 + Math.sin(bt * Math.PI * 2 * (1 + o * 0.25) + phase * 0.6 + o * 0.9) * (0.36 + frame.subEnergy * 0.08));
    red.arc(bx + 10 * s, by, 10 * s, 0, Math.PI * 2);
    red.rect(bx - 4 * s, by - 4 * s, 8 * s, 8 * s);
  }
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(red);
}

/** Optical Telegraph Semaphore — rotating dual-arm signal tower matrix */
export function drawSemaphoreGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cols = Math.round(7 + complexity * 6);
  const rows = Math.max(4, Math.round(cols * (h / Math.max(1, w))));
  const cw = w / cols;
  const ch = h / rows;
  const arm = Math.min(cw, ch) * 0.4;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = mx + (c + 0.5) * cw;
      const py = my + (r + 0.5) * ch;
      const sp = specAt(frame, (c + r) / (cols + rows));
      const a1 = Math.floor((sp * 8 + phase * 1.4 + c * 0.3) % 8) * (Math.PI / 4);
      const a2 = Math.floor((sp * 6 - phase * 1.2 + r * 0.5) % 8) * (Math.PI / 4);
      const target = sp > 0.62 ? red : fg;
      target.moveTo(px + Math.cos(a1) * arm, py + Math.sin(a1) * arm);
      target.lineTo(px, py);
      target.lineTo(px + Math.cos(a2) * arm, py + Math.sin(a2) * arm);
      red.rect(px - 2 * s, py - 2 * s, 4 * s, 4 * s);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.5, 2.6 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3.2 * s);
  ctx.stroke(red);
}

/** Magnetic Stripe Head — dense horizontal flux transition stripes */
export function drawMagstripeFlux(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, complexity } = rc;
  const tracks = 3;
  const trackH = (h * 0.72) / tracks;
  const yStart = my + h * 0.14;
  const fg = new Path2D();
  const red = new Path2D();
  const scroll = Math.floor(phase * 42);

  for (let tr = 0; tr < tracks; tr++) {
    const ty = yStart + tr * trackH;
    const cols = Math.round(90 + complexity * 70);
    const cw = w / cols;
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, c / cols);
      const v = hash2(c + scroll * (tr + 1), tr, seedOffset);
      if (v > 0.45 - sp * 0.3) {
        (sp > 0.68 || c % 16 === 0 ? red : fg).rect(mx + c * cw, ty + 4, Math.max(1, cw * 0.72), trackH - 8);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Sonar Waterfall Arc — downward sweeping submarine bathymetry ping */
export function drawSonarPingArc(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const cx = mx + w * 0.5;
  const oy = my + 18 * s;
  const maxR = Math.min(w * 0.55, h * 0.94);
  const arcs = Math.round(14 + complexity * 14);
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < arcs; i++) {
    const t = ((i / arcs) + phase * 0.25) % 1;
    const r = t * maxR;
    const sp = specAt(frame, t);
    const target = sp > 0.58 || i % 5 === 0 ? red : fg;
    target.moveTo(cx + Math.cos(Math.PI * 0.2) * r, oy + Math.sin(Math.PI * 0.2) * r);
    target.arc(cx, oy, r, Math.PI * 0.2, Math.PI * 0.8);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.stroke(red);
}

/** Split-Flap Departure Board — mechanical grid tiles snapping to audio pulses */
export function drawSplitFlapBoard(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cols = Math.round(12 + complexity * 10);
  const rows = Math.round(6 + complexity * 5);
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();
  const gap = Math.max(2, 4 * s);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, c / cols);
      const flip = Math.abs(Math.sin(phase * 3 + hash2(c, r, seedOffset) * 12));
      const flapH = (ch - gap * 2) * (0.18 + flip * 0.82);
      const x = mx + c * cw + gap;
      const y = my + r * ch + ch * 0.5 - flapH * 0.5;
      if (sp > 0.6) red.rect(x, y, cw - gap * 2, flapH);
      else if (flip > 0.35) fg.rect(x, y, cw - gap * 2, flapH);
      // Split hinge line
      fg.rect(x, my + r * ch + ch * 0.5, cw - gap * 2, 1);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Optical Registration Targets — print press calibration crosses & color bars */
export function drawRegistrationSheet(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cols = 4;
  const rows = 3;
  const cw = w / cols;
  const ch = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const px = mx + c * cw;
      const py = my + r * ch;
      const rad = Math.min(cw, ch) * (0.1 + frame.subPulse * 0.05);
      const target = (r + c) % 2 === 0 ? red : fg;
      target.moveTo(px + rad, py);
      target.arc(px, py, rad, 0, Math.PI * 2);
      target.moveTo(px - rad * 1.5, py);
      target.lineTo(px + rad * 1.5, py);
      target.moveTo(px, py - rad * 1.5);
      target.lineTo(px, py + rad * 1.5);
    }
  }
  // Ink density bar strip along center
  const bars = 24;
  const by = my + h * 0.5 - 18 * s;
  for (let i = 0; i < bars; i++) {
    const sp = specAt(frame, ((i / bars) + phase * 0.1) % 1);
    (i % 3 === 0 || sp > 0.65 ? red : fg).rect(mx + (i / bars) * w, by, (w / bars) - 2, 36 * s * Math.max(0.2, sp));
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.stroke(red);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Braillescope Matrix — crisp 2×3 tactile dot-cell audio transcript */
export function drawBrailleMatrix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cellW = Math.max(16, (28 - complexity * 8) * s);
  const cellH = cellW * 1.45;
  const cols = Math.floor(w / cellW);
  const rows = Math.floor(h / cellH);
  const fg = new Path2D();
  const red = new Path2D();
  const dotR = Math.max(1.2, cellW * 0.12);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, c / cols);
      const bx = mx + c * cellW + cellW * 0.3;
      const by = my + r * cellH + cellH * 0.2;
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 2; dc++) {
          if (hash2(c + Math.floor(phase * 3), r * 3 + dr + dc * 7, seedOffset) < sp * 0.92 + 0.08) {
            const px = bx + dc * cellW * 0.4;
            const py = by + dr * cellH * 0.3;
            (sp > 0.68 ? red : fg).moveTo(px + dotR, py);
            (sp > 0.68 ? red : fg).arc(px, py, dotR, 0, Math.PI * 2);
          }
        }
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Microfilm Frame Grid — dense archival contact sheet scrolling vertically */
export function drawMicrofilmGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const cols = 6;
  const rows = 5;
  const cw = w / cols;
  const ch = h / rows;
  const pad = Math.max(4, 8 * s);
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = mx + c * cw + pad;
      const y = my + r * ch + pad;
      const rw = cw - pad * 2;
      const rh = ch - pad * 2;
      const sp = specAt(frame, (r * cols + c) / (rows * cols));
      fg.rect(x, y, rw, rh);
      if (sp > 0.58) {
        red.rect(x + 2, y + 2, rw - 4, rh - 4);
      } else {
        const wv = waveAt(frame.leftTime, ((c + r * 0.3 + phase * 0.1) % 1));
        fg.rect(x + 4, y + rh * 0.5, rw - 8, wv * rh * 0.35);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.stroke(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Optical Soundwheel — spinning notched strobe disc inspired by shutter synthesizers */
export function drawStrobeWheel(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.min(w, h) * 0.45 * vectorScale;
  const rings = 7;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rings; r++) {
    const rad0 = maxR * (0.14 + r * 0.12);
    const rad1 = rad0 + maxR * 0.085;
    const notches = 8 + r * 6;
    const sp = specAt(frame, r / rings);
    const rot = phase * (r % 2 === 0 ? 0.55 : -0.45) * (1 + sp * 0.4);
    for (let i = 0; i < notches; i += 2) {
      const a0 = (i / notches) * Math.PI * 2 + rot;
      const a1 = ((i + 1) / notches) * Math.PI * 2 + rot;
      const target = r % 3 === 0 && frame.subPulse > 0.45 ? red : sp > 0.65 ? red : fg;
      target.moveTo(cx + Math.cos(a0) * rad0, cy + Math.sin(a0) * rad0);
      target.arc(cx, cy, rad1, a0, a1);
      target.arc(cx, cy, rad0, a1, a0, true);
      target.closePath();
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}
