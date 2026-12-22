import { AudioFrameData, StudioPatch } from '../../types';
import { VisualPalette } from '../types';

export interface BeatInfo {
  phase: number; // 0..1 within the beat
  beatInBar: number; // 0..3, 0 is the downbeat
  bar: number;
  isDrop: boolean; // track analysis only
  newBeat: boolean;
  newBar: boolean;
  kick: boolean; // rising edge, one frame
  snare: boolean;
  hat: boolean;
}

export interface StyleRenderCtx {
  beat: BeatInfo;
  /** Per-style state kept between frames; cleared on seed, loop or style change */
  memory: <T>(init: () => T) => T;
  ctx: CanvasRenderingContext2D;
  mx: number;
  my: number;
  w: number;
  h: number;
  frame: AudioFrameData;
  patch: StudioPatch;
  currentStep: number;
  phase: number;
  energyFlux: number;
  seedOffset: number;
  pal: VisualPalette;
  s: number;
  complexity: number;
  density: number;
  vectorScale: number;
  glow: number;
  isPlaying: boolean;
  reducedMotion: boolean;
  specHistory: Float32Array;
  specHistoryCols: number;
  specHistoryBins: number;
  specHistoryPtr: number;
  slitCanvas: HTMLCanvasElement;
  lifeGrid: Uint8Array;
  lifeCols: number;
  lifeRows: number;
}

/** Deterministic fast hash returning 0..1 */
export function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Sample FFT spectrum normalized 0..1 at normalized position t (0..1) */
export function specAt(frame: AudioFrameData, t: number): number {
  const idx = Math.max(0, Math.min(255, Math.floor(t * 210)));
  return frame.spectrum[idx] / 255;
}

/** Sample stereo left/right waveform safely at normalized position t (0..1) */
export function waveAt(arr: Float32Array, t: number): number {
  const idx = Math.max(0, Math.min(arr.length - 1, Math.floor(t * (arr.length - 1))));
  const v = arr[idx];
  return Number.isFinite(v) ? v : 0;
}

/** 3D rotation around Y and X axes projecting onto 2D */
export function project3D(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  cx: number,
  cy: number,
  scale: number,
  dist = 3.2
): [number, number, number] {
  const cyR = Math.cos(ry);
  const syR = Math.sin(ry);
  const x1 = x * cyR + z * syR;
  const z1 = -x * syR + z * cyR;
  const cxR = Math.cos(rx);
  const sxR = Math.sin(rx);
  const y2 = y * cxR - z1 * sxR;
  const z2 = y * sxR + z1 * cxR;
  const k = dist / Math.max(0.4, dist + z2);
  return [cx + x1 * scale * k, cy + y2 * scale * k, z2];
}
