import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

// Preallocated reusable low-res buffers for genuine error-diffusion & Bayer dithering (zero GC!)
const BAYER_8 = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
];

let ditherBuf = new Float32Array(128 * 72);
let torusZBuf = new Float32Array(128 * 72);
function ensureDitherBuf(len: number): Float32Array {
  if (ditherBuf.length < len) ditherBuf = new Float32Array(len);
  return ditherBuf;
}
function ensureZBuf(len: number): Float32Array {
  if (torusZBuf.length < len) torusZBuf = new Float32Array(len);
  torusZBuf.fill(0, 0, len);
  return torusZBuf;
}

/** 247 — Atkinson 1-bit error diffusion over live stereo interference heightfield */
export function drawAtkinsonWaveField(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, complexity, vectorScale, energyFlux } = rc;
  const cols = Math.round(72 + complexity * 40);
  const rows = Math.max(36, Math.round(cols * (h / Math.max(1, w))));
  const buf = ensureDitherBuf(cols * rows);
  const cw = w / cols;
  const ch = h / rows;
  const freq = 1 / Math.max(0.55, vectorScale);
  const thr = 0.52 - frame.subPulse * 0.14 + frame.highEnergy * 0.08;

  for (let y = 0; y < rows; y++) {
    const ny = ((y / rows) * 2 - 1) * freq;
    for (let x = 0; x < cols; x++) {
      const nx = ((x / cols) * 2 - 1) * freq;
      const d1 = Math.hypot(nx - Math.sin(phase * 0.7 + frame.phaseCorrelation) * 0.48, ny - Math.cos(phase * 0.5) * 0.28);
      const d2 = Math.hypot(nx + Math.cos(phase * 0.6) * 0.48, ny + Math.sin(phase * 0.8 + frame.subEnergy) * 0.28);
      const wv = waveAt(frame.leftTime, x / cols);
      const v =
        0.5 +
        0.3 * Math.sin(d1 * (15 + frame.subEnergy * 14) - phase * 3.5) +
        0.26 * Math.sin(d2 * (13 + frame.midEnergy * 12) - phase * 2.8) +
        wv * (0.28 + frame.clickPulse * 0.18);
      buf[y * cols + x] = v;
    }
  }

  const whiteP = new Path2D();
  const redP = new Path2D();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = y * cols + x;
      const old = buf[idx];
      const quant = old > thr ? 1 : 0;
      const err = (old - quant) * 0.125; // Atkinson distributes 6/8 of error
      if (x + 1 < cols) buf[idx + 1] += err;
      if (x + 2 < cols) buf[idx + 2] += err;
      if (y + 1 < rows) {
        if (x > 0) buf[idx + cols - 1] += err;
        buf[idx + cols] += err;
        if (x + 1 < cols) buf[idx + cols + 1] += err;
      }
      if (y + 2 < rows) buf[idx + cols * 2] += err;

      if (quant === 1) {
        if (old > 0.76 - frame.subPulse * 0.12 && (frame.subPulse > 0.16 || energyFlux > 0.22)) redP.rect(mx + x * cw, my + y * ch, cw + 0.5, ch + 0.5);
        else whiteP.rect(mx + x * cw, my + y * ch, cw + 0.5, ch + 0.5);
      }
    }
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(whiteP);
  ctx.fillStyle = pal.accent;
  ctx.fill(redP);
}

