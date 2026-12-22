import { SeededRNG } from '../utils/prng';

const wavefolderCache = new Map<number, Float32Array<ArrayBuffer>>();
const driveCache = new Map<number, Float32Array<ArrayBuffer>>();
const bitcrushCache = new Map<number, Float32Array<ArrayBuffer>>();

export function makeWavefolderCurve(fold: number): Float32Array<ArrayBuffer> {
  const key = Math.round(Math.max(0, Math.min(1, fold)) * 50);
  const cached = wavefolderCache.get(key);
  if (cached) return cached;

  const samples = 512;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = 1 + (key / 50) * 9;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.sin(x * k * (Math.PI * 0.5)) * 0.9;
  }
  wavefolderCache.set(key, curve);
  return curve;
}

export function makeDriveCurve(drive: number): Float32Array<ArrayBuffer> {
  const key = Math.round(Math.max(0, Math.min(1, drive)) * 50);
  const cached = driveCache.get(key);
  if (cached) return cached;

  const samples = 256;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = 1 + (key / 50) * 7;
  const norm = Math.tanh(k);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * k) / norm;
  }
  driveCache.set(key, curve);
  return curve;
}

export function makeBitcrushCurve(bits: number): Float32Array<ArrayBuffer> {
  const key = Math.round(Math.max(2, Math.min(16, bits)));
  const cached = bitcrushCache.get(key);
  if (cached) return cached;

  const samples = 512;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  if (key >= 16) {
    for (let i = 0; i < samples; i++) {
      curve[i] = (i * 2) / (samples - 1) - 1;
    }
    bitcrushCache.set(key, curve);
    return curve;
  }
  const levels = Math.pow(2, Math.max(2, Math.min(12, key)));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.round(x * levels) / levels;
  }
  bitcrushCache.set(key, curve);
  return curve;
}

export function evalBytebeat(formula: number, t: number): number {
  switch (formula) {
    case 1:
      return ((t >> 6) | t) * (t >> 9);
    case 2:
      return (t * ((t >> 8) & (t >> 4))) ^ (t >> 3);
    case 3:
      return (t & (t >> 8)) * ((t >> 4) | (t >> 7));
    default:
      return t * ((t >> 5) | (t >> 8));
  }
}

export interface NoiseBuffers {
  white: AudioBuffer;
  pink: AudioBuffer;
  impulse: AudioBuffer;
}

export function buildNoiseBuffers(ctx: AudioContext, seed: string): NoiseBuffers {
  const rng = new SeededRNG(seed).fork('noise-buffers');
  const length = ctx.sampleRate * 2;

  const white = ctx.createBuffer(1, length, ctx.sampleRate);
  const whiteData = white.getChannelData(0);
  for (let i = 0; i < length; i++) {
    whiteData[i] = rng.next() * 2 - 1;
  }

  // Pink noise (Paul Kellet coefficients driven by seeded PRNG)
  const pink = ctx.createBuffer(1, length, ctx.sampleRate);
  const pinkData = pink.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i++) {
    const w = rng.next() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    pinkData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.14;
    b6 = w * 0.115926;
  }

  const impLen = Math.max(32, Math.floor(ctx.sampleRate * 0.004));
  const impulse = ctx.createBuffer(1, impLen, ctx.sampleRate);
  const impData = impulse.getChannelData(0);
  impData[0] = 1.0;
  impData[1] = -0.62;
  for (let i = 2; i < impLen; i++) {
    impData[i] = (rng.next() * 2 - 1) * Math.exp(-i / (impLen * 0.16));
  }

  return { white, pink, impulse };
}

export function buildReverbImpulseBuffer(ctx: AudioContext, seed: string): AudioBuffer {
  const rng = new SeededRNG(seed).fork('reverb-ir');
  const durSec = 1.15;
  const len = Math.floor(ctx.sampleRate * durSec);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 3.2);
      data[i] = (rng.next() * 2 - 1) * env * (i < 80 ? i / 80 : 1);
    }
  }
  return ir;
}

export function buildBytebeatBuffer(
  ctx: AudioContext,
  seed: string,
  formula: number,
  clockHz: number,
  bits: number
): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const mask = (1 << Math.max(2, Math.min(8, bits))) - 1;
  const half = mask * 0.5;
  const seedOffset = new SeededRNG(seed).int(0, 4096);

  for (let i = 0; i < len; i++) {
    const t = Math.floor((i * clockHz) / ctx.sampleRate) + seedOffset;
    const raw = evalBytebeat(formula, t) & mask;
    data[i] = (raw - half) / half;
  }
  return buf;
}
