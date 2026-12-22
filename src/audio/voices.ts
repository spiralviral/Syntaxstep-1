import { ChannelId, StudioPatch } from '../types';
import { SeededRNG } from '../utils/prng';
import { makeDriveCurve, makeWavefolderCurve } from './dsp';

export interface VoiceContext {
  ctx: AudioContext;
  dest: AudioNode;
  limiter: AudioNode;
  patch: StudioPatch;
  rng: SeededRNG;
  impulseBuffer: AudioBuffer | null;
  whiteBuffer: AudioBuffer | null;
  pinkBuffer: AudioBuffer | null;
  modActive: boolean;
  modX: number;
  modY: number;
  nextTonePan: () => number;
  getBytebeatBuffer: (formula: number, clockHz: number, bits: number) => AudioBuffer | null;
  onPulse: (channel: ChannelId, time: number, amount: number, ratio?: number) => void;
}

export function triggerSub(vc: VoiceContext, time: number, velocity: number, ratioIndex = 0): void {
  const { ctx, dest, patch } = vc;
  const p = patch.synth.sub;
  const decaySec = Math.max(0.03, p.decayMs / 1000);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  const subRatio =
    ratioIndex > 0 ? patch.intervalRatios[ratioIndex % patch.intervalRatios.length] : 1;
  const targetFreq = Math.max(
    28,
    Math.min(180, p.freqHz * (ratioIndex > 0 ? Math.min(1.5, subRatio) : 1))
  );
  const startFreq = targetFreq + p.pitchDropHz * (vc.modActive ? 0.5 + vc.modY : 1);

  osc.frequency.setValueAtTime(startFreq, time);
  osc.frequency.exponentialRampToValueAtTime(Math.max(24, targetFreq), time + 0.038);

  const gain = ctx.createGain();
  const peak = velocity * p.level * 0.7;
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

  if (p.drive > 0.04) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDriveCurve(p.drive);
    osc.connect(shaper);
    shaper.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(dest);

  osc.start(time);
  osc.stop(time + decaySec + 0.02);
  vc.onPulse('sub', time, velocity);
}

export function triggerClick(vc: VoiceContext, time: number, velocity: number): void {
  const { ctx, dest, patch, impulseBuffer, rng } = vc;
  if (!impulseBuffer) return;
  const p = patch.synth.click;
  const decaySec = Math.max(0.005, p.decayMs / 1000);

  const src = ctx.createBufferSource();
  src.buffer = impulseBuffer;

  const bpf = ctx.createBiquadFilter();
  bpf.type = 'bandpass';
  const modFreqFactor = vc.modActive ? 0.45 + vc.modX * 1.6 : 1;
  bpf.frequency.setValueAtTime(
    Math.max(300, Math.min(14000, p.freqHz * modFreqFactor)),
    time
  );
  bpf.Q.value = Math.max(1, p.q);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(velocity * p.level * 0.88, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

  const panner = ctx.createStereoPanner();
  panner.pan.value = (rng.next() * 2 - 1) * 0.55;

  if (p.fold > 0.05) {
    const folder = ctx.createWaveShaper();
    folder.curve = makeWavefolderCurve(p.fold);
    src.connect(bpf);
    bpf.connect(folder);
    folder.connect(gain);
  } else {
    src.connect(bpf);
    bpf.connect(gain);
  }
  gain.connect(panner);
  panner.connect(dest);

  src.start(time);
  src.stop(time + decaySec + 0.02);
  vc.onPulse('click', time, velocity);
}

export function triggerTone(
  vc: VoiceContext,
  time: number,
  velocity: number,
  ratioIndex = 0
): void {
  const { ctx, dest, patch } = vc;
  const p = patch.synth.tone;
  const ratios = patch.intervalRatios;
  const ratio = ratios[ratioIndex % ratios.length] || 1;
  const modPitch = vc.modActive ? 0.65 + (1 - vc.modY) * 0.9 : 1;
  const freq = Math.max(180, Math.min(13500, p.baseFreqHz * ratio * modPitch));
  const gateSec = Math.max(0.012, p.gateMs / 1000);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);

  const oscSide = ctx.createOscillator();
  oscSide.type = 'sine';
  oscSide.frequency.setValueAtTime(
    freq * (patch.visual.mode === 'vector' ? 1.5 : 1.003),
    time
  );

  let modOsc: OscillatorNode | null = null;
  if (p.fmIndex > 0.01) {
    modOsc = ctx.createOscillator();
    const modGain = ctx.createGain();
    modOsc.type = 'sine';
    modOsc.frequency.setValueAtTime(freq * 1.5, time);
    modGain.gain.setValueAtTime(freq * p.fmIndex * 0.65, time);
    modOsc.connect(modGain);
    modGain.connect(osc.frequency);
  }

  const gain = ctx.createGain();
  const gainSide = ctx.createGain();
  const psychoAtten = freq > 7000 ? 0.52 : freq > 3500 ? 0.72 : 1.0;
  const peak = velocity * p.level * 0.34 * psychoAtten;

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.002);
  gain.gain.setValueAtTime(peak, time + gateSec * 0.72);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + gateSec);

  gainSide.gain.setValueAtTime(0.0001, time);
  gainSide.gain.linearRampToValueAtTime(peak * p.panSpread * 0.68, time + 0.002);
  gainSide.gain.exponentialRampToValueAtTime(0.0001, time + gateSec);

  const panToggle = vc.nextTonePan();
  const panL = ctx.createStereoPanner();
  const panR = ctx.createStereoPanner();
  panL.pan.value = panToggle * p.panSpread * 0.85;
  panR.pan.value = -panToggle * p.panSpread * 0.85;

  osc.connect(gain);
  gain.connect(panL);
  panL.connect(dest);

  oscSide.connect(gainSide);
  gainSide.connect(panR);
  panR.connect(dest);

  osc.start(time);
  oscSide.start(time);
  osc.stop(time + gateSec + 0.02);
  oscSide.stop(time + gateSec + 0.02);
  if (modOsc) {
    modOsc.start(time);
    modOsc.stop(time + gateSec + 0.02);
  }

  vc.onPulse('tone', time, velocity, ratio);
}

