import { TrackAnalysis } from '../types';
import { analyzeKeyAndLoudness } from './trackKey';

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function normalizeArray(arr: Float32Array): void {
  let max = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > max) max = arr[i];
  }
  if (max > 1e-6) {
    const inv = 1 / max;
    for (let i = 0; i < arr.length; i++) arr[i] *= inv;
  }
}

function detectOnsets(flux: Float32Array, hopSec: number): number[] {
  const onsets: number[] = [];
  const win = Math.max(6, Math.round(0.32 / hopSec));
  const minGapFrames = Math.max(4, Math.round(0.075 / hopSec));
  let lastIdx = -minGapFrames;

  for (let i = 2; i < flux.length - 1; i++) {
    const cur = flux[i];
    if (cur < 0.08 || cur < flux[i - 1] || cur < flux[i + 1]) continue;

    const start = Math.max(0, i - win);
    const end = Math.min(flux.length, i + win);
    let sum = 0;
    for (let j = start; j < end; j++) sum += flux[j];
    const localMean = sum / Math.max(1, end - start);

    if (cur > localMean * 1.65 + 0.04 && i - lastIdx >= minGapFrames) {
      onsets.push(Number((i * hopSec).toFixed(3)));
      lastIdx = i;
    }
  }
  return onsets;
}

/**
 * Combined autocorrelation + interval-histogram tempo detector (60–190 BPM)
 * modeled on web-audio-beat-detector (Joe Sullivan) and audiojs/beat.
 */
function detectBpmAndOffset(
  flux: Float32Array,
  low: Float32Array,
  hopSec: number,
  durationSec: number
): { bpm: number; confidence: number; offsetSec: number } {
  const n = flux.length;
  if (n < 120) return { bpm: 120, confidence: 20, offsetSec: 0 };

  // Build smoothed onset signal combining flux and positive low-band energy
  const sig = new Float32Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) {
    sig[i] = flux[i] * 0.7 + low[i] * 0.3;
    mean += sig[i];
  }
  mean /= n;
  for (let i = 0; i < n; i++) sig[i] = Math.max(0, sig[i] - mean * 0.65);

  const minLag = Math.max(8, Math.round(60 / 190 / hopSec));
  const maxLag = Math.min(Math.floor(n * 0.45), Math.round(60 / 60 / hopSec));
  const ac = new Float32Array(maxLag + 2);

  // Sample up to 9000 frames (~90s) from the energetic middle for speed
  const segLen = Math.min(n, 9000);
  const segStart = Math.max(0, Math.floor((n - segLen) * 0.25));
  const segEnd = segStart + segLen;

  let bestScore = -1;
  let secondScore = -1;
  let bestLag = Math.round(60 / 120 / hopSec);

  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    const limit = segEnd - lag;
    for (let i = segStart; i < limit; i++) {
      sum += sig[i] * sig[i + lag];
    }
    const raw = sum / Math.max(1, limit - segStart);
    const bpm = 60 / (lag * hopSec);
    // Log-Gaussian perceptual weighting centered around ~122 BPM
    const logDist = Math.log2(bpm / 122);
    const weight = Math.exp(-(logDist * logDist) / (2 * 0.52 * 0.52));
    const score = raw * weight;
    ac[lag] = score;

    if (score > bestScore) {
      secondScore = bestScore;
      bestScore = score;
      bestLag = lag;
    } else if (score > secondScore && Math.abs(lag - bestLag) > 3) {
      secondScore = score;
    }
  }

  // Also add harmonic reinforcement from double/half-time lags
  let harmonicBest = bestLag;
  let harmonicScore = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    const h2 = lag * 2 <= maxLag ? ac[lag * 2] * 0.35 : 0;
    const hh = Math.round(lag / 2) >= minLag ? ac[Math.round(lag / 2)] * 0.25 : 0;
    const s = ac[lag] + h2 + hh;
    if (s > harmonicScore) {
      harmonicScore = s;
      harmonicBest = lag;
    }
  }
  bestLag = harmonicBest;

  // Parabolic interpolation for sub-frame BPM accuracy
  const l = ac[Math.max(minLag, bestLag - 1)];
  const c = ac[bestLag];
  const r = ac[Math.min(maxLag, bestLag + 1)];
  const denom = l - 2 * c + r;
  const shift = Math.abs(denom) > 1e-8 ? Math.max(-0.5, Math.min(0.5, (0.5 * (l - r)) / denom)) : 0;
  const refinedLag = bestLag + shift;
  let bpm = 60 / (refinedLag * hopSec);

  // Fold extreme tempos into comfortable musical detection range (76–172 BPM)
  while (bpm < 76) bpm *= 2;
  while (bpm > 172) bpm /= 2;
  bpm = Math.round(bpm * 2) / 2; // 0.5 BPM precision

  // Phase alignment: search beat offset across one full beat period
  const beatPeriod = 60 / bpm;
  const steps = 48;
  let bestOffset = 0;
  let bestPhaseEnergy = -1;
  for (let s = 0; s < steps; s++) {
    const off = (s / steps) * beatPeriod;
    let energy = 0;
    let count = 0;
    for (let t = off; t < durationSec - hopSec; t += beatPeriod) {
      const idx = Math.floor(t / hopSec);
      if (idx >= 0 && idx < n) {
        energy += low[idx] * 0.6 + flux[idx] * 0.4;
        count++;
      }
    }
    const avg = count > 0 ? energy / count : 0;
    if (avg > bestPhaseEnergy) {
      bestPhaseEnergy = avg;
      bestOffset = off;
    }
  }

  const ratio = bestScore > 1e-9 ? Math.max(0, Math.min(1, 1 - secondScore / bestScore)) : 0;
  const confidence = Math.round(Math.max(25, Math.min(99, 42 + ratio * 57)));

  return { bpm, confidence, offsetSec: Number(bestOffset.toFixed(4)) };
}

