import { AudioFrameData } from '../types';

export interface PulseState {
  sub: number;
  click: number;
  tone: number;
  noise: number;
  grain: number;
  byte: number;
  lastRatio: number;
}

export interface AnalysisBuffers {
  leftTime: Float32Array<ArrayBuffer>;
  rightTime: Float32Array<ArrayBuffer>;
  spectrum: Uint8Array<ArrayBuffer>;
}

/** Real-time Meyda-style feature extraction + stereo waveform sampling */
export function computeAudioFrame(
  isPlaying: boolean,
  analyserLeft: AnalyserNode | null,
  analyserRight: AnalyserNode | null,
  analyserMix: AnalyserNode | null,
  buffers: AnalysisBuffers,
  pulses: PulseState,
  dtScale = 1
): AudioFrameData {
  pulses.sub *= Math.pow(0.88, dtScale);
  pulses.click *= Math.pow(0.78, dtScale);
  pulses.tone *= Math.pow(0.85, dtScale);
  pulses.noise *= Math.pow(0.82, dtScale);
  pulses.grain *= Math.pow(0.86, dtScale);
  pulses.byte *= Math.pow(0.8, dtScale);

  const { leftTime, rightTime, spectrum } = buffers;
  let peakLevel = 0;
  let rmsSum = 0;
  let subEnergy = 0;
  let midEnergy = 0;
  let highEnergy = 0;
  let spectralCentroid = 0;
  let spectralFlatness = 0;
  let zeroCrossingRate = 0;
  let phaseCorrelation = 1;

  if (isPlaying && analyserLeft && analyserRight && analyserMix) {
    analyserLeft.getFloatTimeDomainData(leftTime);
    analyserRight.getFloatTimeDomainData(rightTime);
    analyserMix.getByteFrequencyData(spectrum);

    let dotLR = 0;
    let powL = 0;
    let powR = 0;
    let zc = 0;
    const len = leftTime.length;

    for (let i = 0; i < len; i++) {
      const lRaw = leftTime[i];
      const rRaw = rightTime[i];
      const l = Number.isFinite(lRaw) ? lRaw : 0;
      const r = Number.isFinite(rRaw) ? rRaw : 0;
      const absMax = Math.max(Math.abs(l), Math.abs(r));
      if (absMax > peakLevel) peakLevel = absMax;
      rmsSum += (l * l + r * r) * 0.5;
      dotLR += l * r;
      powL += l * l;
      powR += r * r;
      if (i > 0 && (l >= 0) !== (leftTime[i - 1] >= 0)) zc++;
    }
    zeroCrossingRate = Math.min(1, zc / (len * 0.25));
    const denom = Math.sqrt(powL * powR);
    phaseCorrelation = denom > 1e-6 ? Math.max(-1, Math.min(1, dotLR / denom)) : 1;

    const sLen = spectrum.length;
    let magSum = 0;
    let weightedSum = 0;
    let logSum = 0;
    for (let i = 0; i < sLen; i++) {
      const v = spectrum[i] / 255;
      magSum += v;
      weightedSum += v * i;
      logSum += Math.log(Math.max(1e-4, v));
      if (i < 12) subEnergy += v;
      else if (i < 64) midEnergy += v;
      else if (i < 180) highEnergy += v;
    }
    subEnergy /= 12;
    midEnergy /= 52;
    highEnergy /= 116;
    spectralCentroid = magSum > 0.01 ? weightedSum / (magSum * sLen) : 0;
    const geoMean = Math.exp(logSum / sLen);
    const arithMean = Math.max(1e-4, magSum / sLen);
    spectralFlatness = Math.min(1, geoMean / arithMean);
  } else {
    const t = performance.now() * 0.0012;
    const len = leftTime.length;
    for (let i = 0; i < len; i++) {
      const phase = (i / len) * Math.PI * 2;
      leftTime[i] =
        Math.sin(phase * 3 + t * 0.9) * 0.36 + Math.sin(phase * 7 - t * 0.4) * 0.14;
      rightTime[i] =
        Math.cos(phase * 2 - t * 0.7) * 0.36 + Math.sin(phase * 5 + t * 0.5) * 0.14;
    }
    for (let i = 0; i < spectrum.length; i++) {
      const wave = 0.5 + 0.5 * Math.sin(i * 0.18 + t * 2.2) * Math.cos(i * 0.07 - t);
      spectrum[i] = Math.floor(wave * 75);
    }
    subEnergy = 0.2 + 0.1 * Math.sin(t * 1.3);
    midEnergy = 0.16 + 0.08 * Math.sin(t * 0.8);
    highEnergy = 0.14 + 0.08 * Math.cos(t * 2.1);
    spectralCentroid = 0.32 + 0.12 * Math.sin(t * 0.6);
    spectralFlatness = 0.18;
    zeroCrossingRate = 0.12;
    phaseCorrelation = Math.cos(t * 0.35) * 0.55;
  }

  return {
    leftTime,
    rightTime,
    spectrum,
    peakLevel,
    rmsLevel: Math.sqrt(rmsSum / leftTime.length),
    subEnergy,
    midEnergy,
    highEnergy,
    spectralCentroid,
    spectralFlatness,
    zeroCrossingRate,
    phaseCorrelation,
    clickPulse: pulses.click,
    tonePulse: pulses.tone,
    noisePulse: pulses.noise,
    subPulse: pulses.sub,
    grainPulse: pulses.grain,
    bytePulse: pulses.byte,
    lastRatio: pulses.lastRatio,
  };
}
