import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

/** Slit Mirror Slice — radial/vertical mirrored slit-scan bands pulsing to stereo */
export function drawSlitMirrorSlice(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity } = rc;
  const slices = Math.round(24 + complexity * 24);
  const half = slices * 0.5;
  const sw = w / slices;
  const cy = my + h * 0.5;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < half; i++) {
    const t = i / half;
    const sp = specAt(frame, t);
    const wv = Math.abs(waveAt(frame.leftTime, t));
    const sliceH = Math.max(6 * s, (sp * 0.68 + wv * 0.32) * h * 0.9);
    const gap = Math.sin(phase * 2 + i * 0.35) * frame.subPulse * 24 * s;
    const xL = mx + (half - 1 - i) * sw;
    const xR = mx + (half + i) * sw;
    const target = sp > 0.6 ? red : fg;
    target.rect(xL + 1, cy - sliceH * 0.5 + gap, Math.max(1, sw - 2), sliceH);
    target.rect(xR + 1, cy - sliceH * 0.5 - gap, Math.max(1, sw - 2), sliceH);
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Stutter Frame Grid — 4x4 strobe contact sheet flashing live beat frames */
export function drawStutterFrameGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, currentStep, phase, seedOffset, pal, s } = rc;
  const cols = 4;
  const rows = 4;
  const cw = w / cols;
  const ch = h / rows;
  const activeIdx = currentStep % (cols * rows);
  const fg = new Path2D();
  const fgStroke = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = mx + c * cw + 6 * s;
      const y = my + r * ch + 6 * s;
      const bw = cw - 12 * s;
      const bh = ch - 12 * s;
      const sp = specAt(frame, idx / 16);
      const isActive = idx === activeIdx;

      fgStroke.rect(x, y, bw, bh);
      if (isActive) {
        red.rect(x + 2, y + 2, bw - 4, bh - 4);
      } else {
        // Mini bar snapshot inside each tile
        const bars = 6;
        const barW = (bw - 12 * s) / bars;
        for (let b = 0; b < bars; b++) {
          const val = Math.min(1, sp * 0.65 + hash2(idx, b + Math.floor(phase * 3), seedOffset) * 0.5);
          const barH = val * (bh - 16 * s);
          (val > 0.8 ? red : fg).rect(x + 6 * s + b * barW, y + bh - 6 * s - barH, Math.max(2, barW - 3 * s), barH);
        }
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke(fgStroke);
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Glitch Crossbars — colliding orthogonal white & red signal bars */
export function drawGlitchCrossbars(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const count = Math.round(10 + complexity * 10);
  const fg = new Path2D();
  const red = new Path2D();
  const tick = Math.floor(phase * 5);

  for (let i = 0; i < count; i++) {
    const sp = specAt(frame, i / count);
    const rx = hash2(i, tick, seedOffset);
    const ry = hash2(tick, i + 17, seedOffset);
    const horiz = i % 2 === 0;
    const thick = Math.max(2, (3 + sp * 26) * s);
    const target = sp > 0.56 || rx > 0.84 ? red : fg;
    if (horiz) {
      target.rect(mx, my + ry * (h - thick), w, thick);
    } else {
      target.rect(mx + rx * (w - thick), my, thick, h);
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Serial Terminal — scrolling hex/telemetry opcode stream with live red cursor */
export function drawSerialTerminal(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, currentStep, phase, seedOffset, pal, s } = rc;
  const ops = ['MOV', 'XOR', 'SHL', 'FFT', 'DMA', 'IRQ', 'JMP', 'ADD', 'SYNC', 'ACK', 'HALT', 'CLK'];
  const rows = 20;
  const rh = h / rows;
  const scroll = Math.floor(phase * 4);
  ctx.font = `600 ${Math.max(10, Math.round(13 * s))}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (let r = 0; r < rows; r++) {
    const id = r + scroll;
    const op = ops[Math.floor(hash2(id, 1, seedOffset) * ops.length)];
    const addr = ((id * 257) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
    const regA = ((Math.round(frame.subEnergy * 255) + id * 13) & 0xff).toString(16).toUpperCase().padStart(2, '0');
    const regB = ((Math.round(frame.midEnergy * 255) + id * 29) & 0xff).toString(16).toUpperCase().padStart(2, '0');
    const sp = specAt(frame, r / rows);
    const isHot = r === rows - 2 || sp > 0.68;

    ctx.fillStyle = isHot ? pal.accent : pal.fg;
    ctx.fillText(
      `>${addr}  ${op.padEnd(4, ' ')}  R0:${regA}  R1:${regB}  S:${String(currentStep).padStart(2, '0')}  ${'|'.repeat(Math.round(sp * 16))}`,
      mx + 20 * s,
      my + (r + 0.5) * rh
    );
  }
  // Blinking terminal cursor
  if (Math.floor(phase * 4) % 2 === 0) {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(mx + w - 34 * s, my + (rows - 2) * rh + 4 * s, 14 * s, rh - 8 * s);
  }
}

/** Binary Clock Wall — towering BCD bit columns encoding beat, step & audio energy */
export function drawBinaryClockWall(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, currentStep, phase, pal, s, complexity } = rc;
  const cols = Math.round(12 + complexity * 8);
  const bits = 8;
  const cw = w / cols;
  const ch = h / bits;
  const fg = new Path2D();
  const fgStroke = new Path2D();
  const red = new Path2D();

  for (let c = 0; c < cols; c++) {
    const sp = specAt(frame, c / cols);
    const val = Math.floor(sp * 255) ^ ((currentStep * 17 + c * 31 + Math.floor(phase * 8)) & 0xff);
    for (let b = 0; b < bits; b++) {
      const on = ((val >> b) & 1) === 1;
      const x = mx + c * cw + 6 * s;
      const y = my + (bits - 1 - b) * ch + 6 * s;
      const bw = Math.max(4, cw - 12 * s);
      const bh = Math.max(4, ch - 12 * s);
      if (on) {
        (b >= bits - 2 || c === currentStep % cols ? red : fg).rect(x, y, bw, bh);
      } else {
        fgStroke.rect(x, y, bw, bh);
      }
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fgStroke);
}

/** Checksum Matrix — XOR parity grid flashing red whenever row/col parity breaks */
export function drawChecksumMatrix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const size = Math.round(12 + complexity * 8);
  const cw = w / (size + 1);
  const ch = h / (size + 1);
  const tick = Math.floor(phase * 5);
  const fg = new Path2D();
  const red = new Path2D();
  const colParity = new Uint8Array(size);

  for (let r = 0; r < size; r++) {
    let rowParity = 0;
    for (let c = 0; c < size; c++) {
      const sp = specAt(frame, (r * size + c) / (size * size));
      const bit = hash2(c + tick, r, seedOffset) + sp * 0.6 > 0.72 ? 1 : 0;
      rowParity ^= bit;
      colParity[c] ^= bit;
      if (bit) {
        fg.rect(mx + c * cw + 3 * s, my + r * ch + 3 * s, Math.max(2, cw - 6 * s), Math.max(2, ch - 6 * s));
      }
    }
    // Rightmost row parity indicator
    (rowParity ? red : fg).rect(mx + size * cw + 3 * s, my + r * ch + 3 * s, Math.max(2, cw - 6 * s), Math.max(2, ch - 6 * s));
  }
  // Bottom column parity rail
  for (let c = 0; c < size; c++) {
    (colParity[c] ? red : fg).rect(mx + c * cw + 3 * s, my + size * ch + 3 * s, Math.max(2, cw - 6 * s), Math.max(2, ch - 6 * s));
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Compression RLE — run-length encoded horizontal strips expanding on peaks */
export function drawCompressionRle(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const rows = Math.round(16 + complexity * 14);
  const rh = h / rows;
  const fg = new Path2D();
  const red = new Path2D();

  for (let r = 0; r < rows; r++) {
    const sp = specAt(frame, r / rows);
    let x = mx;
    let seg = 0;
    let on = (r + Math.floor(phase * 3)) % 2 === 0;
    while (x < mx + w) {
      const span = Math.max(8 * s, (0.02 + hash2(seg, r, seedOffset) * (0.08 + sp * 0.16)) * w);
      const drawW = Math.min(mx + w - x, span);
      if (on) {
        (drawW > w * 0.14 || sp > 0.65 ? red : fg).rect(x, my + r * rh + 2 * s, Math.max(1, drawW - 2 * s), Math.max(2, rh - 4 * s));
      }
      x += span;
      on = !on;
      seg++;
    }
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
}

/** Tape Dropout Stripes — diagonal magnetic oxide dropouts across signal bars */
export function drawDropoutStripes(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity } = rc;
  const stripes = Math.round(28 + complexity * 24);
  const sw = w / stripes;
  const fg = new Path2D();
  const red = new Path2D();
  const shift = (phase * 140) % (sw * 4);

  for (let i = -4; i < stripes + 4; i++) {
    const sp = specAt(frame, Math.abs((i / stripes) % 1));
    const x = mx + i * sw + shift;
    const drop = hash2(i, Math.floor(phase * 4), seedOffset) > 0.84 - frame.noisePulse * 0.2;
    const target = drop ? red : fg;
    const thick = Math.max(2, sw * (0.2 + sp * 0.55));
    target.moveTo(x, my);
    target.lineTo(x + thick, my);
    target.lineTo(x + thick - h * 0.22, my + h);
    target.lineTo(x - h * 0.22, my + h);
    target.closePath();
  }
  ctx.fillStyle = pal.fg;
  ctx.fill(fg);
  ctx.fillStyle = pal.accent;
  ctx.fill(red);
  void s;
}

/** Noise Aperture — jittered concentric square tunnel framed by glitch ticks */
export function drawNoiseAperture(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const layers = 22;
  const maxS = Math.min(w, h) * 0.92;
  const fg = new Path2D();
  const red = new Path2D();

  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const sp = specAt(frame, t);
    const sz = Math.max(12 * s, maxS * (1 - t * 0.88) * (0.92 + sp * 0.14));
    const jx = (hash2(i, Math.floor(phase * 9), seedOffset) - 0.5) * frame.zeroCrossingRate * 38 * s;
    const jy = (hash2(Math.floor(phase * 9), i, seedOffset) - 0.5) * frame.zeroCrossingRate * 38 * s;
    (sp > 0.62 || i === layers - 1 ? red : fg).rect(cx - sz * 0.5 + jx, cy - sz * 0.5 + jy, sz, sz);
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  ctx.stroke(fg);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3.2 * s);
  ctx.stroke(red);
}

/** Error Code Grid — diagnostic hex fault wall with pulsing critical cells */
export function drawErrorCodeGrid(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s } = rc;
  const cols = 6;
  const rows = 8;
  const cw = w / cols;
  const ch = h / rows;
  const codes = ['ERR_01', 'SYNC_X', 'OVR_9F', 'CRC_FF', 'DROP_4', 'CLK_HI', 'NO_SIG', 'BUS_0D'];
  const tick = Math.floor(phase * 3);

  ctx.font = `700 ${Math.max(11, Math.round(14 * s))}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sp = specAt(frame, (r * cols + c) / (cols * rows));
      const h1 = hash2(c, r + tick, seedOffset);
      const hot = sp > 0.58 || h1 > 0.86;
      const x = mx + c * cw + 6 * s;
      const y = my + r * ch + 6 * s;
      const bw = cw - 12 * s;
      const bh = ch - 12 * s;
      const label = codes[Math.floor(h1 * codes.length)];

      if (hot) {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(x, y, bw, bh);
        ctx.fillStyle = pal.bg;
        ctx.fillText(label, x + bw * 0.5, y + bh * 0.5);
      } else {
        ctx.strokeStyle = pal.fg;
        ctx.lineWidth = Math.max(1, 1.4 * s);
        ctx.strokeRect(x, y, bw, bh);
        ctx.fillStyle = pal.fg;
        ctx.fillText(label, x + bw * 0.5, y + bh * 0.5);
      }
    }
  }
}
