import { AudioFrameData } from '../types';
import { DustParticle, FractureRay, VisualPalette, XYHistoryFrame } from './types';

export function drawCalibrationGrid(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  w: number,
  h: number,
  frame: AudioFrameData,
  pal: VisualPalette,
  s: number
): void {
  const cols = w > h ? 12 : 8;
  const rows = w > h ? 8 : 12;

  // Surgical crosshair intersections instead of full-grid grey wash
  const tick = Math.max(4, Math.round(6 * s));
  ctx.strokeStyle = frame.subPulse > 0.65 ? pal.accent : pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.beginPath();
  for (let i = 1; i < cols; i++) {
    const x = Math.round(mx + (w / cols) * i) + 0.5;
    for (let j = 1; j < rows; j++) {
      const y = Math.round(my + (h / rows) * j) + 0.5;
      ctx.moveTo(x - tick, y);
      ctx.lineTo(x + tick, y);
      ctx.moveTo(x, y - tick);
      ctx.lineTo(x, y + tick);
    }
  }
  ctx.stroke();

  // Primary axis rules
  const cx = Math.round(mx + w * 0.5) + 0.5;
  const cy = Math.round(my + h * 0.5) + 0.5;
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s * 0.85);
  ctx.beginPath();
  ctx.moveTo(mx, cy);
  ctx.lineTo(mx + w, cy);
  ctx.moveTo(cx, my);
  ctx.lineTo(cx, my + h);
  ctx.stroke();
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: DustParticle[],
  mx: number,
  my: number,
  w: number,
  h: number,
  pal: VisualPalette,
  s: number,
  reducedMotion: boolean,
  dtScale = 1
): void {
  if (particles.length === 0) return;
  const fgPath = new Path2D();
  const redPath = new Path2D();
  let hasRed = false;

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (!reducedMotion && dtScale > 0) {
      p.x += p.vx * dtScale;
      p.y += p.vy * dtScale;
      p.life -= 0.025 * dtScale;
    }
    if (p.life <= 0 || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
      particles.splice(i, 1);
      continue;
    }
    const sz = Math.max(1.5, p.size * p.life * s);
    const px = mx + p.x * w - sz * 0.5;
    const py = my + p.y * h - sz * 0.5;
    if (p.isRed) {
      redPath.rect(px, py, sz, sz);
      hasRed = true;
    } else {
      fgPath.rect(px, py, sz, sz);
    }
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(fgPath);
  if (hasRed) {
    ctx.fillStyle = pal.accent;
    ctx.fill(redPath);
  }
}

export function drawPhaseBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  frame: AudioFrameData,
  pal: VisualPalette,
  s: number
): void {
  const barW = Math.min(w * 0.48, 380 * s);
  const bx = x + (w - barW) * 0.5;
  ctx.fillStyle = pal.fg;
  ctx.fillRect(bx, y, barW, Math.max(1, 2 * s));
  ctx.fillRect(bx + barW * 0.5 - 0.5, y - 4 * s, Math.max(1, s), 10 * s);
  const norm = Math.max(0, Math.min(1, (frame.phaseCorrelation + 1) * 0.5));
  const markerX = bx + norm * barW;
  ctx.fillStyle = frame.phaseCorrelation < 0 ? pal.accent : pal.fg;
  ctx.fillRect(markerX - 3 * s, y - 6 * s, 6 * s, 14 * s);
}

