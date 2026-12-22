import { ChannelId, ExportSettings, StepCell, StudioPatch } from '../types';
import { SeededRNG } from '../utils/prng';

export const STEP_COUNT_MAX = 32;

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  resolution: '1080p',
  aspectRatio: '16:9',
  fps: 60,
  durationSec: 15,
  showFrameOverlay: true,
};

export const INTERVAL_PRESETS: { label: string; ratios: number[] }[] = [
  { label: 'Just Harmonic', ratios: [1, 1.125, 1.25, 1.5, 1.75, 2, 2.25, 2.5] },
  { label: 'Cyclo Pure', ratios: [1, 1.5, 2, 3, 4, 1.333, 2.5, 0.75] },
  { label: 'Syntaxstep', ratios: [1, 1.0417, 1.1875, 1.375, 1.625, 2.0833, 2.75, 3.125] },
  { label: 'Binary Test', ratios: [0.5, 1, 1.5, 2, 2.5, 3, 4, 5] },
  { label: 'Lissajous 3:2', ratios: [1, 1.5, 1.333, 2, 2.667, 3, 1.2, 1.8] },
];

export const BYTEBEAT_FORMULAS: { id: 0 | 1 | 2 | 3; label: string; expr: string }[] = [
  { id: 0, label: 'Data Mask', expr: 't * (t >> 5 | t >> 8)' },
  { id: 1, label: 'Matrix XOR', expr: '(t >> 6 | t) * (t >> 9)' },
  { id: 2, label: 'Helix Shift', expr: '(t * (t >> 8 & t >> 4)) ^ (t >> 3)' },
  { id: 3, label: 'Pulse Gate', expr: '(t & t >> 8) * (t >> 4 | t >> 7)' },
];

export const CHANNEL_META: Record<
  ChannelId,
  { name: string; shortName: string; role: string }
> = {
  sub: { name: 'Sub Pulse', shortName: 'SUB', role: 'Pure sine low-end anchor' },
  click: { name: 'Click Impulse', shortName: 'CLK', role: 'Bandpass micro-click & fold' },
  tone: { name: 'High Tone', shortName: 'TON', role: 'Stereo harmonic sine / FM blip' },
  noise: { name: 'Noise Burst', shortName: 'NSE', role: 'Filtered white/pink data burst' },
  grain: { name: 'Grain Cloud', shortName: 'GRN', role: 'Windowed microsound grain cluster' },
  byte: { name: 'Bytebeat', shortName: 'BYT', role: '8-bit algorithmic data burst' },
};

export const ALL_CHANNELS: ChannelId[] = ['sub', 'click', 'tone', 'noise', 'grain', 'byte'];

export function createEmptySteps(length = STEP_COUNT_MAX): StepCell[] {
  return Array.from({ length }, () => ({
    active: false,
    velocity: 0.85,
    ratchet: 1 as const,
    ratioIndex: 0,
  }));
}

export function clonePatch(patch: StudioPatch): StudioPatch {
  return JSON.parse(JSON.stringify(patch)) as StudioPatch;
}

export function buildPattern(
  spec: Array<[step: number, velocity?: number, ratchet?: 1 | 2 | 3 | 4, ratioIndex?: number]>
): StepCell[] {
  const arr = createEmptySteps(STEP_COUNT_MAX);
  for (const [step, velocity = 0.88, ratchet = 1, ratioIndex = 0] of spec) {
    if (step >= 0 && step < STEP_COUNT_MAX) {
      arr[step] = { active: true, velocity, ratchet, ratioIndex };
    }
  }
  return arr;
}

export function generateEuclideanPattern(
  steps: number,
  pulses: number,
  rotation = 0,
  baseVelocity = 0.88
): StepCell[] {
  const result = createEmptySteps(STEP_COUNT_MAX);
  const clampedPulses = Math.max(0, Math.min(steps, pulses));
  if (clampedPulses === 0) return result;

  for (let i = 0; i < steps; i++) {
    const idx = (i + rotation + steps * 4) % steps;
    const isHit =
      Math.floor(((i + 1) * clampedPulses) / steps) >
      Math.floor((i * clampedPulses) / steps);
    if (isHit) {
      result[idx] = {
        active: true,
        velocity: i % 4 === 0 ? Math.min(1, baseVelocity + 0.1) : baseVelocity * 0.82,
        ratchet: 1,
        ratioIndex: i % 8,
      };
    }
  }
  return result;
}

/**
 * Deterministic seeded composition generator:
 * Produces reproducible rhythmic matrices, ratchets, interval ratios, bytebeat formulas,
 * and cellular rules from any string seed.
 */
