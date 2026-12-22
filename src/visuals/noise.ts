import { SeededRNG } from '../utils/prng';
import { BarcodeSlice, NOISE_LUT_H, NOISE_LUT_W } from './types';

/** Precompute smooth periodic 2D noise LUT once per seed for 4K 60fps performance */
export function buildNoiseLut(rng: SeededRNG): Float32Array {
  const lut = new Float32Array(NOISE_LUT_W * NOISE_LUT_H);
  const raw = new Float32Array(NOISE_LUT_W * NOISE_LUT_H);
  for (let i = 0; i < raw.length; i++) {
    raw[i] = rng.next();
  }
  for (let y = 0; y < NOISE_LUT_H; y++) {
    const row = y * NOISE_LUT_W;
    for (let x = 0; x < NOISE_LUT_W; x++) {
      const a = raw[row + ((x - 1 + NOISE_LUT_W) & (NOISE_LUT_W - 1))];
      const b = raw[row + x];
      const c = raw[row + ((x + 1) & (NOISE_LUT_W - 1))];
      lut[row + x] = (a + b * 2 + c) * 0.25;
    }
  }
  return lut;
}

export function sampleNoiseLut(lut: Float32Array, x: number, row: number): number {
  const wrapped = ((x % NOISE_LUT_W) + NOISE_LUT_W) % NOISE_LUT_W;
  const i0 = wrapped | 0;
  const i1 = (i0 + 1) & (NOISE_LUT_W - 1);
  const f = wrapped - i0;
  const base = (row & (NOISE_LUT_H - 1)) * NOISE_LUT_W;
  return lut[base + i0] + (lut[base + i1] - lut[base + i0]) * f;
}

export function generateBarcodeSlices(rng: SeededRNG): BarcodeSlice[] {
  const slices: BarcodeSlice[] = [];
  let cursor = 0;
  let i = 0;
  while (cursor < 0.999 && i < 56) {
    const tier: 'sub' | 'mid' | 'high' =
      cursor < 0.22 || cursor > 0.78
        ? rng.chance(0.55)
          ? 'sub'
          : 'mid'
        : rng.chance(0.55)
        ? 'high'
        : 'mid';

    const baseH =
      tier === 'sub'
        ? 0.036 + rng.next() * 0.068
        : tier === 'mid'
        ? 0.02 + rng.next() * 0.046
        : 0.011 + rng.next() * 0.024;

    const clampedH = Math.min(baseH, 1 - cursor);
    const bandBin =
      tier === 'sub'
        ? rng.int(1, 14)
        : tier === 'mid'
        ? rng.int(15, 72)
        : rng.int(73, 195);

    const subColumns: 1 | 2 | 3 | 4 =
      tier === 'high'
        ? rng.pick([2, 3, 4])
        : tier === 'mid'
        ? rng.pick([1, 2, 3])
        : rng.pick([1, 1, 2]);

    slices.push({
      yFrac: cursor,
      hFrac: clampedH,
      speed: (rng.next() > 0.5 ? 1 : -1) * (2.5 + rng.next() * 14),
      scaleX:
        tier === 'high'
          ? 42 + rng.next() * 96
          : tier === 'mid'
          ? 24 + rng.next() * 52
          : 10 + rng.next() * 24,
      seedRow: i % NOISE_LUT_H,
      threshold: tier === 'sub' ? 0.5 : tier === 'mid' ? 0.45 : 0.4,
      bandBin,
      tier,
      subColumns,
      invertBias: rng.next(),
    });
    cursor += clampedH;
    i++;
  }
  return slices;
}