/** Pure black/white/red stereo vectorscope using batched Path2D (zero grey, zero shadowBlur). */
export function drawVectorscope(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  frame: AudioFrameData,
  phase: number,
  rays: FractureRay[],
  xyTrail: XYHistoryFrame[],
  xyTrailCount: number,
  xyTrailHead: number,
  pal: VisualPalette,
  s: number,
  glow: number,
  complexity: number,
  dtScale = 1
): void {
  const breathR = radius * (1 + frame.subPulse * 0.045);

  // Outer & inner calibration rings (solid pure fg)
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, s);
  ctx.beginPath();
  ctx.arc(cx, cy, breathR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = frame.midEnergy > 0.45 ? pal.accent : pal.fg;
  ctx.lineWidth = Math.max(1, s * 0.85);
  ctx.beginPath();
  ctx.arc(cx, cy, breathR * (0.58 + frame.midEnergy * 0.08), 0, Math.PI * 2);
  ctx.stroke();

  // Radial spectrum corona (pure fg + red peaks)
  const coronaCount = Math.round(64 + complexity * 48);
  const fgCorona = new Path2D();
  const redCorona = new Path2D();
  let hasRedCorona = false;
  for (let i = 0; i < coronaCount; i++) {
    const ang = (i / coronaCount) * Math.PI * 2 + phase * 0.08;
    const bin = frame.spectrum[Math.min(255, Math.floor((i / coronaCount) * 180))] / 255;
    if (bin < 0.06) continue;
    const spikeLen = (4 + bin * 68 * (0.7 + complexity * 0.6)) * Math.max(0.8, s);
    const r0 = breathR * 1.04;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    if (bin > 0.66) {
      redCorona.moveTo(cx + cos * r0, cy + sin * r0);
      redCorona.lineTo(cx + cos * (r0 + spikeLen), cy + sin * (r0 + spikeLen));
      hasRedCorona = true;
    } else {
      fgCorona.moveTo(cx + cos * r0, cy + sin * r0);
      fgCorona.lineTo(cx + cos * (r0 + spikeLen), cy + sin * (r0 + spikeLen));
    }
  }
  ctx.lineWidth = Math.max(1, s * 1.1);
  ctx.strokeStyle = pal.fg;
  ctx.stroke(fgCorona);
  if (hasRedCorona) {
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.strokeStyle = pal.accent;
    ctx.stroke(redCorona);
  }

  // Transient fracture rays
  const fgRays = new Path2D();
  const redRays = new Path2D();
  let hasRedRay = false;
  for (let i = rays.length - 1; i >= 0; i--) {
    const ray = rays[i];
    const r0 = breathR * 0.52;
    const r1 = breathR * (0.95 + ray.len * 0.45 * ray.life);
    const cos = Math.cos(ray.angle);
    const sin = Math.sin(ray.angle);
    if (ray.accent) {
      redRays.moveTo(cx + cos * r0, cy + sin * r0);
      redRays.lineTo(cx + cos * r1, cy + sin * r1);
      hasRedRay = true;
    } else {
      fgRays.moveTo(cx + cos * r0, cy + sin * r0);
      fgRays.lineTo(cx + cos * r1, cy + sin * r1);
    }
    ray.life -= 0.068 * dtScale;
    if (ray.life <= 0) rays.splice(i, 1);
  }
  ctx.strokeStyle = pal.fgHigh;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke(fgRays);
  if (hasRedRay) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.stroke(redRays);
  }

  // Degree markers
  ctx.font = `500 ${Math.max(9, Math.round(12 * s))}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = pal.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lOff = 44 * Math.max(0.85, s);
  ctx.fillText('0°', cx + breathR + lOff, cy);
  ctx.fillText('90°', cx, cy + breathR + lOff * 0.82);
  ctx.fillText('180°', cx - breathR - lOff * 1.05, cy);
  ctx.fillText('270°', cx, cy - breathR - lOff * 0.82);

  // Polar waveform ring
  const left = frame.leftTime;
  const right = frame.rightTime;
  const n = left.length;
  const rot = phase * 0.16;

  const polarPath = new Path2D();
  const ringAmp = breathR * (0.44 + frame.subEnergy * 0.34);
  for (let i = 0; i <= n; i += 3) {
    const idx = i % n;
    const theta = (idx / n) * Math.PI * 2 + rot;
    const sample = (left[idx] + right[idx]) * 0.5;
    const r = breathR + sample * ringAmp;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    if (i === 0) polarPath.moveTo(x, y);
    else polarPath.lineTo(x, y);
  }
  polarPath.closePath();

  if (glow > 0.25) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(2, (2.2 + glow * 3.5) * s);
    ctx.stroke(polarPath);
  }
  ctx.strokeStyle = pal.fgHigh;
  ctx.lineWidth = Math.max(1, (1.5 + frame.subPulse * 0.8) * s);
  ctx.stroke(polarPath);

  // Inner stereo-difference point ring
  ctx.fillStyle = frame.tonePulse > 0.38 ? pal.accent : pal.fgHigh;
  const innerR = breathR * 0.62;
  const dotStep = Math.max(6, Math.round(12 - complexity * 5));
  const dotSz = Math.max(1.8, (2.4 + frame.tonePulse * 1.8) * s);
  const dotPath = new Path2D();
  for (let i = 0; i < n; i += dotStep) {
    const theta = (i / n) * Math.PI * 2 - rot * 1.6;
    const diff = left[i] - right[i];
    const r = innerR + diff * breathR * 0.42;
    dotPath.rect(
      cx + Math.cos(theta) * r - dotSz * 0.5,
      cy + Math.sin(theta) * r - dotSz * 0.5,
      dotSz,
      dotSz
    );
  }
  ctx.fill(dotPath);

  // Pre-allocated XY trail history (zero grey: crisp solid alternating red/fg hairlines)
  const xyScale = breathR * (0.88 + frame.midEnergy * 0.14);
  if (xyTrailCount > 1) {
    const len = xyTrail.length;
    ctx.lineWidth = Math.max(1, s * 0.85);
    const trailStart = (xyTrailHead - xyTrailCount + len) % len;
    for (let t = 0; t < xyTrailCount - 1; t++) {
      const hist = xyTrail[(trailStart + t) % len];
      ctx.strokeStyle = t === xyTrailCount - 2 ? pal.accent : pal.fg;
      ctx.beginPath();
      for (let i = 0; i < hist.left.length; i++) {
        const x = cx + hist.left[i] * xyScale;
        const y = cy - hist.right[i] * xyScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // Primary XY Lissajous beam
  const xyPath = new Path2D();
  for (let i = 0; i < n; i += 3) {
    const x = cx + left[i] * xyScale;
    const y = cy - right[i] * xyScale;
    if (i === 0) xyPath.moveTo(x, y);
    else xyPath.lineTo(x, y);
  }
  if (glow > 0.35) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(2, (2 + glow * 2.5) * s);
    ctx.stroke(xyPath);
  }
  ctx.strokeStyle = pal.fgHigh;
  ctx.lineWidth = Math.max(1.2, (1.6 + frame.rmsLevel * 0.8) * s);
  ctx.stroke(xyPath);

  // Crisp vertex dots
  ctx.fillStyle = frame.clickPulse > 0.4 ? pal.accent : pal.fgHigh;
  const vSz = Math.max(2, (3 + frame.clickPulse * 2.5) * s);
  const vPath = new Path2D();
  for (let i = 0; i < n; i += 18) {
    vPath.rect(
      cx + left[i] * xyScale - vSz * 0.5,
      cy - right[i] * xyScale - vSz * 0.5,
      vSz,
      vSz
    );
  }
  ctx.fill(vPath);

  // Center diamond trigger core
  const dSize = (5 + frame.subPulse * 12) * Math.max(0.85, s);
  ctx.fillStyle = frame.subPulse > 0.48 ? pal.accent : pal.fgHigh;
  ctx.beginPath();
  ctx.moveTo(cx, cy - dSize);
  ctx.lineTo(cx + dSize, cy);
  ctx.lineTo(cx, cy + dSize);
  ctx.lineTo(cx - dSize, cy);
  ctx.closePath();
  ctx.fill();
}
