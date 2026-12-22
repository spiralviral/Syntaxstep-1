import { AudioFrameData, StudioPatch } from '../types';
import { SeededRNG, evolveCellularRow, seedCellularRow } from '../utils/prng';
import {
  drawBarcodeMatrix,
  drawBytebeatBlocks,
  drawHexMatrixGutter,
  drawWaveformHorizon,
} from './barcode';
import {
  drawCornerTicks,
  drawFrameOverlay,
  drawHelixField,
  drawSideMeters,
  drawSpectrogramWaterfall,
  drawStepRail,
} from './modes';
import { buildNoiseLut, generateBarcodeSlices } from './noise';
import { renderExtendedStyle } from './styles';
import type { BeatInfo } from './styles/types';
import type { TrackBeatState } from '../types';
import {
  BarcodeSlice,
  DustParticle,
  ExclusionBlock,
  FractureRay,
  XYHistoryFrame,
  makePalette,
} from './types';
import {
  drawCalibrationGrid,
  drawParticles,
  drawPhaseBar,
  drawVectorscope,
} from './vectorscope';

const XY_MAX_TRAIL = 6;
const XY_STRIDE = 6;
const XY_SAMPLE_LEN = Math.floor(1024 / XY_STRIDE);

export class SyntaxstepVisualEngine {
  private slices: BarcodeSlice[] = [];
  private noiseLut: Float32Array = new Float32Array(0);
  private exclusionBlocks: ExclusionBlock[] = [];
  private particles: DustParticle[] = [];
  private rays: FractureRay[] = [];
  private caHistory: Uint8Array[] = [];
  private caCols = 128;
  private caRule = 110;
  private caCanvas: HTMLCanvasElement;
  private caCtx: CanvasRenderingContext2D | null;
  private specCanvas: HTMLCanvasElement;
  private specCtx: CanvasRenderingContext2D | null;
  private specCols = 180;
  private specBins = 80;
  private centroidHistory = new Float32Array(180);
  private centroidPtr = 0;
  private peakHoldBins = new Float32Array(80);
  private specHistoryCols = 96;
  private specHistoryBins = 48;
  private specHistory = new Float32Array(96 * 48);
  private specHistoryPtr = 0;
  private slitCanvas: HTMLCanvasElement;
  private lifeCols = 64;
  private lifeRows = 36;
  private lifeGrid = new Uint8Array(64 * 36);
  private lifeNext = new Uint8Array(64 * 36);
  private lifeTick = 0;

  // Pre-allocated zero-GC ring buffer for XY vectorscope trails
  private xyTrail: XYHistoryFrame[];
  private xyTrailHead = 0;
  private xyTrailCount = 0;

  private seedOffset = 0;
  private beatSeedShift = 0;
  private lastSeed = '';
  private rng = new SeededRNG('init').fork('visual');
  private phase = 0;
  private lastStep = -1;
  private prevSubEnergy = 0;
  private energyFlux = 0;
  private horizontalShake = 0;
  private strobeGate = 0;
  private lastInverted = false;
  private lastRenderTimeMs = 0;

  constructor(initialSeed = 'MH-2005-D47A', rule = 110) {
    this.caCanvas = document.createElement('canvas');
    this.caCanvas.width = this.caCols;
    this.caCanvas.height = 84;
    this.caCtx = this.caCanvas.getContext('2d');

    this.specCanvas = document.createElement('canvas');
    this.specCanvas.width = this.specCols;
    this.specCanvas.height = this.specBins;
    this.specCtx = this.specCanvas.getContext('2d');

    this.slitCanvas = document.createElement('canvas');
    this.slitCanvas.width = 256;
    this.slitCanvas.height = 144;

    this.xyTrail = Array.from({ length: XY_MAX_TRAIL }, () => ({
      left: new Float32Array(XY_SAMPLE_LEN),
      right: new Float32Array(XY_SAMPLE_LEN),
    }));

    this.syncSeed(initialSeed, rule);
  }