/** 248 — Rotating 3D shaded torus rendered exclusively through Floyd-Steinberg B/W/R dithering */
export function drawFloydSteinbergTorus(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, complexity, vectorScale, energyFlux } = rc;
  const cols = Math.round(76 + complexity * 42);
  const rows = Math.max(40, Math.round(cols * (h / Math.max(1, w))));
  const buf = ensureDitherBuf(cols * rows);
  const cw = w / cols;
  const ch = h / rows;

  const A = phase * 0.65 + frame.tonePulse * 0.35;
  const B = phase * 0.42 + frame.phaseCorrelation * 0.45;
  const cosA = Math.cos(A), sinA = Math.sin(A);
  const cosB = Math.cos(B), sinB = Math.sin(B);
  const R1 = 0.48 + frame.subPulse * 0.18;
  const R2 = 1.2 + energyFlux * 0.14;
  const aspect = (cols / rows) * (ch / cw);
  const scale = Math.min(cols, rows) * (0.37 + frame.subEnergy * 0.1) * vectorScale;

  buf.fill(0, 0, cols * rows);

  // Fast z-buffer-like surface illumination splat into dithering luminance grid
  const zBuf = ensureZBuf(cols * rows);
  const tSteps = 72;
  const pSteps = 34;
  for (let i = 0; i < tSteps; i++) {
    const theta = (i / tSteps) * Math.PI * 2;
    const ct = Math.cos(theta), st = Math.sin(theta);
    const sp = specAt(frame, Math.abs(Math.sin(theta * 2)));
    for (let j = 0; j < pSteps; j++) {
      const phi = (j / pSteps) * Math.PI * 2;
      const cp = Math.cos(phi), sphi = Math.sin(phi);
      const circleX = R2 + (R1 + sp * 0.14) * ct;
      const circleY = (R1 + sp * 0.14) * st;
      const x = circleX * (cosB * cp + sinA * sinB * sphi) - circleY * cosA * sinB;
      const y = circleX * (sinB * cp - sinA * cosB * sphi) + circleY * cosA * cosB;
      const z = 4.2 + cosA * circleX * sphi + circleY * sinA;
      const ooz = 1 / z;
      const px = Math.floor(cols * 0.5 + x * scale * ooz * 2.1 * aspect);
      const py = Math.floor(rows * 0.5 - y * scale * ooz * 2.1);
      if (px < 0 || px >= cols || py < 0 || py >= rows) continue;
      const idx = py * cols + px;
      if (ooz > zBuf[idx]) {
        zBuf[idx] = ooz;
        const lum = Math.max(0.1, cp * ct * sinB - cosA * ct * sphi - sinA * st + cosB * (cosA * st - ct * sinA * sphi));
        buf[idx] = Math.min(1, lum * 0.72 + 0.25);
      }
    }
  }

  const whiteP = new Path2D();
  const redP = new Path2D();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = y * cols + x;
      const old = buf[idx];
      const q = old > 0.48 ? 1 : 0;
      const e = old - q;
      if (x + 1 < cols) buf[idx + 1] += e * 0.4375;
      if (y + 1 < rows) {
        if (x > 0) buf[idx + cols - 1] += e * 0.1875;
        buf[idx + cols] += e * 0.3125;
        if (x + 1 < cols) buf[idx + cols + 1] += e * 0.0625;
      }
      if (q === 1) {
        if (old > 0.82 - frame.subPulse * 0.14) redP.rect(mx + x * cw, my + y * ch, cw + 0.5, ch + 0.5);
        else whiteP.rect(mx + x * cw, my + y * ch, cw + 0.5, ch + 0.5);
      }
    }
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(whiteP);
  ctx.fillStyle = pal.accent;
  ctx.fill(redP);
}

/** 249 — Bayer 8×8 ordered threshold matrix carving live FFT mountain ridges */
export function drawBayerOrderedRelief(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, complexity, vectorScale } = rc;
  const cols = Math.round(78 + complexity * 42);
  const rows = Math.max(42, Math.round(cols * (h / Math.max(1, w))));
  const cw = w / cols;
  const ch = h / rows;
  const freq = 1 / Math.max(0.55, vectorScale);

  const whiteP = new Path2D();
  const redP = new Path2D();
  for (let y = 0; y < rows; y++) {
    const ny = y / rows;
    for (let x = 0; x < cols; x++) {
      const nx = x / cols;
      const sp = specAt(frame, Math.abs(nx - 0.5) * 1.8);
      const ridge =
        0.46 +
        0.26 * Math.sin(nx * 14 * freq + phase * 1.4 + ny * 4 + frame.subPulse * 0.6) +
        0.22 * Math.cos(ny * 10 * freq - phase * 1.1 + frame.phaseCorrelation * 0.5) +
        sp * 0.54 -
        ny * 0.34;
      const threshold = BAYER_8[((y & 7) << 3) | (x & 7)] / 64;
      if (ridge > threshold) {
        if (ridge > 0.78 - frame.subPulse * 0.14 && (y + x) % 2 === 0) redP.rect(mx + x * cw, my + y * ch, cw * 0.96, ch * 0.96);
        else whiteP.rect(mx + x * cw, my + y * ch, cw * 0.96, ch * 0.96);
      }
    }
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(whiteP);
  ctx.fillStyle = pal.accent;
  ctx.fill(redP);
}