function buildBeatGrid(
  durationSec: number,
  bpm: number,
  offsetSec: number,
  low: Float32Array,
  hopSec: number
): { beats: number[]; downbeats: number[] } {
  const period = 60 / Math.max(40, bpm);
  const beats: number[] = [];
  for (let t = offsetSec; t < durationSec; t += period) {
    beats.push(Number(t.toFixed(4)));
  }

  // Pick bar downbeat phase (0..3) with strongest average low-band hit
  const phaseEnergy = [0, 0, 0, 0];
  const phaseCount = [0, 0, 0, 0];
  for (let i = 0; i < beats.length; i++) {
    const idx = Math.min(low.length - 1, Math.floor(beats[i] / hopSec));
    phaseEnergy[i % 4] += low[idx];
    phaseCount[i % 4]++;
  }
  let bestPhase = 0;
  let bestAvg = -1;
  for (let p = 0; p < 4; p++) {
    const avg = phaseCount[p] > 0 ? phaseEnergy[p] / phaseCount[p] : 0;
    if (avg > bestAvg) {
      bestAvg = avg;
      bestPhase = p;
    }
  }

  const downbeats: number[] = [];
  for (let i = bestPhase; i < beats.length; i += 4) {
    downbeats.push(beats[i]);
  }
  return { beats, downbeats };
}