  private styleMemory: unknown;
  private memoryMode = '';
  private synthBeats = 0;
  private stepAtMs = 0;
  private lastBeatIndex = -1;
  private prevHits = [0, 0, 0];

  public syncSeed(seed: string, rule: number): void {
    if (seed === this.lastSeed && rule === this.caRule && this.slices.length > 0) return;
    this.lastSeed = seed;
    this.styleMemory = undefined;
    this.synthBeats = 0;
    this.lastBeatIndex = -1;
    this.prevHits = [0, 0, 0];
    this.caRule = rule;
    this.rng = new SeededRNG(seed).fork('visual');
    this.seedOffset = this.rng.range(0, 1000);
    this.exclusionBlocks = [];
    this.particles = [];
    this.rays = [];
    this.xyTrailHead = 0;
    this.xyTrailCount = 0;
    this.peakHoldBins.fill(0);
    this.centroidHistory.fill(0.3);
    this.noiseLut = buildNoiseLut(this.rng);
    this.slices = generateBarcodeSlices(this.rng);
    this.specHistory.fill(0);
    for (let i = 0; i < this.lifeGrid.length; i++) this.lifeGrid[i] = this.rng.chance(0.28) ? 1 : 0;
    this.resetAutomata();
    this.specCtx?.clearRect(0, 0, this.specCols, this.specBins);
  }

  public resetLoop(seed: string, rule: number): void {
    this.phase = 0;
    this.lastStep = -1;
    this.xyTrailHead = 0;
    this.xyTrailCount = 0;
    this.rays = [];
    this.lastSeed = '';
    this.prevSubEnergy = 0;
    this.energyFlux = 0;
    this.horizontalShake = 0;
    this.strobeGate = 0;
    this.lastRenderTimeMs = 0;
    this.syncSeed(seed, rule);
  }

  private resetAutomata(): void {
    const row0 = seedCellularRow(this.caCols, this.rng.fork('ca'), 0.24);
    this.caHistory = [row0];
    for (let r = 1; r < 84; r++) {
      this.caHistory.push(evolveCellularRow(this.caHistory[r - 1], this.caRule));
    }
    this.redrawFullAutomataBitmap(this.lastInverted);
  }

  private redrawFullAutomataBitmap(inverted: boolean): void {
    const c = this.caCtx;
    if (!c) return;
    c.clearRect(0, 0, this.caCols, 84);
    c.fillStyle = inverted ? '#000000' : '#ffffff';
    for (let r = 0; r < this.caHistory.length; r++) {
      const row = this.caHistory[r];
      for (let x = 0; x < this.caCols; x++) {
        if (row[x]) c.fillRect(x, r, 1, 1);
      }
    }
  }

  private pushAutomataRowBitmap(row: Uint8Array, inverted: boolean, accentHot: boolean): void {
    const c = this.caCtx;
    if (!c) return;
    c.drawImage(this.caCanvas, 0, 1, this.caCols, 83, 0, 0, this.caCols, 83);
    c.clearRect(0, 83, this.caCols, 1);
    c.fillStyle = accentHot ? '#ff0000' : inverted ? '#000000' : '#ffffff';
    for (let x = 0; x < this.caCols; x++) {
      if (row[x]) c.fillRect(x, 83, 1, 1);
    }
  }

  private pushSpectrogramColumn(frame: AudioFrameData, inverted: boolean, beatMark: boolean): void {
    const c = this.specCtx;
    if (!c) return;
    c.drawImage(
      this.specCanvas,
      1,
      0,
      this.specCols - 1,
      this.specBins,
      0,
      0,
      this.specCols - 1,
      this.specBins
    );
    c.clearRect(this.specCols - 1, 0, 1, this.specBins);
    if (beatMark) {
      c.fillStyle = '#ff0000';
      c.fillRect(this.specCols - 1, 0, 1, 4);
      c.fillRect(this.specCols - 1, this.specBins - 4, 1, 4);
    }
    for (let b = 0; b < this.specBins; b++) {
      const v = frame.spectrum[Math.min(255, Math.floor((b / this.specBins) * 210))] / 255;
      this.peakHoldBins[b] = Math.max(v, this.peakHoldBins[b] * 0.96);
      if (v < 0.14) continue;
      c.fillStyle = v > 0.64 ? '#ff0000' : inverted ? '#000000' : '#ffffff';
      c.fillRect(this.specCols - 1, this.specBins - 1 - b, 1, 1);
    }
    this.centroidHistory[this.centroidPtr] = frame.spectralCentroid;
    this.centroidPtr = (this.centroidPtr + 1) % this.specCols;
  }

