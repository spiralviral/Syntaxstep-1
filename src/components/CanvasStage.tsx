import React, { useEffect, useRef, useState } from 'react';
import { Camera, Maximize2, Minimize2 } from 'lucide-react';
import { SyntaxstepAudioEngine } from '../audio/engine';
import { SyntaxstepTrackPlayer } from '../audio/trackPlayer';
import { useVideoExporter } from '../hooks/useVideoExporter';
import { AudioSourceMode, ExportSettings, StudioPatch } from '../types';
import {
  formatDuration,
  getAspectNumeric,
  getExportDimensions,
  getExportBitrate,
} from '../utils/exporter';
import { SyntaxstepVisualEngine } from '../visuals/engine';
import { StageExportBar } from './StageExportBar';

interface CanvasStageProps {
  audioEngine: SyntaxstepAudioEngine;
  trackPlayer?: SyntaxstepTrackPlayer;
  sourceMode?: AudioSourceMode;
  trackDurationSec?: number;
  patch: StudioPatch;
  currentStep: number;
  isPlaying: boolean;
  compact?: boolean;
  fillHeight?: boolean;
  onStartAudioForExport: () => void;
  onVisualChange: (updates: Partial<StudioPatch['visual']>) => void;
  onExportConfigChange: (updates: Partial<ExportSettings>) => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  audioEngine,
  trackPlayer,
  sourceMode = 'synth',
  trackDurationSec,
  patch,
  currentStep,
  isPlaying,
  compact = false,
  fillHeight = false,
  onStartAudioForExport,
  onVisualChange,
  onExportConfigChange,
}) => {
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visualEngineRef = useRef<SyntaxstepVisualEngine | null>(null);

  const patchRef = useRef(patch);
  const stepRef = useRef(currentStep);
  const playingRef = useRef(isPlaying);
  const trackPlayerRef = useRef(trackPlayer);
  const sourceModeRef = useRef(sourceMode);
  patchRef.current = patch;
  stepRef.current = currentStep;
  playingRef.current = isPlaying;
  trackPlayerRef.current = trackPlayer;
  sourceModeRef.current = sourceMode;

  const exporter = useVideoExporter({
    audioEngine,
    patchRef,
    onStartAudioForExport,
  });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pointer, setPointer] = useState<{ x: number; y: number; inside: boolean }>({
    x: 0.5,
    y: 0.5,
    inside: false,
  });

  const dims = getExportDimensions(
    patch.exportConfig.resolution,
    patch.exportConfig.aspectRatio
  );
  const aspectNumeric = getAspectNumeric(patch.exportConfig.aspectRatio);
  const targetMbps = getExportBitrate(patch.exportConfig.resolution, patch.exportConfig.fps) / 1_000_000;

  // Main preview & single-pass export animation loop
  useEffect(() => {
    if (!visualEngineRef.current) {
      visualEngineRef.current = new SyntaxstepVisualEngine(
        patchRef.current.seed,
        patchRef.current.visual.automataRule
      );
    }

    const canvas = canvasRef.current;
    const frameEl = frameRef.current;
    if (!canvas || !frameEl) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let width = 800;
    let height = 450;

    const resize = () => {
      const rect = frameEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(160, Math.floor(rect.width));
      height = Math.max(160, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(frameEl);

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let lastSampleNow = 0;

    const loop = (now: number) => {
      const p = patchRef.current;
      const tp = trackPlayerRef.current;
      const baseDims = getExportDimensions('1080p', p.exportConfig.aspectRatio);
      const edims = getExportDimensions(p.exportConfig.resolution, p.exportConfig.aspectRatio);
      const overlayLabel = `${edims.label} · ${p.exportConfig.aspectRatio}`;
      const reduced = motionQuery.matches;

      if (visualEngineRef.current) {
        const dtMs = lastSampleNow > 0 ? now - lastSampleNow : 1000 / 60;
        lastSampleNow = now;
        const dtScale = Math.max(0.2, Math.min(3.0, dtMs / (1000 / 60)));

        const beatState = tp?.syncReactivePulses() ?? null;
        const frame = audioEngine.sampleFrame(dtScale);
        const liveStep = audioEngine.getCurrentStep();
        const trackStep =
          beatState && (sourceModeRef.current === 'track' || liveStep < 0) && tp?.getIsPlaying()
            ? beatState.beatIndex % p.stepCount
            : -1;
        const activeStep = trackStep >= 0 ? trackStep : liveStep >= 0 ? liveStep : stepRef.current;

        exporter.logFrame(now, { frame, step: activeStep, track: trackStep >= 0 ? beatState : null, patch: p });

        ctx.setTransform(
          canvas.width / baseDims.width,
          0,
          0,
          canvas.height / baseDims.height,
          0,
          0
        );
        ctx.globalAlpha = 1;
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';

        visualEngineRef.current.render(
          ctx,
          baseDims.width,
          baseDims.height,
          frame,
          p,
          activeStep,
          playingRef.current || exporter.exportActiveRef.current,
          reduced,
          {
            showFrameOverlay: p.exportConfig.showFrameOverlay,
            exportLabel: overlayLabel,
            nowMs: now,
              track: trackStep >= 0 ? beatState : null,
          }
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioEngine]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleSnapshot = () => {
    const p = patchRef.current;
    const { width, height, label } = getExportDimensions(
      p.exportConfig.resolution,
      p.exportConfig.aspectRatio
    );
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const octx = offscreen.getContext('2d', { alpha: false });
    if (!octx) return;

    const baseDims = getExportDimensions('1080p', p.exportConfig.aspectRatio);
    const engine = visualEngineRef.current ?? new SyntaxstepVisualEngine(p.seed, p.visual.automataRule);
    const frame = audioEngine.sampleFrame(0);
    const activeStep = audioEngine.getCurrentStep();
    octx.setTransform(width / baseDims.width, 0, 0, height / baseDims.height, 0, 0);
    engine.render(
      octx,
      baseDims.width,
      baseDims.height,
      frame,
      p,
      activeStep >= 0 ? activeStep : stepRef.current,
      playingRef.current,
      false,
      {
        showFrameOverlay: p.exportConfig.showFrameOverlay,
        exportLabel: `${label} · ${p.exportConfig.aspectRatio}`,
        freezeTime: true,
      }
    );

    const a = document.createElement('a');
    a.href = offscreen.toDataURL('image/png');
    a.download = `syntaxstep-${p.id}-${p.seed}-${width}x${height}.png`;
    a.click();
  };

  const handleToggleFullscreen = async () => {
    const el = stageWrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) await el.requestFullscreen?.();
    else await document.exitFullscreen?.();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setPointer({ x, y, inside: true });
    if (patch.visual.pointerMod) audioEngine.setPointerMod(true, x, y);
  };

  const handlePointerLeave = () => {
    setPointer((prev) => ({ ...prev, inside: false }));
    audioEngine.setPointerMod(false, 0.5, 0.5);
  };

  const inverted = patch.visual.inverted;
  const maxStageHeight = compact ? 300 : isFullscreen ? window.innerHeight - 24 : 540;
  const targetDuration = patch.exportConfig.durationSec;

  return (
    <div className={`flex flex-col w-full ${fillHeight ? 'flex-1 min-h-0' : ''}`}>
      <div
        ref={stageWrapperRef}
        className={`w-full flex items-center justify-center bg-[#000000] relative ${
          fillHeight
            ? 'flex-1 min-h-[240px] border-b border-[#ffffff] p-2'
            : 'border border-[#ffffff] p-3 md:p-5'
        } ${isFullscreen ? 'h-screen border-0' : ''}`}
        style={fillHeight ? undefined : { minHeight: compact ? '260px' : '360px' }}
      >
        <div
          ref={frameRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className={`relative overflow-hidden border cursor-crosshair select-none ${
            inverted ? 'bg-[#ffffff] border-[#000000]' : 'bg-[#000000] border-[#ffffff]'
          }`}
          style={
            fillHeight && !isFullscreen
              ? {
                  aspectRatio: `${aspectNumeric}`,
                  height: '100%',
                  width: 'auto',
                  maxWidth: '100%',
                  maxHeight: '100%',
                }
              : {
                  aspectRatio: `${aspectNumeric}`,
                  height:
                    compact ||
                    patch.exportConfig.aspectRatio === '9:16' ||
                    patch.exportConfig.aspectRatio === '1:1'
                      ? `min(${maxStageHeight}px, 60vh)`
                      : undefined,
                  width:
                    compact ||
                    patch.exportConfig.aspectRatio === '9:16' ||
                    patch.exportConfig.aspectRatio === '1:1'
                      ? 'auto'
                      : '100%',
                  maxWidth: '100%',
                  maxHeight: `${maxStageHeight}px`,
                }
          }
        >
          <canvas ref={canvasRef} className="block w-full h-full" />

          {pointer.inside && (
            <div className="pointer-events-none absolute inset-0">
              <div
                className="absolute top-0 bottom-0 w-px bg-[#ff0000]"
                style={{ left: `${pointer.x * 100}%` }}
              />
              <div
                className="absolute left-0 right-0 h-px bg-[#ff0000]"
                style={{ top: `${pointer.y * 100}%` }}
              />
              <div
                className="absolute font-mono text-[10px] tabular-nums px-1.5 py-0.5 bg-[#ff0000] text-[#ffffff]"
                style={{
                  left: `min(calc(100% - 104px), calc(${pointer.x * 100}% + 8px))`,
                  top: `max(6px, calc(${pointer.y * 100}% - 22px))`,
                }}
              >
                {pointer.x.toFixed(2)}, {pointer.y.toFixed(2)}
              </div>
            </div>
          )}

          {exporter.isExportingVideo && (
            <div className="absolute top-3 left-3 flex items-center gap-2 bg-[#ff0000] text-[#ffffff] px-2.5 py-1 font-mono text-[11px] tabular-nums font-semibold">
              <span>REC</span>
              <span>{formatDuration(exporter.exportElapsed)}</span>
              {targetDuration > 0 && <span>/ {formatDuration(targetDuration)}</span>}
            </div>
          )}

          <div className="absolute bottom-2.5 right-3 flex items-center gap-1">
            <button
              type="button"
              onClick={handleSnapshot}
              title={`Save ${dims.label} PNG snapshot`}
              aria-label={`Save ${dims.label} PNG snapshot`}
              className={`p-1.5 border transition-colors cursor-pointer ${
                inverted
                  ? 'border-[#000000] bg-[#ffffff] text-[#000000] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff]'
                  : 'border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff]'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen stage'}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen stage'}
              className={`p-1.5 border transition-colors cursor-pointer ${
                inverted
                  ? 'border-[#000000] bg-[#ffffff] text-[#000000] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff]'
                  : 'border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff]'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      <StageExportBar
        patch={patch}
        compact={compact}
        stageTight={fillHeight}
        dimsLabel={dims.label}
        bitrateLabel={`${targetMbps} Mbps target`}
        isExportingVideo={exporter.isExportingVideo}
        exportElapsed={exporter.exportElapsed}
        exportError={exporter.exportError}
        exportedVideo={exporter.exportedVideo}
        trackDurationSec={trackDurationSec}
        onVisualChange={onVisualChange}
        onExportConfigChange={onExportConfigChange}
        onDisablePointerMod={() => audioEngine.setPointerMod(false, 0.5, 0.5)}
        onToggleExport={
          exporter.isExportingVideo ? exporter.stopVideoExport : exporter.startVideoExport
        }
        onDismissExported={exporter.dismissExported}
      />
    </div>
  );
};
