import {
  AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality,
  canEncodeVideo, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec,
} from 'mediabunny';
import { SyntaxstepVisualEngine } from '../visuals/engine';
import { AudioFrameData, StudioPatch, TrackBeatState } from '../types';
import { getAvcCodecString } from './exporter';

export interface LoggedFrame {
  t: number; // ms since capture began
  frame: AudioFrameData;
  step: number;
  track: TrackBeatState | null;
  patch: StudioPatch;
}

/** Renders a captured performance one frame at a time, so no frame is ever dropped */
export async function renderVideo(opts: {
  log: LoggedFrame[];
  audio: Blob | null;
  width: number;
  height: number;
  baseWidth: number;
  baseHeight: number;
  fps: number;
  bitrate: number;
  label: string;
  onProgress: (seconds: number) => void;
  cancelled: () => boolean;
}): Promise<{ blob: Blob; codec: string; seconds: number }> {
  const { log, width, height, baseWidth, baseHeight, fps } = opts;
  if (!log.length) throw new Error('Nothing was captured.');
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  // An explicit bitrate: a bare quality level lets the encoder pick a different rate-control method per size
  const quality = new Quality({ bitrate: opts.bitrate });
  const avc = getAvcCodecString(width, height, fps);
  const useAvc = await canEncodeVideo('avc', { width, height, quality, fullCodecString: avc });
  const videoCodec = useAvc
    ? 'avc'
    : await getFirstEncodableVideoCodec(['hevc', 'vp9', 'av1'], { width, height, quality });
  if (!videoCodec) throw new Error(`This browser cannot encode ${width}×${height}. Use current Chrome or Edge.`);

  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: videoCodec, quality, fullCodecString: useAvc ? avc : undefined });
  output.addVideoTrack(video, { frameRate: fps });

  let buffer: AudioBuffer | null = null;
  let audio: AudioBufferSource | null = null;
  if (opts.audio?.size) {
    const decoder = new AudioContext();
    buffer = await decoder.decodeAudioData(await opts.audio.arrayBuffer());
    await decoder.close();
    const codec = await getFirstEncodableAudioCodec(['aac', 'opus']);
    if (codec) {
      audio = new AudioBufferSource({ codec, bitrate: 192_000 });
      output.addAudioTrack(audio);
    }
  }
  await output.start();
  if (audio && buffer) await audio.add(buffer);

  const engine = new SyntaxstepVisualEngine(log[0].patch.seed, log[0].patch.visual.automataRule);
  const total = Math.max(1, Math.round((log[log.length - 1].t / 1000) * fps));
  for (let i = 0, j = 0; i < total; i++) {
    if (opts.cancelled()) {
      await output.cancel();
      throw new Error('Render cancelled.');
    }
    const t = (i * 1000) / fps;
    while (j < log.length - 1 && log[j + 1].t <= t) j++;
    const e = log[j];
    ctx.setTransform(width / baseWidth, 0, 0, height / baseHeight, 0, 0);
    ctx.globalAlpha = 1;
    engine.render(ctx, baseWidth, baseHeight, e.frame, e.patch, e.step, true, false, {
      showFrameOverlay: e.patch.exportConfig.showFrameOverlay,
      exportLabel: opts.label,
      nowMs: t,
      track: e.track,
    });
    await video.add(i / fps, 1 / fps);
    if (i % 15 === 0) {
      opts.onProgress(i / fps);
      await new Promise((r) => setTimeout(r));
    }
  }
  await output.finalize();
  const codecNames: Record<string, string> = { avc: 'H.264', hevc: 'HEVC', vp9: 'VP9', av1: 'AV1' };
  return {
    blob: new Blob([output.target.buffer!], { type: 'video/mp4' }),
    codec: codecNames[videoCodec] ?? videoCodec,
    seconds: total / fps,
  };
}