  private pushXYFrame(frame: AudioFrameData, maxTrail: number): void {
    const slot = this.xyTrail[this.xyTrailHead];
    const left = frame.leftTime;
    const right = frame.rightTime;
    const count = Math.min(slot.left.length, Math.floor(left.length / XY_STRIDE));
    for (let i = 0; i < count; i++) {
      const idx = i * XY_STRIDE;
      slot.left[i] = left[idx];
      slot.right[i] = right[idx];
    }
    this.xyTrailHead = (this.xyTrailHead + 1) % XY_MAX_TRAIL;
    this.xyTrailCount = Math.min(maxTrail, this.xyTrailCount + 1);
  }

  private handleStepEvent(
    step: number,
    frame: AudioFrameData,
    patch: StudioPatch,
    isPlaying: boolean,
    reducedMotion: boolean
  ): void {
    const { exclusionFlash, inverted, complexity } = patch.visual;
    const prevRow = this.caHistory[this.caHistory.length - 1] ?? new Uint8Array(this.caCols);
    const nextRow = evolveCellularRow(prevRow, this.caRule);

    if (isPlaying) {
      if (frame.subPulse > 0.45) {
        const mid = Math.floor(this.caCols / 2);
        const span = Math.round(2 + complexity * 6);
        for (let s = -span; s <= span; s += 2) {
          nextRow[(mid + s + this.caCols) % this.caCols] = 1;
        }
      }
      if (frame.clickPulse > 0.35 || frame.noisePulse > 0.35) {
        const bursts = Math.round(2 + complexity * 7);
        for (let b = 0; b < bursts; b++) nextRow[Math.floor(this.rng.next() * this.caCols)] ^= 1;
      }
      if (frame.bytePulse > 0.35) {
        const start = Math.floor(this.rng.next() * (this.caCols - 16));
        for (let k = start; k < start + 16; k++) nextRow[k] ^= 1;
      }
    }

    this.caHistory.push(nextRow);
    if (this.caHistory.length > 84) this.caHistory.shift();
    this.pushAutomataRowBitmap(nextRow, inverted, frame.bytePulse > 0.45 || frame.clickPulse > 0.65);

    if (isPlaying && !reducedMotion && (frame.clickPulse > 0.3 || frame.tonePulse > 0.4 || frame.bytePulse > 0.4)) {
      const count = frame.bytePulse > 0.5 ? 5 : 2;
      for (let r = 0; r < count; r++) {
        this.rays.push({
          angle: (step / patch.stepCount) * Math.PI * 2 + this.rng.range(-0.18, 0.18),
          len: 0.25 + this.rng.next() * 0.55 + frame.highEnergy * 0.3,
          life: 1.0,
          accent: frame.bytePulse > 0.5 || (step % 8 === 0 && r === 0),
        });
      }
      if (this.rays.length > 24) this.rays.splice(0, this.rays.length - 24);
    }

    if (exclusionFlash && isPlaying && !reducedMotion) {
      const isHeavy = frame.bytePulse > 0.45 || frame.noisePulse > 0.52 || (step % 8 === 0 && frame.subPulse > 0.55);
      if (isHeavy || frame.clickPulse > 0.55 || step % 4 === 0) {
        const count = isHeavy ? Math.round(1 + complexity * 2) : 1;
        for (let k = 0; k < count; k++) {
          const roll = this.rng.next();
          const isRed = roll > 0.72 || frame.bytePulse > 0.6;
          const kind: ExclusionBlock['kind'] = roll < 0.16 && isHeavy ? 'frame' : roll < 0.58 ? 'slash' : 'block';
          if (kind === 'frame') {
            this.exclusionBlocks.push({ xFrac: 0, yFrac: 0, wFrac: 1, hFrac: 1, life: 0.5, kind, isRed });
            this.strobeGate = 1;
          } else if (kind === 'slash') {
            const vertical = this.rng.next() > 0.42;
            this.exclusionBlocks.push({
              xFrac: vertical ? this.rng.next() * 0.96 : 0,
              yFrac: vertical ? 0 : this.rng.next() * 0.94,
              wFrac: vertical ? 0.004 + this.rng.next() * 0.032 : 1,
              hFrac: vertical ? 1 : 0.005 + this.rng.next() * 0.038,
              life: 0.65,
              kind,
              isRed,
            });
          } else {
            this.exclusionBlocks.push({
              xFrac: this.rng.next() * 0.82,
              yFrac: this.rng.next() * 0.82,
              wFrac: 0.1 + this.rng.next() * 0.36,
              hFrac: 0.025 + this.rng.next() * 0.14,
              life: 0.6,
              kind,
              isRed,
            });
          }
        }
        if (this.exclusionBlocks.length > 8) this.exclusionBlocks.splice(0, this.exclusionBlocks.length - 8);
      }
    }

    if (isPlaying && !reducedMotion && (frame.grainPulse > 0.22 || frame.clickPulse > 0.35 || frame.subPulse > 0.55)) {
      const spawnCount = Math.round((2 + complexity * 6) * Math.max(0.4, frame.grainPulse + frame.clickPulse * 0.5));
      for (let p = 0; p < spawnCount; p++) {
        const ang = this.rng.next() * Math.PI * 2;
        const spd = 0.003 + this.rng.next() * 0.014;
        this.particles.push({
          x: 0.5 + Math.cos(ang) * (0.04 + frame.subPulse * 0.08),
          y: 0.5 + Math.sin(ang) * (0.04 + frame.subPulse * 0.08),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 1.5 + this.rng.next() * 4,
          life: 1.0,
          isRed: frame.subPulse > 0.65 || this.rng.chance(0.28),
        });
      }
      if (this.particles.length > 100) this.particles.splice(0, this.particles.length - 100);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    frame: AudioFrameData,
    patch: StudioPatch,
    currentStep: number,
    isPlaying: boolean,
    reducedMotion: boolean,
    options?: { showFrameOverlay?: boolean; exportLabel?: string; nowMs?: number; freezeTime?: boolean; track?: TrackBeatState | null }
  ): void {
    this.syncSeed(patch.seed, patch.visual.automataRule);
    const { mode, inverted, exclusionFlash, barcodeDensity, vectorScale, persistence, complexity, glow } = patch.visual;

    if (inverted !== this.lastInverted) {
      this.lastInverted = inverted;
      this.redrawFullAutomataBitmap(inverted);
    }

    const pal = makePalette(inverted);
    const isPortrait = height > width * 1.05;
    const s = Math.min(width, height) / 1080;

    const freezeTime = Boolean(options?.freezeTime);
    let dtScale = 0;
    if (!freezeTime) {
      const nowMs = options?.nowMs ?? performance.now();
      const rawDt = this.lastRenderTimeMs > 0 ? nowMs - this.lastRenderTimeMs : 1000 / 60;
      this.lastRenderTimeMs = nowMs;
      dtScale = Math.max(0.2, Math.min(3.0, rawDt / (1000 / 60)));

      const subDelta = Math.max(0, frame.subEnergy - this.prevSubEnergy);
      this.prevSubEnergy = frame.subEnergy;
      this.energyFlux = Math.min(1, Math.max(this.energyFlux * Math.pow(0.82, dtScale), subDelta * 4.6 + frame.clickPulse * 0.85 + frame.bytePulse * 0.95 + frame.noisePulse * 0.7));
      this.horizontalShake = Math.max(this.horizontalShake * Math.pow(0.72, dtScale), (frame.subPulse * 0.55 + frame.bytePulse * 0.85) * (isPlaying && !reducedMotion ? 1 : 0));
      this.strobeGate *= Math.pow(0.65, dtScale);
      const audioDrive = frame.rmsLevel * 0.045 + frame.subEnergy * 0.065 + frame.midEnergy * 0.04 + frame.highEnergy * 0.03 + frame.subPulse * 0.12 + frame.clickPulse * 0.07 + frame.tonePulse * 0.045 + frame.bytePulse * 0.085 + frame.noisePulse * 0.05;
      this.phase += (reducedMotion ? 0.003 : isPlaying ? 0.004 + audioDrive : 0.006) * dtScale;
    }

    const isNewStep = !freezeTime && currentStep !== this.lastStep && currentStep >= 0;
    if (!reducedMotion && !freezeTime) {
      const base = this.specHistoryPtr * this.specHistoryBins;
      for (let b = 0; b < this.specHistoryBins; b++) {
        this.specHistory[base + b] = frame.spectrum[Math.min(255, Math.floor((b / this.specHistoryBins) * 210))] / 255;
      }
      this.specHistoryPtr = (this.specHistoryPtr + 1) % this.specHistoryCols;
      if (mode === 'conway_matrix' && ++this.lifeTick % 3 === 0) {
        const lc = this.lifeCols;
        const lr = this.lifeRows;
        for (let r = 0; r < lr; r++) {
          for (let c = 0; c < lc; c++) {
            let n = 0;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                if (dr || dc) n += this.lifeGrid[((r + dr + lr) % lr) * lc + ((c + dc + lc) % lc)];
              }
            }
            const idx = r * lc + c;
            const alive = this.lifeGrid[idx];
            this.lifeNext[idx] = alive ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
          }
        }
        const tmp = this.lifeGrid;
        this.lifeGrid = this.lifeNext;
        this.lifeNext = tmp;
      }
    }
    if (!reducedMotion && !freezeTime && (mode === 'spectrogram' || mode === 'composite')) {
      this.pushSpectrogramColumn(frame, inverted, isNewStep && currentStep % 4 === 0);
    }
    if (!reducedMotion && !freezeTime && (mode === 'vector' || mode === 'composite' || mode === 'automata')) {
      this.pushXYFrame(frame, Math.max(2, Math.round(2 + persistence * 4)));
    }
    if (isNewStep) {
      this.lastStep = currentStep;
      if (isPlaying && !reducedMotion && (frame.subPulse > 0.62 || frame.bytePulse > 0.55 || currentStep % 4 === 0)) {
        this.beatSeedShift = (this.beatSeedShift + 1.618 + frame.subPulse * 3.1) % 997;
      }
      this.handleStepEvent(currentStep, frame, patch, isPlaying, reducedMotion);
    }

