import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { SyntaxstepAudioEngine } from '../audio/engine';
import { ExportedVideoInfo } from '../components/StageExportBar';
import { StudioPatch } from '../types';
import { LoggedFrame, renderVideo } from '../utils/renderVideo';
import {
  getExportBitrate,
  getExportDimensions,
} from '../utils/exporter';

export interface CaptureTrack extends MediaStreamTrack {
  requestFrame?: () => void;
}

export interface ExportDimsState {
  width: number;
  height: number;
  label: string;
  fps: number;
  blitEvery: number;
}

export interface UseVideoExporterArgs {
  audioEngine: SyntaxstepAudioEngine;
  patchRef: MutableRefObject<StudioPatch>;
  onStartAudioForExport: () => void;
}

export function useVideoExporter({
  audioEngine,
  patchRef,
  onStartAudioForExport,
}: UseVideoExporterArgs) {
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const exportVideoStreamRef = useRef<MediaStream | null>(null);
  const exportTrackRef = useRef<CaptureTrack | null>(null);
  const exportActiveRef = useRef(false);
  const exportDimsRef = useRef<ExportDimsState>({
    width: 1920,
    height: 1080,
    label: '1920×1080',
    fps: 60,
    blitEvery: 1,
  });
  const exportStartTimeRef = useRef(0);
  const exportLastTickUiRef = useRef(0);
  const exportLastPushRef = useRef(0);
  const exportFrameCounterRef = useRef(0);
  const exportRecorderRef = useRef<MediaRecorder | null>(null);
  const exportStopTimerRef = useRef<number | null>(null);
  const exportChunksRef = useRef<Blob[]>([]);

  const logRef = useRef<LoggedFrame[]>([]);
  const cancelRef = useRef(false);

  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportElapsed, setExportElapsed] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedVideo, setExportedVideo] = useState<ExportedVideoInfo | null>(null);
  const exportedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    exportedUrlRef.current = exportedVideo?.url ?? null;
  }, [exportedVideo]);

  useEffect(() => {
    return () => {
      if (exportedUrlRef.current) URL.revokeObjectURL(exportedUrlRef.current);
    };
  }, []);

  const cleanupVideoStream = useCallback(() => {
    const vs = exportVideoStreamRef.current;
    if (vs) {
      for (const track of vs.getTracks()) track.stop();
      exportVideoStreamRef.current = null;
    }
    exportTrackRef.current = null;
  }, []);

  const stopVideoExport = useCallback(() => {
    if (exportStopTimerRef.current !== null) {
      clearTimeout(exportStopTimerRef.current);
      exportStopTimerRef.current = null;
    }
    const rec = exportRecorderRef.current;
    if (!exportActiveRef.current && rec) cancelRef.current = true;
    exportActiveRef.current = false;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        cleanupVideoStream();
        setIsExportingVideo(false);
      }
    } else if (!rec) {
      setIsExportingVideo(false);
    }
  }, [cleanupVideoStream]);

  useEffect(() => {
    return () => stopVideoExport();
  }, [stopVideoExport]);

  const startVideoExport = useCallback(() => {
    setExportError(null);
    if (typeof VideoEncoder === 'undefined' || typeof MediaRecorder === 'undefined') {
      setExportError('Frame-accurate export needs current Chrome or Edge.');
      return;
    }
    const p = patchRef.current;
    const { width, height, label } = getExportDimensions(p.exportConfig.resolution, p.exportConfig.aspectRatio);
    const base = getExportDimensions('1080p', p.exportConfig.aspectRatio);
    const fps = p.exportConfig.fps;
    onStartAudioForExport();

    // Pass 1 records sound and control data only; pictures are rendered afterwards
    const stream = audioEngine.getAudioStream();
    const recorder = new MediaRecorder(new MediaStream(stream?.getAudioTracks() ?? []));
    const chunks: Blob[] = [];
    logRef.current = [];
    cancelRef.current = false;
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = async () => {
      setExportElapsed(0);
      try {
        const { blob, codec, seconds } = await renderVideo({
          log: logRef.current,
          audio: stream ? new Blob(chunks, { type: recorder.mimeType }) : null,
          width, height, baseWidth: base.width, baseHeight: base.height, fps,
          bitrate: getExportBitrate(p.exportConfig.resolution, fps),
          label: `${label} · ${p.exportConfig.aspectRatio}`,
          onProgress: setExportElapsed,
          cancelled: () => cancelRef.current,
        });
        const url = URL.createObjectURL(blob);
        setExportedVideo((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          const mbps = (blob.size * 8) / seconds / 1_000_000;
          // Named from the settings used for this render, not whatever is selected at download time
          const { resolution, aspectRatio } = p.exportConfig;
          return {
            url,
            ext: 'mp4',
            label: `${label} · ${fps}fps · ${codec} · ${seconds.toFixed(1)}s · ${mbps.toFixed(1)} Mbps`,
            sizeMb: (blob.size / (1024 * 1024)).toFixed(1),
            fileName: `syntaxstep-${p.id}-${p.seed}-${aspectRatio.replace(':', 'x')}-${resolution}-${fps}fps.mp4`,
          };
        });
      } catch (err) {
        setExportError(err instanceof Error ? err.message : 'Render failed.');
      }
      logRef.current = [];
      exportRecorderRef.current = null;
      setIsExportingVideo(false);
    };
    exportStartTimeRef.current = exportLastTickUiRef.current = performance.now();
    exportLastPushRef.current = 0;
    setExportElapsed(0);
    setIsExportingVideo(true);
    exportActiveRef.current = true;
    recorder.start(2500);
    exportRecorderRef.current = recorder;
    if (p.exportConfig.durationSec > 0)
      exportStopTimerRef.current = window.setTimeout(stopVideoExport, p.exportConfig.durationSec * 1000);
  }, [audioEngine, onStartAudioForExport, patchRef, stopVideoExport]);

  /** Called by the preview loop while capturing */
  const logFrame = useCallback((now: number, entry: Omit<LoggedFrame, 't'>) => {
    if (!exportActiveRef.current) return;
    const t = now - exportStartTimeRef.current;
    const last = logRef.current[logRef.current.length - 1];
    if (last && t - last.t < 15) return;
    const f = entry.frame;
    logRef.current.push({
      ...entry,
      t,
      frame: { ...f, leftTime: f.leftTime.slice(), rightTime: f.rightTime.slice(), spectrum: f.spectrum.slice() },
      track: entry.track ? { ...entry.track } : null,
    });
    if (now - exportLastTickUiRef.current >= 200) {
      exportLastTickUiRef.current = now;
      setExportElapsed(t / 1000);
    }
  }, []);

  const dismissExported = useCallback(() => {
    setExportedVideo((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  return {
    exportCanvasRef,
    exportCtxRef,
    exportTrackRef,
    exportActiveRef,
    exportDimsRef,
    exportStartTimeRef,
    exportLastTickUiRef,
    exportLastPushRef,
    exportFrameCounterRef,
    isExportingVideo,
    exportElapsed,
    setExportElapsed,
    exportError,
    exportedVideo,
    startVideoExport,
    logFrame,
    stopVideoExport,
    dismissExported,
  };
}
