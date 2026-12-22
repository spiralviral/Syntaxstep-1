import { TrackAnalysis, TrackBeatState, TrackReactiveSettings } from '../types';
import { SyntaxstepAudioEngine } from './engine';
import { analyzeAudioBuffer } from './trackAnalyzer';

export const DEFAULT_TRACK_SETTINGS: TrackReactiveSettings = {
  gain: 0.95,
  sensitivity: 1.15,
  loopEnabled: true,
  bpmMultiplier: 1,
};

/**
 * Playback & real-time beat/onset/drop pulse bridge for uploaded audio files.
 * Routes decoded audio straight through SyntaxstepAudioEngine's master limiter,
 * stereo L/R analysers, and video export recordDest stream.
 */
export class SyntaxstepTrackPlayer {
  private audioEngine: SyntaxstepAudioEngine;
  private buffer: AudioBuffer | null = null;
  private analysis: TrackAnalysis | null = null;
  private settings: TrackReactiveSettings = { ...DEFAULT_TRACK_SETTINGS };

  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;

  private isPlaying = false;
  private startedAtCtxTime = 0;
  private startOffsetSec = 0;
  private pausedOffsetSec = 0;

  private lastBeatIdx = -1;
  private lastOnsetIdx = -1;
  private lastDropIdx = -1;
  private lastFrameIdx = -1;
  private dropFlashTimer = 0;

  private onEnded?: () => void;

  constructor(audioEngine: SyntaxstepAudioEngine) {
    this.audioEngine = audioEngine;
  }

  public setOnEnded(cb?: () => void): void {
    this.onEnded = cb;
  }

  public getAnalysis(): TrackAnalysis | null {
    return this.analysis;
  }

  public hasTrack(): boolean {
    return Boolean(this.buffer && this.analysis);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getSettings(): TrackReactiveSettings {
    return this.settings;
  }

  public updateSettings(next: Partial<TrackReactiveSettings>): void {
    this.settings = { ...this.settings, ...next };
    if (this.gainNode) {
      try {
        const { ctx } = this.audioEngine.getTrackRouting();
        this.gainNode.gain.setTargetAtTime(this.settings.gain, ctx.currentTime, 0.02);
      } catch {
        // ignore if context unavailable
      }
    }
    if (this.source) {
      this.source.loop = this.settings.loopEnabled;
    }
  }

  public async loadFile(
    file: File,
    onProgress?: (pct: number, stage: string) => void
  ): Promise<TrackAnalysis> {
    this.stop();
    onProgress?.(5, 'Reading file');
    const arrayBuffer = await file.arrayBuffer();

    const { ctx } = this.audioEngine.getTrackRouting();
    onProgress?.(12, 'Decoding audio');
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));