function detectDrops(
  low: Float32Array,
  mid: Float32Array,
  hopSec: number,
  durationSec: number
): number[] {
  const n = low.length;
  const winBack = Math.round(6.0 / hopSec);
  const winFwd = Math.round(2.0 / hopSec);
  const minGap = Math.round(8.0 / hopSec);
  const drops: number[] = [];

  if (n < winBack + winFwd + 10) return drops;

  let lastIdx = -minGap;
  const energy = new Float32Array(n);
  for (let i = 0; i < n; i++) energy[i] = low[i] * 0.65 + mid[i] * 0.35;

  const scores: Array<{ idx: number; surge: number }> = [];
  for (let i = winBack; i < n - winFwd; i += 4) {
    let before = 0;
    for (let j = i - winBack; j < i; j += 4) before += energy[j];
    let after = 0;
    for (let j = i; j < i + winFwd; j += 4) after += energy[j];
    const bAvg = before / Math.max(1, winBack / 4);
    const aAvg = after / Math.max(1, winFwd / 4);
    const surge = aAvg - bAvg * 1.18;
    if (surge > 0.14 && aAvg > 0.42) {
      scores.push({ idx: i, surge });
    }
  }

  scores.sort((a, b) => b.surge - a.surge);
  for (const s of scores) {
    if (drops.length >= 12) break;
    const t = s.idx * hopSec;
    if (t < 2 || t > durationSec - 2) continue;
    const tooClose = drops.some((existing) => Math.abs(existing - t) < minGap * hopSec);
    if (!tooClose) drops.push(Number(t.toFixed(3)));
    lastIdx = s.idx;
  }
  void lastIdx;
  return drops.sort((a, b) => a - b);
}

/**
 * Full offline AudioBuffer analyzer extracting BPM, beat grid, downbeats,
 * onsets, drops, musical key/scale, loudness dB & normalized overview peaks.
 */