    if (mode !== this.memoryMode) {
      this.memoryMode = mode;
      this.styleMemory = undefined;
    }
    const now = options?.nowMs ?? performance.now();
    if (isNewStep) {
      this.stepAtMs = now;
      if (currentStep % 4 === 0) this.synthBeats++;
    }
    const tr = options?.track;
    const stepFrac = isPlaying ? Math.min(1, (now - this.stepAtMs) / (15000 / patch.bpm)) : 0;
    const beatIndex = tr ? tr.beatIndex : Math.max(0, this.synthBeats - 1);
    const live = isPlaying && !freezeTime && !reducedMotion;
    const newBeat = live && beatIndex !== this.lastBeatIndex;
    if (!freezeTime) this.lastBeatIndex = beatIndex;
    const levels = [frame.subPulse, frame.clickPulse, frame.grainPulse];
    const [kick, snare, hat] = levels.map((v, i) => live && v > 0.3 && v - this.prevHits[i] > 0.12);
    if (!freezeTime) this.prevHits = levels;
    const beat: BeatInfo = {
      phase: tr ? tr.beatPhase : (Math.max(0, currentStep % 4) + stepFrac) / 4,
      beatInBar: beatIndex % 4,
      bar: Math.floor(beatIndex / 4),
      isDrop: tr?.isDropActive ?? false,
      newBeat,
      newBar: newBeat && beatIndex % 4 === 0,
      kick,
      snare,
      hat,
    };
    const memory = <T,>(init: () => T): T => (this.styleMemory ??= init()) as T;

