const PITCH_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Krumhansl-Schmuckler tonal hierarchy profiles (used in Essentia & librosa MIR pipelines)
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

export interface TonalLoudnessSummary {
  key: string;
  scale: 'major' | 'minor';
  keyConfidence: number;
  rmsDb: number;
  peakDb: number;
  crestFactorDb: number;
  spectralCentroidAvg: number;
}

function goertzelPower(frame: Float32Array, sampleRate: number, freqHz: number): number {
  const n = frame.length;
  const k = (freqHz * n) / sampleRate;
  const omega = (2 * Math.PI * k) / n;
  const coeff = 2 * Math.cos(omega);
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < n; i++) {
    s0 = frame[i] + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  const real = s1 - s2 * Math.cos(omega);
  const imag = s2 * Math.sin(omega);
  return Math.max(0, real * real + imag * imag);
}

function pearsonCorrelation(a: Float64Array, b: number[], offset: number): number {
  const n = 12;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[(i + offset) % n];
    sumB += b[i];
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[(i + offset) % n] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const denom = Math.sqrt(denA * denB);
  return denom > 1e-9 ? num / denom : 0;
}

/**
 * Estimates musical key/scale via 12-bin Goertzel chromagram correlated
 * against Krumhansl-Schmuckler major/minor profiles, plus RMS/Peak/Crest dB.
 */
export function analyzeKeyAndLoudness(
  mono: Float32Array,
  sampleRate: number,
  stereoPeak: number,
  rmsLinear: number
): TonalLoudnessSummary {
  const peakSafe = Math.max(1e-6, stereoPeak);
  const rmsSafe = Math.max(1e-6, rmsLinear);
  const peakDb = 20 * Math.log10(peakSafe);
  const rmsDb = 20 * Math.log10(rmsSafe);
  const crestFactorDb = Math.max(0, peakDb - rmsDb);

  // Downsample window size so Goertzel stays snappy on 44.1/48kHz audio
  const decimate = sampleRate > 32000 ? 4 : sampleRate > 16000 ? 2 : 1;
  const dsRate = sampleRate / decimate;
  const winLen = 1024;
  const chroma = new Float64Array(12);
  const win = new Float32Array(winLen);
  const hann = new Float32Array(winLen);
  for (let i = 0; i < winLen; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winLen - 1)));
  }

  const maxStart = mono.length - winLen * decimate;
  let centroidAccum = 0;
  let centroidCount = 0;

  if (maxStart > 0) {
    // Sample up to 44 windows from the inner 10%–90% of the track
    const sampleCount = Math.min(44, Math.max(8, Math.floor(maxStart / (winLen * decimate))));
    const startFloor = Math.floor(maxStart * 0.1);
    const span = Math.max(1, Math.floor(maxStart * 0.8));

    // Precompute target frequencies spanning C2–B5 (48 semitones)
    const freqs: Array<{ pc: number; hz: number }> = [];
    for (let midi = 36; midi <= 83; midi++) {
      const hz = 440 * Math.pow(2, (midi - 69) / 12);
      if (hz < dsRate * 0.44) {
        freqs.push({ pc: midi % 12, hz });
      }
    }

    for (let w = 0; w < sampleCount; w++) {
      const offset = startFloor + Math.floor((w / sampleCount) * span);
      let energy = 0;
      let zc = 0;
      let prev = 0;
      for (let i = 0; i < winLen; i++) {
        const v = mono[offset + i * decimate];
        energy += v * v;
        if (i > 0 && (v >= 0) !== (prev >= 0)) zc++;
        prev = v;
        win[i] = v * hann[i];
      }
      if (energy / winLen < rmsLinear * rmsLinear * 0.15) continue;

      centroidAccum += (zc / (2 * winLen)) * dsRate;
      centroidCount++;

      for (let f = 0; f < freqs.length; f++) {
        const p = Math.sqrt(goertzelPower(win, dsRate, freqs[f].hz));
        chroma[freqs[f].pc] += p;
      }
    }
  }

  let bestKeyIdx = 0;
  let bestScale: 'major' | 'minor' = 'minor';
  let bestCorr = -Infinity;
  let secondCorr = -Infinity;

  for (let shift = 0; shift < 12; shift++) {
    const maj = pearsonCorrelation(chroma, MAJOR_PROFILE, shift);
    if (maj > bestCorr) {
      secondCorr = bestCorr;
      bestCorr = maj;
      bestKeyIdx = shift;
      bestScale = 'major';
    } else if (maj > secondCorr) {
      secondCorr = maj;
    }
    const min = pearsonCorrelation(chroma, MINOR_PROFILE, shift);
    if (min > bestCorr) {
      secondCorr = bestCorr;
      bestCorr = min;
      bestKeyIdx = shift;
      bestScale = 'minor';
    } else if (min > secondCorr) {
      secondCorr = min;
    }
  }

  const margin = Math.max(0, bestCorr - secondCorr);
  const rawConf = Math.max(0, Math.min(1, bestCorr * 0.65 + margin * 2.2));
  const spectralCentroidAvg =
    centroidCount > 0 ? Math.round(Math.max(120, Math.min(12000, centroidAccum / centroidCount))) : 1200;

  return {
    key: PITCH_NAMES[bestKeyIdx],
    scale: bestScale,
    keyConfidence: Math.round(rawConf * 100),
    rmsDb: Number(rmsDb.toFixed(1)),
    peakDb: Number(peakDb.toFixed(1)),
    crestFactorDb: Number(crestFactorDb.toFixed(1)),
    spectralCentroidAvg,
  };
}
