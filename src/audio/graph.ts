import { StudioPatch } from '../types';
import { makeBitcrushCurve } from './dsp';

export interface MasterAudioGraph {
  busInput: GainNode;
  crushNode: WaveShaperNode;
  delayL: DelayNode;
  delayR: DelayNode;
  delayFbL: GainNode;
  delayFbR: GainNode;
  delayWet: GainNode;
  convolver: ConvolverNode;
  reverbWet: GainNode;
  dcBlocker: BiquadFilterNode;
  limiter: DynamicsCompressorNode;
  masterGain: GainNode;
  splitter: ChannelSplitterNode;
  analyserLeft: AnalyserNode;
  analyserRight: AnalyserNode;
  analyserMix: AnalyserNode;
  recordDest: MediaStreamAudioDestinationNode;
  droneGain: GainNode;
  droneOscL: OscillatorNode;
  droneOscR: OscillatorNode;
}

export function createMasterAudioGraph(
  ctx: AudioContext,
  patch: StudioPatch
): MasterAudioGraph {
  const busInput = ctx.createGain();
  busInput.gain.value = 1.0;

  const crushNode = ctx.createWaveShaper();
  crushNode.curve = makeBitcrushCurve(patch.synth.fx.bitcrushBits);

  const delayL = ctx.createDelay(0.6);
  const delayR = ctx.createDelay(0.6);
  const delayFbL = ctx.createGain();
  const delayFbR = ctx.createGain();
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 6200;
  const delayMerger = ctx.createChannelMerger(2);
  const delayWet = ctx.createGain();

  const dSec = Math.max(0.015, patch.synth.fx.delayMs / 1000);
  delayL.delayTime.value = dSec;
  delayR.delayTime.value = dSec * 1.333;
  delayFbL.gain.value = patch.synth.fx.delayFeedback;
  delayFbR.gain.value = patch.synth.fx.delayFeedback;
  delayWet.gain.value = patch.synth.fx.delayMix;

  const convolver = ctx.createConvolver();
  const reverbWet = ctx.createGain();
  reverbWet.gain.value = patch.synth.fx.reverbMix;

  const dcBlocker = ctx.createBiquadFilter();
  dcBlocker.type = 'highpass';
  dcBlocker.frequency.value = 22;
  dcBlocker.Q.value = 0.707;

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -7;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.09;

  const masterGain = ctx.createGain();
  masterGain.gain.value = patch.masterVolume * 0.84;

  const splitter = ctx.createChannelSplitter(2);
  const analyserLeft = ctx.createAnalyser();
  const analyserRight = ctx.createAnalyser();
  const analyserMix = ctx.createAnalyser();
  analyserLeft.fftSize = 1024;
  analyserRight.fftSize = 1024;
  analyserMix.fftSize = 512;
  analyserMix.smoothingTimeConstant = 0.42;

  const recordDest = ctx.createMediaStreamDestination();

  busInput.connect(crushNode);
  crushNode.connect(dcBlocker);

  crushNode.connect(delayFilter);
  delayFilter.connect(delayL);
  delayL.connect(delayFbL);
  delayFbL.connect(delayR);
  delayR.connect(delayFbR);
  delayFbR.connect(delayL);
  delayL.connect(delayMerger, 0, 0);
  delayR.connect(delayMerger, 0, 1);
  delayMerger.connect(delayWet);
  delayWet.connect(dcBlocker);

  crushNode.connect(convolver);
  convolver.connect(reverbWet);
  reverbWet.connect(dcBlocker);

  dcBlocker.connect(limiter);
  limiter.connect(masterGain);
  masterGain.connect(analyserMix);
  masterGain.connect(splitter);
  splitter.connect(analyserLeft, 0);
  splitter.connect(analyserRight, 1);
  masterGain.connect(ctx.destination);
  masterGain.connect(recordDest);

  // Helix beating-sine drone bed
  const droneGain = ctx.createGain();
  droneGain.gain.value = 0;

  const oscL = ctx.createOscillator();
  const oscR = ctx.createOscillator();
  const panL = ctx.createStereoPanner();
  const panR = ctx.createStereoPanner();
  oscL.type = 'sine';
  oscR.type = 'sine';
  panL.pan.value = -0.84;
  panR.pan.value = 0.84;

  oscL.connect(panL);
  oscR.connect(panR);
  panL.connect(droneGain);
  panR.connect(droneGain);
  droneGain.connect(limiter);

  oscL.frequency.value = patch.synth.drone.freqHz;
  oscR.frequency.value = patch.synth.drone.freqHz + patch.synth.drone.detuneHz;
  oscL.start();
  oscR.start();

  return {
    busInput,
    crushNode,
    delayL,
    delayR,
    delayFbL,
    delayFbR,
    delayWet,
    convolver,
    reverbWet,
    dcBlocker,
    limiter,
    masterGain,
    splitter,
    analyserLeft,
    analyserRight,
    analyserMix,
    recordDest,
    droneGain,
    droneOscL: oscL,
    droneOscR: oscR,
  };
}