    // Solid background clear — strictly #000000 or #FFFFFF (zero grey persistence haze)
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const mx = Math.max(18, Math.round(width * (isPortrait ? 0.055 : 0.036)));
    const my = Math.max(24, Math.round(height * (isPortrait ? 0.05 : 0.058)));
    const w = width - mx * 2;
    const h = height - my * 2;

    if (mode === 'barcode') {
      drawBarcodeMatrix({ ctx, mx, my, w, h, frame, patch, slices: this.slices, noiseLut: this.noiseLut, phase: this.phase, horizontalShake: this.horizontalShake, seedOffset: this.seedOffset, pal, density: barcodeDensity, s, complexity, fullBleedMode: true, currentStep });
      drawWaveformHorizon(ctx, mx, my + h * 0.5, w, h * (0.14 + frame.subPulse * 0.14), frame, pal.fgHigh, pal.accent, s);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.caCanvas, mx, my + h - Math.round(42 * s), w, Math.round(42 * s));
      ctx.imageSmoothingEnabled = true;
      drawHexMatrixGutter(ctx, mx, my, w, h, frame, currentStep, this.phase, this.energyFlux, this.seedOffset, pal, s, complexity);
    } else if (mode === 'vector') {
      drawCalibrationGrid(ctx, mx, my, w, h, frame, pal, s);
      drawParticles(ctx, this.particles, mx, my, w, h, pal, s, reducedMotion, dtScale);
      drawVectorscope(ctx, width * 0.5, height * 0.5, Math.min(w, h) * (isPortrait ? 0.35 : 0.37) * vectorScale, frame, this.phase, this.rays, this.xyTrail, this.xyTrailCount, this.xyTrailHead, pal, s, glow, complexity, dtScale);
      drawPhaseBar(ctx, mx, height - my - Math.round(22 * s), w, frame, pal, s);
      drawSideMeters(ctx, mx, my, w, h, frame, pal, s);
    } else if (mode === 'helix') {
      drawCalibrationGrid(ctx, mx, my, w, h, frame, pal, s);
      drawHelixField(ctx, mx, my, w, h, frame, patch, currentStep, this.phase, pal, s, complexity, glow);
    } else if (mode === 'automata') {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.caCanvas, mx, my, w, h);
      ctx.imageSmoothingEnabled = true;
      if (frame.bytePulse > 0.45) drawBytebeatBlocks(ctx, mx, my, w, h, frame, this.phase, this.energyFlux, this.seedOffset, pal, complexity);
      drawHexMatrixGutter(ctx, mx, my, w, h, frame, currentStep, this.phase, this.energyFlux, this.seedOffset, pal, s, complexity * 0.8);
      drawVectorscope(ctx, width * 0.5, height * 0.5, Math.min(w, h) * (0.21 + frame.subPulse * 0.04) * vectorScale, frame, this.phase, this.rays, this.xyTrail, this.xyTrailCount, this.xyTrailHead, pal, s, glow * 0.65, complexity * 0.7, dtScale);
    } else if (mode === 'spectrogram') {
      drawSpectrogramWaterfall(ctx, this.specCanvas, this.specCols, this.specBins, this.centroidHistory, this.centroidPtr, this.peakHoldBins, mx, my, w, h, frame, pal, s, complexity);
    } else if (mode !== 'composite' && renderExtendedStyle(mode, { beat, memory, ctx, mx, my, w, h, frame, patch, currentStep, phase: this.phase, energyFlux: this.energyFlux, seedOffset: this.seedOffset + this.beatSeedShift, pal, s, complexity, density: barcodeDensity, vectorScale, glow, isPlaying, reducedMotion, specHistory: this.specHistory, specHistoryCols: this.specHistoryCols, specHistoryBins: this.specHistoryBins, specHistoryPtr: this.specHistoryPtr, slitCanvas: this.slitCanvas, lifeGrid: this.lifeGrid, lifeCols: this.lifeCols, lifeRows: this.lifeRows })) {
      // Extended style rendered cleanly
    } else {
      drawBarcodeMatrix({ ctx, mx, my, w, h, frame, patch, slices: this.slices, noiseLut: this.noiseLut, phase: this.phase, horizontalShake: this.horizontalShake, seedOffset: this.seedOffset, pal, density: barcodeDensity * 0.9, s, complexity, fullBleedMode: false, currentStep });
      if (complexity > 0.25) {
        const ribH = Math.max(14, Math.round(28 * s));
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.caCanvas, mx, my + 1, w, ribH);
        ctx.drawImage(this.caCanvas, mx, my + h - ribH - 1, w, ribH);
        ctx.imageSmoothingEnabled = true;
      }
      // Crisp solid circular aperture (replaces slow 8.3M-pixel radial gradient & eliminates grey!)
      const cx = width * 0.5;
      const cy = height * 0.5;
      const apR = Math.min(w, h) * (0.4 + frame.subPulse * 0.03) * vectorScale;
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      ctx.arc(cx, cy, apR, 0, Math.PI * 2);
      ctx.fill();
      drawWaveformHorizon(ctx, mx, cy, w, h * (0.065 + frame.rmsLevel * 0.2), frame, pal.fg, pal.accent, s);
      drawParticles(ctx, this.particles, mx, my, w, h, pal, s, reducedMotion, dtScale);
      drawVectorscope(ctx, cx, cy, Math.min(w, h) * (isPortrait ? 0.31 : 0.32) * vectorScale, frame, this.phase, this.rays, this.xyTrail, this.xyTrailCount, this.xyTrailHead, pal, s, glow, complexity, dtScale);
      if (complexity > 0.38) {
        drawBytebeatBlocks(ctx, mx, my, w, h, frame, this.phase, this.energyFlux, this.seedOffset, pal, complexity * 0.72);
        drawHexMatrixGutter(ctx, mx, my, w, h, frame, currentStep, this.phase, this.energyFlux, this.seedOffset, pal, s, complexity * 0.65);
      }
      if (!isPortrait) drawSideMeters(ctx, mx, my, w, h, frame, pal, s);
    }

    drawStepRail(ctx, mx, my, w, h, patch.stepCount, currentStep, frame, pal, s);
    ctx.strokeStyle = this.strobeGate > 0.3 ? pal.accent : pal.fg;
    ctx.lineWidth = Math.max(1, s);
    ctx.strokeRect(mx + 0.5, my + 0.5, w - 1, h - 1);
    drawCornerTicks(ctx, mx, my, w, h, this.strobeGate > 0.3 ? pal.accent : pal.fg, s, frame.subPulse);
    if (options?.showFrameOverlay) drawFrameOverlay(ctx, mx, my, w, h, frame, patch, pal, s, options.exportLabel);

    // Pure solid black/white/red flash blocks (zero GPU readback, zero cyan/grey artifacts!)
    if (this.exclusionBlocks.length > 0 && exclusionFlash && !reducedMotion) {
      for (let i = this.exclusionBlocks.length - 1; i >= 0; i--) {
        const b = this.exclusionBlocks[i];
        if (b.kind === 'frame') {
          ctx.strokeStyle = b.isRed ? pal.accent : pal.fgHigh;
          ctx.lineWidth = Math.max(4, Math.round(14 * s));
          ctx.strokeRect(0, 0, width, height);
        } else {
          ctx.fillStyle = b.isRed ? pal.accent : pal.fgHigh;
          ctx.fillRect(b.xFrac * width, b.yFrac * height, b.wFrac * width, b.hFrac * height);
        }
        b.life -= (b.kind === 'frame' ? 0.34 : b.kind === 'slash' ? 0.28 : 0.24) * dtScale;
        if (b.life <= 0) this.exclusionBlocks.splice(i, 1);
      }
    }
  }
}
