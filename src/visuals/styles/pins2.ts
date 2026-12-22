import { StyleRenderCtx, hash2 } from './types';

const TAU = Math.PI * 2;

/** Pins tear off the board, swarm, and slam back into a figure on each downbeat */
export function drawPinExodus(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, beat, pal, phase } = rc;
  const u = Math.min(w, h);
  const t = Math.min(1, (beat.beatInBar + beat.phase) / 4);
  // 0 = locked into the figure, 1 = fully airborne
  const free = Math.sin(Math.PI * t) ** 1.4;
  const fig = (beat.bar + (t > 0.5 ? 1 : 0)) % 3;
  const step = u / 46;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.lineCap = 'round';
  let i = 0;
  for (let y = step / 2; y < h; y += step)
    for (let x = step / 2; x < w; x += step, i++) {
      const dx = (x - w / 2) / u, dy = (y - h / 2) / u, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const lit = fig === 0 ? Math.abs(r - 0.3) < 0.07 || r < 0.1 : fig === 1 ? r < 0.42 && Math.floor(a * 6 / TAU + r * 7 + 9) % 2 === 0 : Math.abs(Math.abs(dx) + Math.abs(dy) - 0.36) < 0.08;
      const swirl = a + r * 9 - phase * 2 + hash2(i, 1, 3) * 1.5;
      const far = free * (0.08 + hash2(i, 2, 3) * 0.3) * u;
      const px = mx + x + Math.cos(swirl) * far, py = my + y + Math.sin(swirl) * far;
      // Airborne pins stretch along their flight; landed pins stand as heads
      const len = step * (0.05 + free * 1.8), head = step * (lit ? 0.42 : 0.13) * (1 - free * 0.6);
      ctx.strokeStyle = ctx.fillStyle = lit && hash2(i, 4, 3) > 0.7 ? pal.accent : pal.fgHigh;
      ctx.lineWidth = step * 0.12;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.sin(swirl) * len, py + Math.cos(swirl) * len);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, head, 0, TAU);
      ctx.fill();
    }
  ctx.restore();
}

/** A tumbling 3D knot pushes through the board from behind */
export function drawPinCast(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, beat, pal, phase, frame } = rc;
  const u = Math.min(w, h), step = u / 62;
  const cols = Math.ceil(w / step), rows = Math.ceil(h / step);
  const z = new Float32Array(cols * rows);
  const ax = phase * 0.6, ay = phase * 0.9;
  const loops = 2 + (Math.floor(beat.bar / 4) % 3);
  const size = u * (0.27 + Math.pow(1 - beat.phase, 3) * 0.05);
  const thick = Math.round(3 + frame.subEnergy * 3);
  for (let n = 0; n < 700; n++) {
    const a = (n / 700) * TAU, r = 1 + 0.42 * Math.cos((loops + 1) * a);
    const x = r * Math.cos(2 * a), y = r * Math.sin(2 * a), d = 0.55 * Math.sin((loops + 1) * a);
    const y1 = y * Math.cos(ax) - d * Math.sin(ax), d1 = y * Math.sin(ax) + d * Math.cos(ax);
    const x2 = x * Math.cos(ay) - d1 * Math.sin(ay), d2 = x * Math.sin(ay) + d1 * Math.cos(ay);
    const ci = Math.round((w / 2 + x2 * size) / step), cj = Math.round((h / 2 + y1 * size) / step);
    for (let j = -thick; j <= thick; j++)
      for (let i = -thick; i <= thick; i++) {
        const q = 1 - (i * i + j * j) / (thick * thick), X = ci + i, Y = cj + j;
        if (q <= 0 || X < 0 || Y < 0 || X >= cols || Y >= rows) continue;
        z[Y * cols + X] = Math.max(z[Y * cols + X], (d2 + 1.8) * 0.38 + Math.sqrt(q) * 0.35);
      }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  ctx.lineWidth = Math.max(0.6, step * 0.14);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const v = z[j * cols + i], x = mx + i * step, y = my + j * step;
      // Perspective: raised pins splay away from the centre
      const tx = x + (i / cols - 0.5) * v * step * 6, ty = y + (j / rows - 0.5) * v * step * 6 - v * step * 1.5;
      const colour = v > 1.05 ? pal.accent : pal.fgHigh;
      if (v > 0.05) {
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(tx, ty, step * (0.09 + v * 0.3), 0, TAU);
      ctx.fill();
    }
  ctx.restore();
}