export function generateSeededPatterns(
  seed: string,
  stepCount: 16 | 32,
  ratioCount = 8
): Record<ChannelId, StepCell[]> {
  const rng = new SeededRNG(seed).fork('pattern');

  const sub = generateEuclideanPattern(
    stepCount,
    stepCount === 32 ? rng.int(5, 9) : rng.int(3, 5),
    rng.int(0, 3) * 2,
    0.94
  );
  const click = generateEuclideanPattern(
    stepCount,
    stepCount === 32 ? rng.int(10, 19) : rng.int(6, 11),
    rng.int(0, 7),
    0.82
  );
  const tone = generateEuclideanPattern(
    stepCount,
    stepCount === 32 ? rng.int(6, 13) : rng.int(4, 7),
    rng.int(0, 7),
    0.78
  );
  const noise = generateEuclideanPattern(
    stepCount,
    stepCount === 32 ? rng.int(4, 9) : rng.int(2, 5),
    rng.int(0, 7),
    0.76
  );
  const grain = generateEuclideanPattern(
    stepCount,
    stepCount === 32 ? rng.int(4, 10) : rng.int(2, 6),
    rng.int(0, 7),
    0.68
  );
  const byte = generateEuclideanPattern(
    stepCount,
    stepCount === 32 ? rng.int(2, 6) : rng.int(1, 3),
    rng.int(0, stepCount - 1),
    0.72
  );

  for (let i = 0; i < stepCount; i++) {
    if (click[i].active && rng.chance(0.36)) {
      click[i].ratchet = rng.chance(0.6) ? 2 : rng.chance(0.6) ? 3 : 4;
    }
    if (tone[i].active) {
      tone[i].ratioIndex = rng.int(0, ratioCount - 1);
      if (rng.chance(0.22)) tone[i].ratchet = 2;
    }
    if (grain[i].active) {
      grain[i].ratioIndex = rng.int(0, ratioCount - 1);
      grain[i].velocity = rng.range(0.45, 0.9);
    }
    if (noise[i].active && rng.chance(0.28)) {
      noise[i].ratchet = rng.chance(0.7) ? 2 : 3;
    }
    if (byte[i].active && rng.chance(0.35)) {
      byte[i].ratchet = 2;
    }
  }

  return { sub, click, tone, noise, grain, byte };
}

export function applySeedToPatch(
  base: StudioPatch,
  newSeed: string,
  lockBpm = false
): StudioPatch {
  const rng = new SeededRNG(newSeed).fork('synthesis');
  const ratioPreset = rng.pick(INTERVAL_PRESETS);
  const patterns = generateSeededPatterns(newSeed, base.stepCount, ratioPreset.ratios.length);
  const automataRules: Array<30 | 90 | 110 | 184> = [30, 90, 110, 184];

  return {
    ...clonePatch(base),
    seed: newSeed,
    bpm: lockBpm ? base.bpm : rng.int(108, 156),
    intervalRatios: [...ratioPreset.ratios],
    patterns,
    synth: {
      ...base.synth,
      sub: {
        ...base.synth.sub,
        freqHz: rng.int(40, 64),
        pitchDropHz: rng.int(18, 78),
        decayMs: rng.int(110, 260),
      },
      click: {
        ...base.synth.click,
        freqHz: Math.round(rng.range(2200, 6800) / 50) * 50,
        q: Math.round(rng.range(6, 16) * 2) / 2,
        fold: Math.round(rng.range(0.2, 0.8) * 100) / 100,
      },
      tone: {
        ...base.synth.tone,
        baseFreqHz: Math.round(rng.range(1200, 5600) / 20) * 20,
        gateMs: rng.int(24, 140),
        fmIndex: Math.round(rng.range(0, 0.32) * 100) / 100,
      },
      noise: {
        ...base.synth.noise,
        color: rng.chance(0.55) ? 'pink' : 'white',
        filterFreqHz: Math.round(rng.range(2800, 9200) / 50) * 50,
        fold: Math.round(rng.range(0.2, 0.72) * 100) / 100,
      },
      grain: {
        ...base.synth.grain,
        baseFreqHz: Math.round(rng.range(800, 3800) / 20) * 20,
        grainMs: rng.int(14, 58),
        density: rng.int(2, 5),
      },
      byte: {
        ...base.synth.byte,
        formula: rng.int(0, 3) as 0 | 1 | 2 | 3,
        clockHz: Math.round(rng.range(4000, 12000) / 100) * 100,
        bits: rng.int(4, 8),
      },
      fx: {
        ...base.synth.fx,
        delayMs: Math.round(rng.range(42, 168)),
        delayMix: Math.round(rng.range(0.08, 0.32) * 100) / 100,
      },
    },
    visual: {
      ...base.visual,
      automataRule: rng.pick(automataRules),
      barcodeDensity: Math.round(rng.range(0.45, 0.92) * 100) / 100,
    },
  };
}
