import type { VisualMode } from './visuals/visualModes';
export type { VisualMode };

export type ChannelId = 'sub' | 'click' | 'tone' | 'noise' | 'grain' | 'byte';

export type AppView = 'stage' | 'sequencer' | 'synthesis' | 'references';

export type ResolutionTier = '1080p' | '2k' | '4k';

export type AspectRatioId = '16:9' | '9:16' | '4:3' | '1:1';

export type ExportFps = 60 | 30;

export interface ExportSettings {
  resolution: ResolutionTier;
  aspectRatio: AspectRatioId;
  fps: ExportFps;
  durationSec: number; // 0 = manual stop
  showFrameOverlay: boolean;
}

export interface StepCell {
  active: boolean;
  /** Velocity / amplitude multiplier from 0.2 to 1.0 */
  velocity: number;
  /** Sub-step ratchet/stutter count (1 = single hit, 2..4 = rapid micro-burst) */
  ratchet: 1 | 2 | 3 | 4;
  /** Pitch ratio index into intervalRatios */
  ratioIndex: number;
}

export interface BaseVoiceParams {
  level: number;
  muted: boolean;
  solo: boolean;
  probability: number;
}

export interface SubParams extends BaseVoiceParams {
  freqHz: number;
  pitchDropHz: number;
  decayMs: number;
  drive: number;
}

export interface ClickParams extends BaseVoiceParams {
  freqHz: number;
  q: number;
  decayMs: number;
  fold: number;
}

export interface ToneParams extends BaseVoiceParams {
  baseFreqHz: number;
  gateMs: number;
  fmIndex: number;
  panSpread: number;
}

export interface NoiseParams extends BaseVoiceParams {
  color: 'white' | 'pink';
  filterFreqHz: number;
  filterQ: number;
  decayMs: number;
  fold: number;
}

export interface GrainParams extends BaseVoiceParams {
  baseFreqHz: number;
  grainMs: number;
  density: number;
  spread: number;
}

export interface ByteParams extends BaseVoiceParams {
  formula: 0 | 1 | 2 | 3;
  clockHz: number;
  durationMs: number;
  bits: number;
}

export interface DroneParams {
  enabled: boolean;
  freqHz: number;
  detuneHz: number;
  dustRate: number;
  level: number;
}

export interface MasterFxParams {
  bitcrushBits: number; // 4..16 (16 = bypass)
  delayMix: number; // 0..0.65
  delayMs: number; // 15..260
  delayFeedback: number; // 0..0.72
  reverbMix: number; // 0..0.6
  turingMutation: number; // 0..35 (%) live step mutation probability
}

export interface SynthParams {
  sub: SubParams;
  click: ClickParams;
  tone: ToneParams;
  noise: NoiseParams;
  grain: GrainParams;
  byte: ByteParams;
  drone: DroneParams;
  fx: MasterFxParams;
}

export interface VisualParams {
  mode: VisualMode;
  inverted: boolean;
  exclusionFlash: boolean;
  barcodeDensity: number;
  vectorScale: number;
  persistence: number;
  complexity: number; // 0..1 visual density / multi-layering
  glow: number; // 0..1 phosphor bloom
  automataRule: 30 | 90 | 110 | 184;
  pointerMod: boolean;
}

export interface StudioPatch {
  id: string;
  name: string;
  subtitle: string;
  sourceLabel: string;
  seed: string;
  bpm: number;
  swing: number;
  stepCount: 16 | 32;
  masterVolume: number;
  intervalRatios: number[];
  patterns: Record<ChannelId, StepCell[]>;
  synth: SynthParams;
  visual: VisualParams;
  exportConfig: ExportSettings;
  isCustom?: boolean;
}

export interface StudyReference {
  id: string;
  index: string;
  title: string;
  author: string;
  category: string;
  url: string;
  linkedPresetId: string;
  linkedVisualMode: VisualMode;
  appliedFeature: string;
}

export interface AudioFrameData {
  leftTime: Float32Array<ArrayBuffer>;
  rightTime: Float32Array<ArrayBuffer>;
  spectrum: Uint8Array<ArrayBuffer>;
  peakLevel: number;
  rmsLevel: number;
  subEnergy: number;
  midEnergy: number;
  highEnergy: number;
  spectralCentroid: number; // 0..1 normalized brightness
  spectralFlatness: number; // 0..1 tonality vs noise
  zeroCrossingRate: number; // 0..1 glitch / transient rate
  phaseCorrelation: number; // -1..+1 stereo phase coherence
  clickPulse: number;
  tonePulse: number;
  noisePulse: number;
  subPulse: number;
  grainPulse: number;
  bytePulse: number;
  lastRatio: number;
}

export type AudioSourceMode = 'synth' | 'track' | 'hybrid';

export interface TrackAnalysis {
  fileName: string;
  durationSec: number;
  sampleRate: number;
  channels: number;
  bpm: number;
  bpmConfidence: number; // 0..100
  beatOffsetSec: number;
  beats: number[];
  downbeats: number[];
  onsets: number[];
  drops: number[];
  key: string;
  scale: 'major' | 'minor';
  keyConfidence: number; // 0..100
  rmsDb: number;
  peakDb: number;
  crestFactorDb: number;
  spectralCentroidAvg: number; // Hz approx
  waveformPeaks: Float32Array;
  lowTimeline: Float32Array;
  midTimeline: Float32Array;
  highTimeline: Float32Array;
  hopSec: number;
  frameLow: Float32Array;
  frameMid: Float32Array;
  frameHigh: Float32Array;
  frameFlux: Float32Array;
}

export interface TrackReactiveSettings {
  gain: number; // 0..1.5
  sensitivity: number; // 0.4..2.2
  loopEnabled: boolean;
  bpmMultiplier: 0.5 | 1 | 2;
}

export interface TrackBeatState {
  currentTime: number;
  durationSec: number;
  beatIndex: number;
  barNumber: number;
  beatInBar: number;
  beatPhase: number;
  isDropActive: boolean;
  effectiveBpm: number;
}

