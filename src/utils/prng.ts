/**
 * Deterministic Seeded PRNG & Algorithmic Pattern Generators
 * Inspired by canvas-sketch, Turing-Tunes, polyend-tracker-lab, and open-source generative audio libraries.
 */

export function hashSeed(seed: string | number): number {
  const str = String(seed).trim() || 'syntaxstep';
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SeededRNG {
  private state: number;
  public readonly seedValue: number;

  constructor(seed: string | number) {
    this.seedValue = hashSeed(seed);
    this.state = this.seedValue || 0x9e3779b9;
  }

  /** Mulberry32 fast deterministic float in [0, 1) */
  public next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  public int(min: number, maxInclusive: number): number {
    return Math.floor(this.range(min, maxInclusive + 1));
  }

  public chance(probability01: number): boolean {
    return this.next() < probability01;
  }

  public pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }

  /** Fork an independent deterministic stream keyed by label */
  public fork(label: string): SeededRNG {
    return new SeededRNG(`${this.seedValue}:${label}`);
  }
}

/** Deterministic 2D hash returning [0, 1) */
export function seededHash2(x: number, y: number, seedOffset = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seedOffset * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth 2D value noise loop */
export function smoothValueNoise(x: number, y: number, seedOffset = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = seededHash2(ix, iy, seedOffset);
  const b = seededHash2(ix + 1, iy, seedOffset);
  const c = seededHash2(ix, iy + 1, seedOffset);
  const d = seededHash2(ix + 1, iy + 1, seedOffset);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** Generate a readable deterministic seed code such as "SS-4F8A-2C91" */
export function generateSeedCode(): string {
  const chars = '0123456789ABCDEF';
  let a = '';
  let b = '';
  for (let i = 0; i < 4; i++) {
    a += chars[Math.floor(Math.random() * chars.length)];
    b += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SS-${a}-${b}`;
}

/** Elementary 1D Cellular Automata step (supports Rules 30, 90, 110, 184) */
export function evolveCellularRow(current: Uint8Array, rule: number): Uint8Array {
  const n = current.length;
  const next = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const left = current[(i - 1 + n) % n];
    const mid = current[i];
    const right = current[(i + 1) % n];
    const pattern = (left << 2) | (mid << 1) | right;
    next[i] = (rule >> pattern) & 1;
  }
  return next;
}

/** Initialize a deterministic cellular automata row from a SeededRNG */
export function seedCellularRow(width: number, rng: SeededRNG, density = 0.25): Uint8Array {
  const row = new Uint8Array(width);
  for (let i = 0; i < width; i++) {
    row[i] = rng.chance(density) ? 1 : 0;
  }
  // Ensure at least one center seed pixel for clean symmetrical rules (Rule 90 / 110)
  if (width > 4) {
    row[Math.floor(width / 2)] = 1;
  }
  return row;
}