    const analysis = await analyzeAudioBuffer(decoded, file.name, onProgress);
    this.buffer = decoded;
    this.analysis = analysis;
    this.pausedOffsetSec = 0;
    this.resetEventCursors(0);
    return analysis;
  }

  public clear(): void {
    this.stop();
    this.buffer = null;
    this.analysis = null;
    this.pausedOffsetSec = 0;
    this.resetEventCursors(0);
  }

  private resetEventCursors(timeSec: number): void {
    this.lastBeatIdx = -1;
    this.lastOnsetIdx = -1;
    this.lastDropIdx = -1;
    this.lastFrameIdx = -1;
    this.dropFlashTimer = 0;
    if (!this.analysis) return;

    const a = this.analysis;
    for (let i = 0; i < a.beats.length; i++) {
      if (a.beats[i] <= timeSec) this.lastBeatIdx = i;
      else break;
    }
    for (let i = 0; i < a.onsets.length; i++) {
      if (a.onsets[i] <= timeSec) this.lastOnsetIdx = i;
      else break;
    }
    for (let i = 0; i < a.drops.length; i++) {
      if (a.drops[i] <= timeSec) this.lastDropIdx = i;
      else break;
    }
  }

  public play(fromSec?: number): void {
    if (!this.buffer || !this.analysis) return;
    this.stopSourceNode();

    const { ctx, dest } = this.audioEngine.getTrackRouting();
    if (ctx.state === 'suspended') void ctx.resume();

    const duration = this.buffer.duration;
    let offset = fromSec !== undefined ? fromSec : this.pausedOffsetSec;
    if (offset < 0 || offset >= duration - 0.02) offset = 0;

    if (!this.gainNode) {
      this.gainNode = ctx.createGain();
      this.gainNode.connect(dest);
    }
    this.gainNode.gain.setValueAtTime(this.settings.gain, ctx.currentTime);

    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.loop = this.settings.loopEnabled;
    src.connect(this.gainNode);
    src.onended = () => {
      if (this.source === src && !this.settings.loopEnabled) {
        this.isPlaying = false;
        this.pausedOffsetSec = 0;
        this.source = null;
        this.audioEngine.setTrackPlaying(false);
        this.onEnded?.();
      }
    };

    src.start(0, offset);
    this.source = src;
    this.startedAtCtxTime = ctx.currentTime;
    this.startOffsetSec = offset;
    this.pausedOffsetSec = offset;
    this.isPlaying = true;
    this.audioEngine.setTrackPlaying(true);
    this.resetEventCursors(offset);
  }

  public pause(): void {
    if (!this.isPlaying) return;
    this.pausedOffsetSec = this.getCurrentTime();
    this.stopSourceNode();
    this.isPlaying = false;
    this.audioEngine.setTrackPlaying(false);
  }

  public stop(): void {
    this.stopSourceNode();
    this.isPlaying = false;
    this.pausedOffsetSec = 0;
    this.resetEventCursors(0);
    this.audioEngine.setTrackPlaying(false);
  }

  public seek(sec: number): void {
    if (!this.buffer) return;
    const clamped = Math.max(0, Math.min(this.buffer.duration - 0.01, sec));
    this.pausedOffsetSec = clamped;
    if (this.isPlaying) {
      this.play(clamped);
    } else {
      this.resetEventCursors(clamped);
    }
  }

  private stopSourceNode(): void {
    if (this.source) {
      try {
        this.source.onended = null;
        this.source.stop();
        this.source.disconnect();
      } catch {
        // noop
      }
      this.source = null;
    }
  }

  public getCurrentTime(): number {
    if (!this.buffer) return 0;
    const dur = this.buffer.duration;
    if (!this.isPlaying) return this.pausedOffsetSec;
    const { ctx } = this.audioEngine.getTrackRouting();
    const raw = this.startOffsetSec + Math.max(0, ctx.currentTime - this.startedAtCtxTime);
    return this.settings.loopEnabled ? raw % Math.max(0.01, dur) : Math.min(dur, raw);
  }

  public getEffectiveBpm(): number {
    if (!this.analysis) return 120;
    return Number((this.analysis.bpm * this.settings.bpmMultiplier).toFixed(1));
  }

  /**
   * Called each animation frame to inject exact beat-grid, onset, drop,
   * and multi-band transient pulses into SyntaxstepAudioEngine.
   */
  public syncReactivePulses(): TrackBeatState | null {
    const a = this.analysis;
    if (!a || !this.buffer) return null;

    const nowSec = this.getCurrentTime();
    const effectiveBpm = this.getEffectiveBpm();
    const beatPeriod = 60 / Math.max(30, effectiveBpm);
    const rel = Math.max(0, nowSec - a.beatOffsetSec);
    const beatIndex = Math.floor(rel / beatPeriod);
    const beatPhase = (rel % beatPeriod) / beatPeriod;
    const barNumber = Math.floor(beatIndex / 4) + 1;
    const beatInBar = (beatIndex % 4) + 1;

    // Handle loop wrap cleanly
    const frameIdx = Math.min(a.frameLow.length - 1, Math.max(0, Math.floor(nowSec / a.hopSec)));
    if (this.isPlaying && frameIdx + 20 < this.lastFrameIdx) {
      this.resetEventCursors(nowSec - 0.02);
    }

    if (this.isPlaying) {
      const sens = this.settings.sensitivity;

      // 1) Beat-grid & downbeat pulses
      const beatTimes = a.beats;
      let curBeat = this.lastBeatIdx;
      while (curBeat + 1 < beatTimes.length && beatTimes[curBeat + 1] <= nowSec) {
        curBeat++;
        const isDown = curBeat % 4 === 0;
        this.audioEngine.injectPulse('sub', (isDown ? 0.98 : 0.78) * sens);
        if (isDown) this.audioEngine.injectPulse('byte', 0.62 * sens);
      }
      this.lastBeatIdx = curBeat;

      // 2) Adaptive-threshold onset/transient pulses
      let curOnset = this.lastOnsetIdx;
      while (curOnset + 1 < a.onsets.length && a.onsets[curOnset + 1] <= nowSec) {
        curOnset++;
        const flux = a.frameFlux[frameIdx] ?? 0.6;
        this.audioEngine.injectPulse('click', Math.min(1, (0.45 + flux * 0.55) * sens));
      }
      this.lastOnsetIdx = curOnset;

      // 3) Drop surges -> explosive flash & bytebeat burst
      let curDrop = this.lastDropIdx;
      while (curDrop + 1 < a.drops.length && a.drops[curDrop + 1] <= nowSec) {
        curDrop++;
        this.dropFlashTimer = 1.6;
        this.audioEngine.injectPulse('sub', 1);
        this.audioEngine.injectPulse('click', 1);
        this.audioEngine.injectPulse('byte', 1);
        this.audioEngine.injectPulse('noise', 0.95);
      }
      this.lastDropIdx = curDrop;

      // 4) Continuous multi-band energy followers (sub/mid/high)
      const low = a.frameLow[frameIdx] ?? 0;
      const mid = a.frameMid[frameIdx] ?? 0;
      const high = a.frameHigh[frameIdx] ?? 0;
      const prevIdx = Math.max(0, frameIdx - 1);
      const dLow = Math.max(0, low - (a.frameLow[prevIdx] ?? 0));
      const dMid = Math.max(0, mid - (a.frameMid[prevIdx] ?? 0));
      const dHigh = Math.max(0, high - (a.frameHigh[prevIdx] ?? 0));

      if (dLow > 0.08) this.audioEngine.injectPulse('sub', Math.min(1, (low * 0.65 + dLow * 2.2) * sens));
      if (dMid > 0.07 || mid > 0.68) this.audioEngine.injectPulse('tone', Math.min(1, (mid * 0.72 + dMid * 1.8) * sens));
      if (dHigh > 0.06 || high > 0.62) this.audioEngine.injectPulse('grain', Math.min(1, (high * 0.72 + dHigh * 1.8) * sens));
      if (high > 0.55) this.audioEngine.injectPulse('noise', Math.min(1, high * 0.78 * sens));

      this.lastFrameIdx = frameIdx;
    }

    if (this.dropFlashTimer > 0) this.dropFlashTimer = Math.max(0, this.dropFlashTimer - 0.016);

    return {
      currentTime: nowSec,
      durationSec: a.durationSec,
      beatIndex: Math.max(0, beatIndex),
      barNumber: Math.max(1, barNumber),
      beatInBar,
      beatPhase,
      isDropActive: this.dropFlashTimer > 0.1,
      effectiveBpm,
    };
  }

  public dispose(): void {
    this.stop();
    try {
      this.gainNode?.disconnect();
    } catch {
      // noop
    }
    this.gainNode = null;
  }
}