export function triggerNoise(vc: VoiceContext, time: number, velocity: number): void {
  const { ctx, dest, patch, pinkBuffer, whiteBuffer, rng } = vc;
  const p = patch.synth.noise;
  const buf = p.color === 'pink' ? pinkBuffer : whiteBuffer;
  if (!buf) return;

  const decaySec = Math.max(0.01, p.decayMs / 1000);
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  const modCut = vc.modActive ? 0.35 + vc.modX * 1.9 : 1;
  filter.frequency.setValueAtTime(
    Math.max(400, Math.min(14000, p.filterFreqHz * modCut)),
    time
  );
  filter.Q.value = Math.max(0.6, p.filterQ);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(velocity * p.level * 0.56, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);

  if (p.fold > 0.05) {
    const folder = ctx.createWaveShaper();
    folder.curve = makeWavefolderCurve(p.fold);
    src.connect(filter);
    filter.connect(folder);
    folder.connect(gain);
  } else {
    src.connect(filter);
    filter.connect(gain);
  }
  gain.connect(dest);

  src.start(time, rng.next() * 1.2, decaySec + 0.04);
  vc.onPulse('noise', time, velocity);
}

/** Granular Micro-Cloud inspired by zya/granular & philippfromme/granular-js */
export function triggerGrain(
  vc: VoiceContext,
  time: number,
  velocity: number,
  ratioIndex = 0
): void {
  const { ctx, dest, patch, rng } = vc;
  const p = patch.synth.grain;
  const count = Math.max(1, Math.min(6, Math.round(p.density)));
  const grainSec = Math.max(0.008, p.grainMs / 1000);
  const ratios = patch.intervalRatios;
  const baseRatio = ratios[ratioIndex % ratios.length] || 1;

  for (let i = 0; i < count; i++) {
    const gTime = time + i * grainSec * 0.42 + rng.next() * 0.015;
    const osc = ctx.createOscillator();
    osc.type = i % 2 === 0 ? 'sine' : 'triangle';
    const scatter = 1 + (rng.next() * 2 - 1) * p.spread * 0.35;
    const freq = Math.max(220, Math.min(12000, p.baseFreqHz * baseRatio * scatter));
    osc.frequency.setValueAtTime(freq, gTime);

    const env = ctx.createGain();
    const gPeak = (velocity * p.level * 0.3) / Math.sqrt(count);
    env.gain.setValueAtTime(0.0001, gTime);
    env.gain.linearRampToValueAtTime(gPeak, gTime + grainSec * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, gTime + grainSec);

    const pan = ctx.createStereoPanner();
    pan.pan.value = (rng.next() * 2 - 1) * p.spread;

    osc.connect(env);
    env.connect(pan);
    pan.connect(dest);

    osc.start(gTime);
    osc.stop(gTime + grainSec + 0.01);
  }

  vc.onPulse('grain', time, velocity);
}

/** Raw 8-bit Bytebeat glitch burst inspired by polyend-tracker-lab */
export function triggerBytebeat(vc: VoiceContext, time: number, velocity: number): void {
  const { ctx, dest, patch, rng } = vc;
  const p = patch.synth.byte;
  const buf = vc.getBytebeatBuffer(p.formula, p.clockHz, p.bits);
  if (!buf) return;

  const durSec = Math.max(0.01, Math.min(0.24, p.durationMs / 1000));
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const hpf = ctx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = 380;

  const env = ctx.createGain();
  const peak = velocity * p.level * 0.36;
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(peak, time + 0.002);
  env.gain.setValueAtTime(peak * 0.85, time + durSec * 0.78);
  env.gain.exponentialRampToValueAtTime(0.0001, time + durSec);

  const pan = ctx.createStereoPanner();
  pan.pan.value = (rng.next() * 2 - 1) * 0.72;

  src.connect(hpf);
  hpf.connect(env);
  env.connect(pan);
  pan.connect(dest);

  const offset = rng.next() * Math.max(0.01, buf.duration - durSec - 0.02);
  src.start(time, offset, durSec + 0.01);
  vc.onPulse('byte', time, velocity);
}

export function triggerMicroDust(vc: VoiceContext, time: number, level: number): void {
  const { ctx, limiter, pinkBuffer, rng } = vc;
  if (!pinkBuffer) return;

  const src = ctx.createBufferSource();
  src.buffer = pinkBuffer;

  const bpf = ctx.createBiquadFilter();
  bpf.type = 'bandpass';
  bpf.frequency.value = 1800 + rng.next() * 9000;
  bpf.Q.value = 14 + rng.next() * 12;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(level * 0.25, time + 0.001);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.012);

  const pan = ctx.createStereoPanner();
  pan.pan.value = rng.next() * 2 - 1;

  src.connect(bpf);
  bpf.connect(gain);
  gain.connect(pan);
  pan.connect(limiter);

  src.start(time, rng.next() * 1.5, 0.025);
}
