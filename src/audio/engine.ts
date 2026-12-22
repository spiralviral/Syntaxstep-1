import { AudioFrameData, ChannelId, StudioPatch } from '../types';
import { SeededRNG } from '../utils/prng';
import { AnalysisBuffers, PulseState, computeAudioFrame } from './analysis';
import {
  buildBytebeatBuffer,
  buildNoiseBuffers,
  buildReverbImpulseBuffer,
  makeBitcrushCurve,
} from './dsp';
import { MasterAudioGraph, createMasterAudioGraph } from './graph';
import {
  VoiceContext,
  triggerBytebeat,
  triggerClick,
  triggerGrain,
  triggerMicroDust,
  triggerNoise,
  triggerSub,
  triggerTone,
} from './voices';

export class SyntaxstepAudioEngine {
  private ctx: AudioContext | null = null;
  private graph: MasterAudioGraph | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];

  private whiteBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private impulseBuffer: AudioBuffer | null = null;
  private bytebeatCache = new Map<string, AudioBuffer>();

  private patch: StudioPatch;
  private rng: SeededRNG;
  private lastSeed: string;

  private isPlaying = false;
  private trackPlaying = false;
  private currentStep = 0;
  private activeVisualStep = -1;
  private nextNoteTime = 0;
  private timerId: number | null = null;
  private dustTimerId: number | null = null;
  private pendingSteps: Array<{ time: number; step: number }> = [];
  private pendingPulses: Array<{ time: number; ch: ChannelId; amount: number; ratio: number }> = [];
  private cachedVoiceCtx: VoiceContext | null = null;

  private modX = 0.5;
  private modY = 0.5;
  private modActive = false;

  private analysisBuffers: AnalysisBuffers;
  private pulses: PulseState = {
    sub: 0,
    click: 0,
    tone: 0,
    noise: 0,
    grain: 0,
    byte: 0,
    lastRatio: 1,
  };
  private tonePanToggle = 1;
  private lastBitcrush = 16;

  private onStepChange?: (step: number) => void;
  private onRecordingComplete?: (url: string, mimeType: string) => void;
  private onTuringMutate?: (channel: ChannelId, step: number) => void;

  constructor(initialPatch: StudioPatch) {
    this.patch = initialPatch;
    this.lastSeed = initialPatch.seed;
    this.rng = new SeededRNG(initialPatch.seed).fork('audio');
    this.analysisBuffers = {
      leftTime: new Float32Array(new ArrayBuffer(1024 * 4)),
      rightTime: new Float32Array(new ArrayBuffer(1024 * 4)),
      spectrum: new Uint8Array(new ArrayBuffer(256)),
    };
  }

  public setCallbacks(opts: {
    onStepChange?: (step: number) => void;
    onRecordingComplete?: (url: string, mimeType: string) => void;
    onTuringMutate?: (channel: ChannelId, step: number) => void;
  }): void {
    this.onStepChange = opts.onStepChange;
    this.onRecordingComplete = opts.onRecordingComplete;
    this.onTuringMutate = opts.onTuringMutate;
  }

  public getCurrentStep(): number {
    return this.activeVisualStep;
  }

  public getAudioTime(): number {
    return this.ctx?.currentTime ?? 0;
  }

  public setTrackPlaying(active: boolean): void {
    this.trackPlaying = active;
  }

  public getTrackRouting(): { ctx: AudioContext; dest: AudioNode } {
    const ctx = this.ensureContext();
    return { ctx, dest: this.graph!.limiter };
  }

  public injectPulse(ch: ChannelId, amount: number): void {
    const v = Math.min(1, Math.max(0, amount));
    if (v > this.pulses[ch]) this.pulses[ch] = v;
  }

  public resetSeed(seed: string): void {
    this.lastSeed = seed;
    this.rng = new SeededRNG(seed).fork('audio');
    if (this.ctx) {
      const nb = buildNoiseBuffers(this.ctx, seed);
      this.whiteBuffer = nb.white;
      this.pinkBuffer = nb.pink;
      this.impulseBuffer = nb.impulse;
      if (this.graph) {
        this.graph.convolver.buffer = buildReverbImpulseBuffer(this.ctx, seed);
      }
      this.bytebeatCache.clear();
    }
  }

  public updatePatch(patch: StudioPatch): void {
    const seedChanged = patch.seed !== this.lastSeed;
    this.patch = patch;
    if (seedChanged) this.resetSeed(patch.seed);
    this.syncMasterFx();
    this.syncDrone();
  }

  public setPointerMod(active: boolean, x: number, y: number): void {
    this.modActive = active;
    this.modX = Math.max(0, Math.min(1, x));
    this.modY = Math.max(0, Math.min(1, y));
  }

  public getAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.graph?.recordDest.stream ?? null;
  }

  private ensureContext(): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const graph = createMasterAudioGraph(ctx, this.patch);
    this.graph = graph;
    this.lastBitcrush = this.patch.synth.fx.bitcrushBits;

    const nb = buildNoiseBuffers(ctx, this.patch.seed);
    this.whiteBuffer = nb.white;
    this.pinkBuffer = nb.pink;
    this.impulseBuffer = nb.impulse;
    graph.convolver.buffer = buildReverbImpulseBuffer(ctx, this.patch.seed);

    return ctx;
  }

  private getBytebeatBuffer(formula: number, clockHz: number, bits: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const key = `${formula}:${clockHz}:${bits}`;
    const existing = this.bytebeatCache.get(key);
    if (existing) return existing;
    const buf = buildBytebeatBuffer(this.ctx, this.patch.seed, formula, clockHz, bits);
    if (this.bytebeatCache.size > 16) this.bytebeatCache.clear();
    this.bytebeatCache.set(key, buf);
    return buf;
  }

  private syncMasterFx(): void {
    if (!this.ctx || !this.graph) return;
    const now = this.ctx.currentTime;
    const fx = this.patch.synth.fx;
    const g = this.graph;

    g.masterGain.gain.setTargetAtTime(this.patch.masterVolume * 0.84, now, 0.02);
    if (Math.round(fx.bitcrushBits) !== Math.round(this.lastBitcrush)) {
      g.crushNode.curve = makeBitcrushCurve(fx.bitcrushBits);
      this.lastBitcrush = fx.bitcrushBits;
    }
    const dSec = Math.max(0.015, Math.min(0.45, fx.delayMs / 1000));
    g.delayL.delayTime.setTargetAtTime(dSec, now, 0.03);
    g.delayR.delayTime.setTargetAtTime(dSec * 1.333, now, 0.03);
    g.delayFbL.gain.setTargetAtTime(Math.min(0.75, fx.delayFeedback), now, 0.03);
    g.delayFbR.gain.setTargetAtTime(Math.min(0.75, fx.delayFeedback), now, 0.03);
    g.delayWet.gain.setTargetAtTime(fx.delayMix, now, 0.03);
    g.reverbWet.gain.setTargetAtTime(fx.reverbMix, now, 0.03);
  }

  private syncDrone(): void {
    if (!this.ctx || !this.graph) return;
    const now = this.ctx.currentTime;
    const { enabled, freqHz, detuneHz, level } = this.patch.synth.drone;
    const target = this.isPlaying && enabled ? level * 0.16 : 0;
    this.graph.droneGain.gain.setTargetAtTime(target, now, 0.08);
    this.graph.droneOscL.frequency.setTargetAtTime(Math.max(24, freqHz), now, 0.04);
    this.graph.droneOscR.frequency.setTargetAtTime(Math.max(24, freqHz + detuneHz), now, 0.04);
  }

  public start(resetToStart = false): void {
    const ctx = this.ensureContext();
    if (resetToStart) {
      this.rng = new SeededRNG(this.patch.seed).fork('audio');
      this.currentStep = 0;
      this.activeVisualStep = 0;
      this.pendingSteps.length = 0;
      this.pendingPulses.length = 0;
      this.pulses.sub = 0;
      this.pulses.click = 0;
      this.pulses.tone = 0;
      this.pulses.noise = 0;
      this.pulses.grain = 0;
      this.pulses.byte = 0;
    }
    if (this.isPlaying) {
      if (resetToStart) this.nextNoteTime = ctx.currentTime + 0.03;
      return;
    }

    this.isPlaying = true;
    this.currentStep = 0;
    this.activeVisualStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.syncMasterFx();
    this.syncDrone();

    this.timerId = window.setInterval(() => this.scheduler(), 25);
    this.dustTimerId = window.setInterval(() => this.scheduleDustGrain(), 125);
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.dustTimerId !== null) {
      clearInterval(this.dustTimerId);
      this.dustTimerId = null;
    }
    this.pendingSteps.length = 0;
    this.pendingPulses.length = 0;
    this.activeVisualStep = -1;
    this.syncDrone();
    this.onStepChange?.(-1);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public toggleRecording(): boolean {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
      return false;
    }
    const ctx = this.ensureContext();
    if (!this.graph || typeof MediaRecorder === 'undefined') return false;
    void ctx.resume();
    this.recordedChunks = [];
    const preferredTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];
    const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
    try {
      const recorder = mimeType
        ? new MediaRecorder(this.graph.recordDest.stream, { mimeType })
        : new MediaRecorder(this.graph.recordDest.stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) this.recordedChunks.push(ev.data);
      };
      recorder.onstop = () => {
        const finalType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(this.recordedChunks, { type: finalType });
        this.onRecordingComplete?.(URL.createObjectURL(blob), finalType);
      };
      recorder.start();
      this.mediaRecorder = recorder;
      return true;
    } catch {
      return false;
    }
  }

  private makeVoiceContext(): VoiceContext | null {
    if (!this.ctx || !this.graph) return null;
    const g = this.graph;
    if (!this.cachedVoiceCtx) {
      this.cachedVoiceCtx = {
        ctx: this.ctx,
        dest: g.busInput,
        limiter: g.limiter,
        patch: this.patch,
        rng: this.rng,
        impulseBuffer: this.impulseBuffer,
        whiteBuffer: this.whiteBuffer,
        pinkBuffer: this.pinkBuffer,
        modActive: this.modActive,
        modX: this.modX,
        modY: this.modY,
        nextTonePan: () => {
          this.tonePanToggle *= -1;
          return this.tonePanToggle;
        },
        getBytebeatBuffer: (f, c, b) => this.getBytebeatBuffer(f, c, b),
        onPulse: (ch, time, amount, ratio = 1) => {
          if (this.pendingPulses.length < 256) {
            this.pendingPulses.push({ time, ch, amount, ratio });
          }
        },
      };
    } else {
      const vc = this.cachedVoiceCtx;
      vc.dest = g.busInput;
      vc.patch = this.patch;
      vc.rng = this.rng;
      vc.impulseBuffer = this.impulseBuffer;
      vc.whiteBuffer = this.whiteBuffer;
      vc.pinkBuffer = this.pinkBuffer;
      vc.modActive = this.modActive;
      vc.modX = this.modX;
      vc.modY = this.modY;
    }
    return this.cachedVoiceCtx;
  }

  public audition(channel: ChannelId, ratioIndex = 0): void {
    const ctx = this.ensureContext();
    const vc = this.makeVoiceContext();
    if (!vc) return;
    const now = ctx.currentTime + 0.005;
    if (channel === 'sub') triggerSub(vc, now, 0.95);
    else if (channel === 'click') triggerClick(vc, now, 0.9);
    else if (channel === 'tone') triggerTone(vc, now, 0.85, ratioIndex);
    else if (channel === 'noise') triggerNoise(vc, now, 0.88);
    else if (channel === 'grain') triggerGrain(vc, now, 0.85, ratioIndex);
    else if (channel === 'byte') triggerBytebeat(vc, now, 0.82);
  }

  private scheduleDustGrain(): void {
    if (!this.isPlaying || !this.ctx || !this.patch.synth.drone.enabled) return;
    if (!this.rng.chance(this.patch.synth.drone.dustRate)) return;
    const vc = this.makeVoiceContext();
    if (!vc) return;
    triggerMicroDust(vc, this.ctx.currentTime + this.rng.next() * 0.09, 0.14 + this.rng.next() * 0.18);
  }

  private isChannelAudible(channel: ChannelId): boolean {
    const synth = this.patch.synth;
    const anySolo =
      synth.sub.solo ||
      synth.click.solo ||
      synth.tone.solo ||
      synth.noise.solo ||
      synth.grain.solo ||
      synth.byte.solo;
    const voice = synth[channel];
    return anySolo ? voice.solo : !voice.muted;
  }

  private scheduler(): void {
    if (!this.ctx || !this.isPlaying) return;
    const lookahead = 0.1;
    const stepCount = this.patch.stepCount;
    const secondsPer16th = 60.0 / Math.max(40, Math.min(240, this.patch.bpm)) / 4;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const step = this.currentStep % stepCount;
      const swingOffset =
        step % 2 === 1 ? secondsPer16th * (this.patch.swing / 100) * 0.6 : 0;
      const playTime = this.nextNoteTime + swingOffset;

      if (step === 0 && this.patch.synth.fx.turingMutation > 0) {
        if (this.rng.chance(this.patch.synth.fx.turingMutation / 100)) {
          const mutable: ChannelId[] = ['click', 'tone', 'grain', 'byte'];
          this.onTuringMutate?.(this.rng.pick(mutable), this.rng.int(0, stepCount - 1));
        }
      }

      this.scheduleStep(step, playTime, secondsPer16th);
      if (this.pendingSteps.length < 64) this.pendingSteps.push({ time: playTime, step });

      this.nextNoteTime += secondsPer16th;
      this.currentStep = (this.currentStep + 1) % stepCount;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number): void {
    const vc = this.makeVoiceContext();
    if (!vc) return;
    const channels: ChannelId[] = ['sub', 'click', 'tone', 'noise', 'grain', 'byte'];
    for (const ch of channels) {
      const cell = this.patch.patterns[ch]?.[step];
      if (!cell || !cell.active || !this.isChannelAudible(ch)) continue;
      if (this.rng.next() * 100 > this.patch.synth[ch].probability) continue;

      const ratchet = cell.ratchet || 1;
      for (let r = 0; r < ratchet; r++) {
        const subTime = time + (stepDur / ratchet) * r;
        const vel = cell.velocity * (r === 0 ? 1 : Math.pow(0.84, r));
        if (ch === 'sub') triggerSub(vc, subTime, vel, cell.ratioIndex);
        else if (ch === 'click') triggerClick(vc, subTime, vel);
        else if (ch === 'tone') triggerTone(vc, subTime, vel, cell.ratioIndex);
        else if (ch === 'noise') triggerNoise(vc, subTime, vel);
        else if (ch === 'grain') triggerGrain(vc, subTime, vel, cell.ratioIndex);
        else if (ch === 'byte') triggerBytebeat(vc, subTime, vel);
      }
    }
  }

  private drainScheduledEvents(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    let stepChanged = false;
    while (this.pendingSteps.length > 0 && this.pendingSteps[0].time <= now) {
      const ev = this.pendingSteps.shift()!;
      if (this.isPlaying) {
        this.activeVisualStep = ev.step;
        stepChanged = true;
      }
    }
    if (stepChanged) this.onStepChange?.(this.activeVisualStep);

    let writeIdx = 0;
    for (let i = 0; i < this.pendingPulses.length; i++) {
      const p = this.pendingPulses[i];
      if (p.time <= now) {
        if (p.ch === 'sub') this.pulses.sub = Math.min(1, Math.max(this.pulses.sub, p.amount));
        else if (p.ch === 'click') this.pulses.click = Math.min(1, Math.max(this.pulses.click, p.amount));
        else if (p.ch === 'tone') {
          this.pulses.tone = Math.min(1, Math.max(this.pulses.tone, p.amount));
          this.pulses.lastRatio = p.ratio;
        } else if (p.ch === 'noise') this.pulses.noise = Math.min(1, Math.max(this.pulses.noise, p.amount));
        else if (p.ch === 'grain') this.pulses.grain = Math.min(1, Math.max(this.pulses.grain, p.amount));
        else if (p.ch === 'byte') this.pulses.byte = Math.min(1, Math.max(this.pulses.byte, p.amount));
      } else {
        this.pendingPulses[writeIdx++] = p;
      }
    }
    this.pendingPulses.length = writeIdx;
  }

  public sampleFrame(dtScale = 1): AudioFrameData {
    this.drainScheduledEvents();
    return computeAudioFrame(
      this.isPlaying || this.trackPlaying,
      this.graph?.analyserLeft ?? null,
      this.graph?.analyserRight ?? null,
      this.graph?.analyserMix ?? null,
      this.analysisBuffers,
      this.pulses,
      dtScale
    );
  }

  public dispose(): void {
    this.stop();
    this.cachedVoiceCtx = null;
    try {
      this.graph?.droneOscL.stop();
      this.graph?.droneOscR.stop();
      this.graph?.dcBlocker.disconnect();
    } catch {
      // noop
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.graph = null;
    }
  }
}