/** 250 — Blue-noise void-and-cluster inspired stipple condensing into caustic arcs */
export function drawBlueNoiseCaustics(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity, vectorScale, energyFlux } = rc;
  const count = Math.round(900 + complexity * 900);
  const whiteP = new Path2D();
  const redP = new Path2D();
  const dot = Math.max(1.5, (2.2 + frame.subPulse * 1.4) * s);
  const freq = 1 / Math.max(0.55, vectorScale);

  for (let i = 0; i < count; i++) {
    const u = hash2(i, 1.3, seedOffset);
    const v = hash2(i, 7.9, seedOffset);
    const px = mx + u * w;
    const py = my + v * h;
    const d1 = Math.sin(u * 12 * freq + phase * 1.5 + frame.phaseCorrelation) * Math.cos(v * 9 * freq - phase * 1.2);
    const d2 = Math.sin((u + v) * 14 * freq - phase * 2.1 + frame.subEnergy * 6);
    const caustic = Math.abs(d1 + d2);
    if (caustic < 0.22 + frame.subPulse * 0.28 + frame.clickPulse * 0.14) {
      redP.rect(px, py, dot * 1.45, dot * 1.45);
    } else if (caustic < 0.56 + frame.midEnergy * 0.3 + energyFlux * 0.14) {
      whiteP.rect(px, py, dot, dot);
    }
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(whiteP);
  ctx.fillStyle = pal.accent;
  ctx.fill(redP);
}

/** 251 — Riemersma 1D Hilbert space-filling curve with error-diffusion pulses */
export function drawRiemersmaHilbertDither(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale } = rc;
  const order = 5; // 32x32 = 1024 points
  const N = 1 << order;
  const total = N * N;
  const pad = 24 * s;
  const size = (Math.min(w, h) - pad * 2) * 0.88 * vectorScale;
  const ox = mx + (w - size) * 0.5;
  const oy = my + (h - size) * 0.5;
  const cell = size / N;

  const d2xy = (d: number): [number, number] => {
    let x = 0, y = 0, t = d;
    for (let st = 1; st < N; st <<= 1) {
      const rx = 1 & (t >> 1);
      const ry = 1 & (t ^ rx);
      if (ry === 0) {
        if (rx === 1) { x = st - 1 - x; y = st - 1 - y; }
        const tmp = x; x = y; y = tmp;
      }
      x += st * rx;
      y += st * ry;
      t >>= 2;
    }
    return [x, y];
  };

  let err = 0;
  let px0 = 0, py0 = 0;
  const whiteP = new Path2D();
  const redP = new Path2D();
  for (let i = 0; i < total; i++) {
    const [gx, gy] = d2xy(i);
    const px = ox + (gx + 0.5) * cell;
    const py = oy + (gy + 0.5) * cell;
    const sp = specAt(frame, (i / total) * 0.85);
    const cxH = N * 0.5 + Math.sin(phase * 0.7) * N * 0.16 * frame.phaseCorrelation;
    const cyH = N * 0.5 + Math.cos(phase * 0.5) * N * 0.16;
    const target = 0.3 + 0.46 * Math.sin(Math.hypot(gx - cxH, gy - cyH) * (0.4 + frame.subPulse * 0.18) - phase * 2.4) + sp * 0.55;
    const val = target + err;
    const q = val > 0.62 - frame.bytePulse * 0.15 ? 1 : 0;
    err = (val - q) * 0.68;

    if (i > 0) {
      if (q === 1) {
        redP.moveTo(px0, py0);
        redP.lineTo(px, py);
      } else {
        whiteP.moveTo(px0, py0);
        whiteP.lineTo(px, py);
      }
    }
    px0 = px;
    py0 = py;
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.stroke(whiteP);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2, 3.6 * s);
  ctx.stroke(redP);
}