export async function analyzeAudioBuffer(
  buffer: AudioBuffer,
  fileName: string,
  onProgress?: (pct: number, stage: string) => void
): Promise<TrackAnalysis> {
  const sampleRate = buffer.sampleRate;
  const durationSec = buffer.duration;
  const totalSamples = buffer.length;
  const channels = buffer.numberOfChannels;

  onProgress?.(18, 'Mixing channels');
  await yieldFrame();

  const ch0 = buffer.getChannelData(0);
  const ch1 = channels > 1 ? buffer.getChannelData(1) : ch0;
  const mono = new Float32Array(totalSamples);
  let stereoPeak = 0;
  let sumSq = 0;

  for (let i = 0; i < totalSamples; i++) {
    const l = ch0[i];
    const r = ch1[i];
    const m = (l + r) * 0.5;
    mono[i] = m;
    const ap = Math.max(Math.abs(l), Math.abs(r));
    if (ap > stereoPeak) stereoPeak = ap;
    sumSq += m * m;
  }
  const rmsLinear = Math.sqrt(sumSq / Math.max(1, totalSamples));

  onProgress?.(38, 'Separating frequency bands');
  await yieldFrame();

  // ~100 Hz hop resolution (10 ms frames)
  const hopSamples = Math.max(128, Math.round(sampleRate * 0.01));
  const hopSec = hopSamples / sampleRate;
  const frameCount = Math.max(1, Math.floor(totalSamples / hopSamples));

  const frameLow = new Float32Array(frameCount);
  const frameMid = new Float32Array(frameCount);
  const frameHigh = new Float32Array(frameCount);
  const frameFlux = new Float32Array(frameCount);

  // Fast 1-pole crossover coefficients
  const lpLowA = 1 - Math.exp((-2 * Math.PI * 160) / sampleRate);
  const lpMidA = 1 - Math.exp((-2 * Math.PI * 2800) / sampleRate);
  let lowState = 0;
  let midState = 0;
  let prevLow = 0;
  let prevMid = 0;
  let prevHigh = 0;

  for (let f = 0; f < frameCount; f++) {
    const start = f * hopSamples;
    const end = Math.min(totalSamples, start + hopSamples);
    let eLow = 0;
    let eMid = 0;
    let eHigh = 0;

    for (let i = start; i < end; i++) {
      const x = mono[i];
      lowState += lpLowA * (x - lowState);
      midState += lpMidA * (x - midState);
      const bLow = lowState;
      const bMid = midState - lowState;
      const bHigh = x - midState;
      eLow += bLow * bLow;
      eMid += bMid * bMid;
      eHigh += bHigh * bHigh;
    }

    const inv = 1 / Math.max(1, end - start);
    const lRms = Math.sqrt(eLow * inv);
    const mRms = Math.sqrt(eMid * inv);
    const hRms = Math.sqrt(eHigh * inv);
    frameLow[f] = lRms;
    frameMid[f] = mRms;
    frameHigh[f] = hRms;

    // Half-wave rectified multi-band energy flux
    const dL = Math.max(0, lRms - prevLow);
    const dM = Math.max(0, mRms - prevMid);
    const dH = Math.max(0, hRms - prevHigh);
    frameFlux[f] = dL * 0.55 + dM * 0.3 + dH * 0.15;
    prevLow = lRms;
    prevMid = mRms;
    prevHigh = hRms;
  }

  normalizeArray(frameLow);
  normalizeArray(frameMid);
  normalizeArray(frameHigh);
  normalizeArray(frameFlux);

  onProgress?.(60, 'Detecting BPM & beat grid');
  await yieldFrame();

  const onsets = detectOnsets(frameFlux, hopSec);
  const { bpm, confidence: bpmConfidence, offsetSec: beatOffsetSec } = detectBpmAndOffset(
    frameFlux,
    frameLow,
    hopSec,
    durationSec
  );
  const { beats, downbeats } = buildBeatGrid(durationSec, bpm, beatOffsetSec, frameLow, hopSec);
  const drops = detectDrops(frameLow, frameMid, hopSec, durationSec);

  onProgress?.(80, 'Estimating key & dynamics');
  await yieldFrame();

  const tonal = analyzeKeyAndLoudness(mono, sampleRate, stereoPeak, rmsLinear);

  // Build 300-column normalized waveform & band timeline for interactive scrubbing
  const overviewBins = 300;
  const waveformPeaks = new Float32Array(overviewBins);
  const lowTimeline = new Float32Array(overviewBins);
  const midTimeline = new Float32Array(overviewBins);
  const highTimeline = new Float32Array(overviewBins);

  const samplesPerBin = Math.max(1, Math.floor(totalSamples / overviewBins));
  const framesPerBin = Math.max(1, frameCount / overviewBins);

  for (let b = 0; b < overviewBins; b++) {
    const sStart = b * samplesPerBin;
    const sEnd = Math.min(totalSamples, sStart + samplesPerBin);
    let maxAbs = 0;
    const stride = Math.max(1, Math.floor((sEnd - sStart) / 256));
    for (let i = sStart; i < sEnd; i += stride) {
      const av = Math.abs(mono[i]);
      if (av > maxAbs) maxAbs = av;
    }
    waveformPeaks[b] = maxAbs;

    const fStart = Math.floor(b * framesPerBin);
    const fEnd = Math.min(frameCount, Math.max(fStart + 1, Math.floor((b + 1) * framesPerBin)));
    let lSum = 0;
    let mSum = 0;
    let hSum = 0;
    for (let j = fStart; j < fEnd; j++) {
      lSum += frameLow[j];
      mSum += frameMid[j];
      hSum += frameHigh[j];
    }
    const fInv = 1 / Math.max(1, fEnd - fStart);
    lowTimeline[b] = lSum * fInv;
    midTimeline[b] = mSum * fInv;
    highTimeline[b] = hSum * fInv;
  }

  normalizeArray(waveformPeaks);
  onProgress?.(100, 'Ready');

  return {
    fileName,
    durationSec,
    sampleRate,
    channels,
    bpm,
    bpmConfidence,
    beatOffsetSec,
    beats,
    downbeats,
    onsets,
    drops,
    key: tonal.key,
    scale: tonal.scale,
    keyConfidence: tonal.keyConfidence,
    rmsDb: tonal.rmsDb,
    peakDb: tonal.peakDb,
    crestFactorDb: tonal.crestFactorDb,
    spectralCentroidAvg: tonal.spectralCentroidAvg,
    waveformPeaks,
    lowTimeline,
    midTimeline,
    highTimeline,
    hopSec,
    frameLow,
    frameMid,
    frameHigh,
    frameFlux,
  };
}
