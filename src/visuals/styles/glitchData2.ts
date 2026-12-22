import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

/** Pixel Sort Columns — vertical brightness-sorted streak columns warped by FFT */
export function drawPixelSortCols(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cols = Math.round(48 + complexity * 48);
  const cw = w / cols;
  const fg = new Path2D();
  const red = new Path2D();
  const stepIdx = Math.floor(phase * 3);

  for (let c = 0; c < cols; c++) {
    const t = c / cols;
    const sp = specAt(frame, t);
    const seed = hash2(c, stepIdx, seedOffset);
    const sortLen = Math.min(h * 0.92, (0.12 + sp * 0.72 + seed * 0.22) * h);
    const anchor = ((seed * 0.7 + frame.subEnergy * 0.25) % 0.6) * h;
    const y0 = my + Math.min(h - sortLen, anchor);
    const bw = Math.max(1, cw - (seed > 0.75 ? 1 : 0));

    // Segmented sorted streaks: solid core + broken trailing pixels
    const coreH = sortLen * (0.48 + sp * 0.34);
    (sp > 0.62 || (seed > 0.9 && frame.clickPulse > 0.2) ? red : fg).rect(mx + c * cw, y0, bw, coreH);
    const tailCount = 5;
    for (let k = 0; k < tailCount; k++) {
      const ty = y0 + coreH + (k / tailCount) * (sortLen - coreH);
      const th = Math.max(1.5, ((tailCount - k) / tailCount) * 14 * s);
      if (ty + th <= my + h) fg.rect(mx + c * cw, ty, bw, th);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Datamosh Macroblocks — shifting codec motion-vector blocks & vector arrows */
export function drawDatamoshBlocks(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cols = Math.round(10 + complexity * 8);
  const rows = Math.round(6 + complexity * 6);
  const cw = w / cols;
  const ch = h / rows;
  const tick = Math.floor(phase * 4);
  const fg = new Path2D();
  const fgStroke = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h1 = hash2(c, r, seedOffset + tick * 0.3);
      const sp = specAt(frame, c / cols);
      const active = h1 + sp * 0.65 > 0.86;
      const sx = mx + c * cw + (h1 - 0.5) * frame.zeroCrossingRate * cw * 1.4;
      const sy = my + r * ch + (sp - 0.3) * frame.bytePulse * ch * 0.8;

      if (active) {
        const target = sp > 0.58 || h1 > 0.92 ? red : fg;
        target.rect(sx + 1, sy + 1, Math.max(2, cw - 2), Math.max(2, ch - 2));
        // Motion vector arrow back to grid origin
        fgStroke.moveTo(mx + (c + 0.5) * cw, my + (r + 0.5) * ch);
        fgStroke.lineTo(sx + cw * 0.5, sy + ch * 0.5);
      } else if (h1 > 0.55) {
        fgStroke.rect(mx + c * cw + 2, my + r * ch + 2, Math.max(2, cw - 4), Math.max(2, ch - 4));
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(fgStroke);
}

/** Static Snow — high-contrast binary RF static field with live sync bands */
export function drawStaticSnow(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const cols = Math.round(52 + complexity * 44);
  const rows = Math.round(30 + complexity * 26);
  const cw = w / cols;
  const ch = h / rows;
  const tick = Math.floor(phase * 18);
  const thresh = 0.72 - frame.highEnergy * 0.28 - frame.noisePulse * 0.2;
  const fg = new Path2D();
  const red = new Path2D();
  const barY = Math.floor(((phase * 0.45) % 1) * rows);

  for (let r = 0; r < rows; r++) {
    const inBar = Math.abs(r - barY) <= 1;
    const sp = specAt(frame, r / rows);
    for (let c = 0; c < cols; c++) {
      const n = hash2(c, r + tick * 7, seedOffset);
      if (inBar) {
        if (n > 0.35) red.rect(mx + c * cw, my + r * ch, cw * 0.92, ch * 0.9);
      } else if (n > thresh - sp * 0.14) {
        (n > 0.965 && frame.highEnergy > 0.35 ? red : fg).rect(
          mx + c * cw,
          my + r * ch,
          cw * 0.92,
          ch * 0.9
        );
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Scan Tear Split — horizontal raster slices displaced around a live audio wave */
export function drawScanTearSplit(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const slices = Math.round(28 + complexity * 24);
  const sh = h / slices;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < slices; i++) {
    const t = i / slices;
    const sp = specAt(frame, t);
    const wv = waveAt(frame.leftTime, t);
    const jitter = (hash2(i, Math.floor(phase * 6), seedOffset) - 0.5) * 2;
    const tear = Math.abs(jitter) > 0.72 || sp > 0.65;
    const shift = (wv * 0.24 + jitter * (0.04 + frame.zeroCrossingRate * 0.22)) * w;
    const segW = w * (0.28 + sp * 0.52);
    const x0 = mx + (w - segW) * 0.5 + shift;
    const y0 = my + i * sh + 1;
    const bh = Math.max(2, sh * (tear ? 0.72 : 0.45));

    (tear ? red : fg).rect(x0, y0, segW, bh);
    // Counter-mirrored stub ticks
    fg.rect(mx + (shift > 0 ? 0 : w - 26 * s), y0, 26 * s, Math.max(1.5, bh * 0.5));
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Block Element Bars — Unicode-style stepped density columns (full/half/quarter) */
export function drawBlockElementBars(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, complexity } = rc;
  const cols = Math.round(24 + complexity * 24);
  const rows = 20;
  const cw = w / cols;
  const rh = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let c = 0; c < cols; c++) {
    const sp = specAt(frame, c / cols);
    const activeRows = Math.round(sp * rows);
    for (let r = 0; r < activeRows; r++) {
      const y = my + h - (r + 1) * rh;
      const topFrac = r === activeRows - 1 ? (sp * rows) % 1 : 1;
      const barH = Math.max(2, rh * (0.35 + 0.5 * topFrac));
      const x = mx + c * cw + 2;
      const bw = Math.max(2, cw - 4);
      if (r >= rows - 3) {
        red.rect(x, y + (rh - barH), bw, barH);
      } else if (r % 2 === 0 || sp > 0.6) {
        fg.rect(x, y + (rh - barH), bw, barH);
      } else {
        // Quarter-split checkerboard cell
        fg.rect(x, y + (rh - barH), bw * 0.48, barH * 0.8);
        fg.rect(x + bw * 0.52, y + (rh - barH) + barH * 0.2, bw * 0.48, barH * 0.8);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** ASCII Density — live glyph density field driven by spectrum & waveform energy */
export function drawAsciiDensity(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s } = rc;
  const glyphs = ' .:-=+*#%@';
  const cellW = Math.max(14, Math.round(20 * s));
  const cellH = Math.max(16, Math.round(24 * s));
  const cols = Math.floor(w / cellW);
  const rows = Math.floor(h / cellH);

  ctx.font = `700 ${Math.max(11, Math.round(15 * s))}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let r = 0; r < rows; r++) {
    const rt = r / Math.max(1, rows - 1);
    const wv = waveAt(frame.leftTime, rt);
    for (let c = 0; c < cols; c++) {
      const ct = c / Math.max(1, cols - 1);
      const sp = specAt(frame, ct);
      const waveDist = Math.abs(rt - (0.5 + wv * 0.32));
      const energy = Math.min(1, Math.max(0, sp * 0.8 + (waveDist < 0.14 ? 0.55 : 0) + Math.sin(ct * 8 + phase * 2 + r * 0.35) * 0.18));
      const gi = Math.floor(energy * (glyphs.length - 1));
      if (gi <= 0) continue;
      ctx.fillStyle = gi >= glyphs.length - 2 ? pal.accent : pal.fg;
      ctx.fillText(glyphs[gi], mx + (c + 0.5) * cellW, my + (r + 0.5) * cellH);
    }
  }
}

/** Memory Heap Blocks — live allocator grid with red freed/fragmented spans */
export function drawMemHeapBlocks(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const rows = Math.round(10 + complexity * 8);
  const rh = h / rows;
  const fg = new Path2D();
  const fgStroke = new Path2D();
  const red = new Path2D();
  const tick = Math.floor(phase * 2.5);

  for (let r = 0; r < rows; r++) {
    let x = mx + 6 * s;
    let blk = 0;
    const rowSp = specAt(frame, r / rows);
    while (x < mx + w - 18 * s) {
      const h1 = hash2(blk, r + tick, seedOffset);
      const bw = Math.min(mx + w - x - 6 * s, (0.04 + h1 * 0.16) * w);
      const pad = Math.max(2, 4 * s);
      const by = my + r * rh + pad;
      const bh = Math.max(4, rh - pad * 2);

      if (h1 > 0.78 && rowSp > 0.25) {
        red.rect(x, by, Math.max(2, bw - pad), bh);
      } else if (h1 > 0.32 - rowSp * 0.25) {
        fg.rect(x, by, Math.max(2, bw - pad), bh);
      } else {
        fgStroke.rect(x, by, Math.max(2, bw - pad), bh);
      }
      x += bw;
      blk++;
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(fgStroke);
}

/** Packet Sniffer — live scrolling network frame rows with CRC flags & headers */
export function drawPacketSniffer(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s } = rc;
  const rows = 18;
  const rh = h / rows;
  const scroll = Math.floor(phase * 6);
  const fg = new Path2D();
  const red = new Path2D();

  ctx.font = `600 ${Math.max(10, Math.round(12 * s))}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  for (let r = 0; r < rows; r++) {
    const id = r + scroll;
    const sp = specAt(frame, (r % rows) / rows);
    const err = hash2(id, 3, seedOffset) > 0.82 || sp > 0.72;
    const y = my + (r + 0.5) * rh;
    const seq = ((id * 4099) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
    const len = Math.round(64 + sp * 1400);
    const flag = err ? 'RST' : sp > 0.42 ? 'PSH' : 'ACK';

    if (err) {
      red.rect(mx + 6 * s, my + r * rh + 3 * s, 4 * s, rh - 6 * s);
    } else {
      fg.rect(mx + 6 * s, my + r * rh + 3 * s, 4 * s, rh - 6 * s);
    }

    ctx.fillStyle = err ? pal.accent : pal.fg;
    ctx.fillText(`0x${seq}  [${flag}]  LEN:${String(len).padStart(4, ' ')}`, mx + 18 * s, y);

    // Payload activity bar on right
    const barX = mx + w * 0.48;
    const barMax = w * 0.48;
    const segs = 12;
    const sw = barMax / segs;
    for (let k = 0; k < segs; k++) {
      const bit = hash2(id, k + 11, seedOffset) < 0.35 + sp * 0.55;
      if (!bit) continue;
      (err && k >= segs - 3 ? red : fg).rect(barX + k * sw, my + r * rh + rh * 0.25, Math.max(2, sw - 3 * s), rh * 0.5);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Chroma Shift Bands — red/white stereo-misaligned bar pairs locked to phase */
export function drawChromaShiftBands(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, pal, s, complexity } = rc;
  const bands = Math.round(14 + complexity * 14);
  const bh = h / bands;
  const shift = (8 + Math.abs(frame.phaseCorrelation) * 18 + frame.subPulse * 34) * s;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < bands; i++) {
    const t = i / bands;
    const sp = specAt(frame, t);
    const barW = Math.max(8 * s, sp * w * 0.82);
    const cx = mx + w * 0.5 - barW * 0.5;
    const y = my + i * bh + bh * 0.2;
    const rh = Math.max(2, bh * 0.56);

    red.rect(cx - shift, y, barW, rh);
    fg.rect(cx + shift * 0.45, y, barW, rh);
  }
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
}

/** Analog Sync Dropout — horizontal sync bar slips & vertical hold blanks */
export function drawAnalogSyncDropout(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s } = rc;
  const fg = new Path2D();
  const red = new Path2D();
  const lines = 64;
  const lh = h / lines;
  const holdY = ((phase * 0.3 + frame.subPulse * 0.15) % 1) * h;

  // Vertical blanking bar
  red.rect(mx, my + holdY - 12 * s, w, 12 * s);
  fg.rect(mx, my + holdY, w, 4 * s);

  for (let i = 0; i < lines; i++) {
    const y = my + i * lh;
    const dist = Math.abs(y - (my + holdY));
    if (dist < 18 * s) continue;
    const sp = specAt(frame, i / lines);
    const drop = hash2(i, Math.floor(phase * 8), seedOffset) > 0.86 - frame.noisePulse * 0.25;
    if (drop) {
      red.rect(mx + hash2(i, 9, seedOffset) * w * 0.5, y, (0.1 + sp * 0.45) * w, Math.max(2, lh * 0.6));
    } else {
      const skew = Math.max(0, 1 - dist / (160 * s)) * 90 * s * Math.sin(phase * 5 + i * 0.4);
      fg.rect(mx + w * 0.08 + skew, y + lh * 0.35, w * 0.84 * (0.25 + sp * 0.75), Math.max(1, lh * 0.24));
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}