/** 252 — Stochastic FM halftone vortex compressing inside beat shockwaves */
export function drawStochasticFmVortex(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const maxR = Math.hypot(w, h) * 0.42 * vectorScale;
  const count = Math.round(700 + complexity * 800);
  const golden = 2.399963229728653;

  const whiteP = new Path2D();
  const redP = new Path2D();
  for (let i = 1; i < count; i++) {
    const u = i / count;
    const shock = Math.sin(u * (20 + frame.subPulse * 10) - phase * 4.2 + frame.subEnergy * 6);
    const rr = maxR * Math.pow(u, 0.72 + shock * 0.1);
    const a = i * golden + phase * 0.28 + shock * (0.14 + frame.highEnergy * 0.18) + frame.phaseCorrelation * 0.4;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (x < mx || x > mx + w || y < my || y > my + h) continue;
    const sp = specAt(frame, u * 0.85);
    const rDot = Math.max(1.2, (1.6 + sp * 8 + (shock > 0.55 ? 3 : 0) + frame.subPulse * 2) * s);
    if (shock > 0.58 - frame.subPulse * 0.16 || sp > 0.56) {
      redP.moveTo(x + rDot, y);
      redP.arc(x, y, rDot, 0, Math.PI * 2);
    } else {
      whiteP.moveTo(x + rDot, y);
      whiteP.arc(x, y, rDot, 0, Math.PI * 2);
    }
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(whiteP);
  ctx.fillStyle = pal.accent;
  ctx.fill(redP);
}

/** 253 — Offset-print BWR angled rosette halftone screens */
export function drawClusteredRosettePress(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale, energyFlux } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const step = Math.max(14 * s, (28 - complexity * 10) * s * Math.max(0.6, vectorScale));
  const layers: Array<{ angle: number; col: string; off: number }> = [
    { angle: 0.26 + phase * 0.04 + frame.tonePulse * 0.16, col: pal.fgHigh, off: 0 },
    { angle: -0.26 - phase * 0.03 + frame.phaseCorrelation * 0.22, col: pal.accent, off: 0.5 },
  ];

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  const span = Math.hypot(w, h) * 0.58;
  for (const lay of layers) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(lay.angle);
    const p = new Path2D();
    for (let y = -span; y <= span; y += step) {
      for (let x = -span; x <= span; x += step) {
        const d = Math.hypot(x, y) / span;
        const wave = 0.5 + 0.5 * Math.sin(d * (10 + energyFlux * 8) - phase * 2.2 + lay.off * Math.PI);
        const rDot = step * 0.44 * (0.2 + wave * 0.58 + frame.subPulse * 0.28 + frame.highEnergy * 0.14);
        p.moveTo(x + rDot, y);
        p.arc(x, y, rDot, 0, Math.PI * 2);
      }
    }
    ctx.fillStyle = lay.col;
    ctx.fill(p);
    ctx.restore();
  }
  ctx.restore();
}

/** 254 — Copperplate burin engraving with variable-width waveform-carved lines */
export function drawWoodcutBurinDither(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const rows = Math.round(30 + complexity * 26);
  const cols = 72;
  const stepY = h / rows;
  const freq = 1 / Math.max(0.55, vectorScale);

  for (let r = 0; r < rows; r++) {
    const ny = r / rows;
    const baseY = my + (r + 0.5) * stepY;
    const p = new Path2D();
    const rp = new Path2D();
    for (let c = 0; c < cols; c++) {
      const nx = c / cols;
      const x = mx + nx * w;
      const cw = w / cols + 0.6;
      const d = Math.hypot((nx - 0.5) * 1.4, ny - 0.5) * freq;
      const sp = specAt(frame, Math.abs(nx - 0.5) * 1.7);
      const val =
        0.46 +
        0.34 * Math.cos(d * (12 + frame.subPulse * 4) - phase * 2.4) +
        waveAt(frame.leftTime, nx) * (0.4 + frame.clickPulse * 0.22) +
        sp * 0.36;
      const thick = Math.max(0.8 * s, Math.min(stepY * 0.92, val * stepY * 0.88));
      if (val > 0.76 - frame.subPulse * 0.14 && r % 2 === 0) rp.rect(x, baseY - thick * 0.5, cw, thick);
      else p.rect(x, baseY - thick * 0.5, cw, thick);
    }
    ctx.fillStyle = pal.fgHigh;
    ctx.fill(p);
    ctx.fillStyle = pal.accent;
    ctx.fill(rp);
  }
}

/** 255 — Mezzotint cross-rocked burrs carved open along acoustic shock fronts */
export function drawMezzotintRockerField(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity, vectorScale, energyFlux } = rc;
  const count = Math.round(800 + complexity * 700);
  const len = (9 + frame.midEnergy * 16 + frame.noisePulse * 12) * s * Math.max(0.65, vectorScale);
  const shockR = (((phase * 0.38) + frame.subPulse * 0.28) % 1.15) * Math.hypot(w, h) * 0.55;
  const bandW = (38 + energyFlux * 48) * s;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;

  const whiteP = new Path2D();
  const redP = new Path2D();
  for (let i = 0; i < count; i++) {
    const u = hash2(i, 3.1, seedOffset);
    const v = hash2(i, 9.7, seedOffset);
    const x = mx + u * w;
    const y = my + v * h;
    const dist = Math.hypot(x - cx, y - cy);
    const inRing = Math.abs(dist - shockR) < bandW;
    const a = (i % 2 === 0 ? 0.6 : -0.6) + Math.sin(phase + u * 4 + frame.spectralCentroid * 2) * 0.35;
    const dx = Math.cos(a) * len * (inRing ? 1.9 : 0.68);
    const dy = Math.sin(a) * len * (inRing ? 1.9 : 0.68);
    if (inRing) {
      redP.moveTo(x - dx, y - dy);
      redP.lineTo(x + dx, y + dy);
    } else {
      whiteP.moveTo(x - dx, y - dy);
      whiteP.lineTo(x + dx, y + dy);
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.stroke(whiteP);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.8, (2.6 + frame.subPulse * 1.4) * s);
  ctx.stroke(redP);
}

/** 256 — Dual counter-rotating line screens creating kinetic moiré silhouettes */
export function drawHalftoneMorphMask(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const span = Math.hypot(w, h) * 0.6;
  const pitch = Math.max(7 * s, (15 - complexity * 5) * s * Math.max(0.6, vectorScale));

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();

  const drawScreen = (ang: number, color: string, duty: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = color;
    const p = new Path2D();
    for (let y = -span; y <= span; y += pitch) {
      p.rect(-span, y, span * 2, pitch * duty);
    }
    ctx.fill(p);
    ctx.restore();
  };

  drawScreen(phase * 0.12 + frame.tonePulse * 0.18, pal.fgHigh, 0.3 + frame.subEnergy * 0.16 + frame.subPulse * 0.08);
  drawScreen(-phase * 0.16 + frame.phaseCorrelation * 0.42, pal.accent, 0.24 + frame.highEnergy * 0.18 + frame.clickPulse * 0.1);
  drawScreen(Math.PI * 0.5 + Math.sin(phase * 0.4) * 0.24 + frame.bytePulse * 0.18, pal.bg, 0.22 + frame.midEnergy * 0.12);
  ctx.restore();
}
