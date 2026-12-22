import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Film, Grid3x3, Square, Star } from 'lucide-react';
import {
  AspectRatioId,
  ExportFps,
  ExportSettings,
  ResolutionTier,
  StudioPatch,
  VisualMode,
} from '../types';
import { VISUAL_STYLES, getVisualStyleMeta } from '../visuals/catalog';
import { StyleBrowser } from './StyleBrowser';
import { useFavourites } from './useFavourites';
import { VintageToggle } from './VintageControls';

const VISUAL_MODES: { id: VisualMode; label: string; short: string }[] = [
  { id: 'composite', label: 'Composite', short: 'Comp' },
  { id: 'barcode', label: 'Barcode', short: 'Bar' },
  { id: 'vector', label: 'Vectorscope', short: 'Vec' },
  { id: 'helix', label: 'Helix Field', short: 'Helix' },
  { id: 'automata', label: 'Automata', short: 'CA' },
  { id: 'spectrogram', label: 'Spectrogram', short: 'Spec' },
];

const RESOLUTIONS: { id: ResolutionTier; label: string }[] = [
  { id: '1080p', label: '1080p' },
  { id: '2k', label: '2K' },
  { id: '4k', label: '4K' },
];

const ASPECTS: { id: AspectRatioId; label: string }[] = [
  { id: '16:9', label: '16:9' },
  { id: '9:16', label: '9:16' },
  { id: '4:3', label: '4:3' },
  { id: '1:1', label: '1:1' },
];

const DURATIONS: { sec: number; label: string }[] = [
  { sec: 8, label: '8s' },
  { sec: 15, label: '15s' },
  { sec: 30, label: '30s' },
  { sec: 60, label: '60s' },
  { sec: 0, label: 'Man' },
];

export interface ExportedVideoInfo {
  url: string;
  ext: string;
  label: string;
  sizeMb: string;
  fileName: string;
}

interface StageExportBarProps {
  patch: StudioPatch;
  compact: boolean;
  stageTight?: boolean;
  dimsLabel: string;
  bitrateLabel: string;
  isExportingVideo: boolean;
  exportElapsed: number;
  exportError: string | null;
  exportedVideo: ExportedVideoInfo | null;
  trackDurationSec?: number;
  onVisualChange: (updates: Partial<StudioPatch['visual']>) => void;
  onExportConfigChange: (updates: Partial<ExportSettings>) => void;
  onDisablePointerMod: () => void;
  onToggleExport: () => void;
  onDismissExported: () => void;
}

export const StageExportBar: React.FC<StageExportBarProps> = ({
  patch,
  compact,
  stageTight = false,
  dimsLabel,
  bitrateLabel,
  isExportingVideo,
  exportElapsed,
  exportError,
  exportedVideo,
  trackDurationSec,
  onVisualChange,
  onExportConfigChange,
  onDisablePointerMod,
  onToggleExport,
  onDismissExported,
}) => {
  const [browserOpen, setBrowserOpen] = useState(false);
  const [favourites, toggleFavourite] = useFavourites();
  const targetDuration = patch.exportConfig.durationSec;
  const progressPct =
    targetDuration > 0 ? Math.min(100, (exportElapsed / targetDuration) * 100) : 0;
  const activeMeta = getVisualStyleMeta(patch.visual.mode);
  const stepStyle = (delta: number) => {
    const idx = VISUAL_STYLES.findIndex((s) => s.id === patch.visual.mode);
    const nextIdx = (idx + delta + VISUAL_STYLES.length) % VISUAL_STYLES.length;
    onVisualChange({ mode: VISUAL_STYLES[nextIdx].id });
  };

  return (
    <div className="shrink-0 bg-[#000000]">
      {/* Slim Live Video Export Progress Bar */}
      {isExportingVideo && targetDuration > 0 && (
        <div className="w-full h-1 bg-[#000000] border-b border-[#ffffff]">
          <div className="h-full bg-[#ff0000]" style={{ width: `${progressPct}%` }} />
        </div>
      )}

      {/* Export Ready Strip */}
      {exportedVideo && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-1.5 border-b border-[#ff0000] bg-[#000000] text-xs">
          <span className="font-mono text-[#ffffff]">
            Ready · {exportedVideo.label} · {exportedVideo.sizeMb} MB
          </span>
          <div className="flex items-center gap-2">
            <a
              href={exportedVideo.url}
              download={exportedVideo.fileName}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#ffffff] text-[#000000] font-semibold hover:bg-[#ff0000] hover:text-[#ffffff] transition-colors"
            >
              <Download className="w-3 h-3" />
              <span>.{exportedVideo.ext}</span>
            </a>
            <button
              type="button"
              onClick={onDismissExported}
              className="px-2 py-1 border border-[#ffffff] text-[#ffffff] hover:border-[#ff0000] hover:text-[#ff0000] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {exportError && (
        <div className="px-3 py-1 border-b border-[#ff0000] bg-[#ff0000] text-[11px] font-medium text-[#ffffff]">
          {exportError}
        </div>
      )}

      {/* Row 1: Core Modes + 286-Style Picker + 4 Vintage Bat-Handle Toggle Switches */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-[#ffffff] ${
          stageTight ? 'px-3 py-1.5' : 'py-2.5'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          {VISUAL_MODES.map((m) => {
            const active = patch.visual.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onVisualChange({ mode: m.id })}
                className={`px-2 py-1 text-[11px] font-mono whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ffffff] text-[#000000] border-[#ffffff] font-semibold'
                    : 'bg-[#000000] text-[#ffffff] border-[#ffffff] hover:border-[#ff0000] hover:text-[#ff0000]'
                }`}
              >
                {stageTight ? m.short : m.label}
              </button>
            );
          })}

          <div className="flex items-center ml-1 border border-[#ff0000]">
            <button
              type="button"
              onClick={() => stepStyle(-1)}
              title="Previous style ( [ )"
              aria-label="Previous style"
              className="px-1 py-1 bg-[#000000] text-[#ff0000] hover:bg-[#ff0000] hover:text-[#ffffff] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setBrowserOpen(true)}
              className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono font-semibold whitespace-nowrap cursor-pointer border-x border-[#ff0000] max-w-[200px] ${
                !activeMeta.isCore
                  ? 'bg-[#ff0000] text-[#ffffff]'
                  : 'bg-[#000000] text-[#ff0000] hover:bg-[#ff0000] hover:text-[#ffffff]'
              }`}
            >
              <Grid3x3 className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {!activeMeta.isCore
                  ? `${activeMeta.index} ${activeMeta.label}`
                  : `Styles (${VISUAL_STYLES.length})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => toggleFavourite(activeMeta.id)}
              aria-pressed={favourites.has(activeMeta.id)}
              aria-label={`Favourite ${activeMeta.label}`}
              title={`Favourite ${activeMeta.label}`}
              className="px-1.5 py-1 border-r border-[#ff0000] bg-[#000000] text-[#ff0000] hover:bg-[#ff0000] hover:text-[#ffffff] cursor-pointer"
            >
              <Star className="w-3.5 h-3.5" fill={favourites.has(activeMeta.id) ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => stepStyle(1)}
              title="Next style ( ] )"
              aria-label="Next style"
              className="px-1 py-1 bg-[#000000] text-[#ff0000] hover:bg-[#ff0000] hover:text-[#ffffff] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Vintage Panel Toggle Bank */}
        <div className="flex items-center gap-3 shrink-0">
          <VintageToggle
            size="sm"
            checked={patch.visual.inverted}
            onChange={(next) => onVisualChange({ inverted: next })}
            label="POL"
            onText="LIGHT"
            offText="DARK"
            title="Polarity switch (I): toggle Dark / Light"
            ariaLabel="Toggle light or dark polarity"
          />
          <VintageToggle
            size="sm"
            checked={patch.visual.exclusionFlash}
            onChange={(next) => onVisualChange({ exclusionFlash: next })}
            label="FLS"
            onText="FLASH"
            offText="FLS"
            title="Beat polarity flash"
            ariaLabel="Toggle beat polarity flash"
          />
          <VintageToggle
            size="sm"
            checked={patch.exportConfig.showFrameOverlay}
            onChange={(next) => onExportConfigChange({ showFrameOverlay: next })}
            label="DATA"
            onText="DATA"
            offText="DATA"
            title="Toggle frame data telemetry overlay"
            ariaLabel="Toggle frame data overlay"
          />
          <VintageToggle
            size="sm"
            checked={patch.visual.pointerMod}
            onChange={(next) => {
              if (!next) onDisablePointerMod();
              onVisualChange({ pointerMod: next });
            }}
            label="PTR"
            onText="PTR"
            offText="PTR"
            title="Toggle XY pointer modulation"
            ariaLabel="Toggle pointer modulation"
          />
        </div>
      </div>

      {/* Row 2: Resolution / Aspect / FPS / Duration / Export */}
      {!compact && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-[#ffffff] ${
            stageTight ? 'px-3 py-1.5' : 'py-2.5'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-[#ffffff]">
              {RESOLUTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onExportConfigChange({ resolution: r.id })}
                  className={`px-2 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                    patch.exportConfig.resolution === r.id
                      ? 'bg-[#ffffff] text-[#000000] font-semibold'
                      : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex items-center border border-[#ffffff]">
              {ASPECTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onExportConfigChange({ aspectRatio: a.id })}
                  className={`px-2 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                    patch.exportConfig.aspectRatio === a.id
                      ? 'bg-[#ffffff] text-[#000000] font-semibold'
                      : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>

            <div className="flex items-center border border-[#ffffff]">
              {([60, 30] as ExportFps[]).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => onExportConfigChange({ fps })}
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                    patch.exportConfig.fps === fps
                      ? 'bg-[#ffffff] text-[#000000] font-semibold'
                      : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                  }`}
                >
                  {fps}
                </button>
              ))}
            </div>

            <div className="flex items-center border border-[#ffffff]">
              {DURATIONS.map((d) => (
                <button
                  key={d.sec}
                  type="button"
                  onClick={() => onExportConfigChange({ durationSec: d.sec })}
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                    patch.exportConfig.durationSec === d.sec
                      ? 'bg-[#ffffff] text-[#000000] font-semibold'
                      : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
              {trackDurationSec && trackDurationSec > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onExportConfigChange({ durationSec: Math.ceil(trackDurationSec) })
                  }
                  className={`px-2 py-1 text-[11px] font-mono cursor-pointer transition-colors border-l border-[#ffffff] ${
                    patch.exportConfig.durationSec === Math.ceil(trackDurationSec)
                      ? 'bg-[#ff0000] text-[#ffffff] font-semibold'
                      : 'bg-[#000000] text-[#ff0000] hover:bg-[#ff0000] hover:text-[#ffffff]'
                  }`}
                >
                  Trk
                </button>
              )}
            </div>

            <span className="font-mono text-[10px] tabular-nums text-[#ff0000] whitespace-nowrap hidden xl:inline">
              {dimsLabel} · {bitrateLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleExport}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              isExportingVideo
                ? 'bg-[#ff0000] border-[#ff0000] text-[#ffffff] hover:bg-[#000000] hover:text-[#ff0000]'
                : 'bg-[#ffffff] border-[#ffffff] text-[#000000] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff]'
            }`}
          >
            {isExportingVideo ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Film className="w-3 h-3" />
                <span>Export {patch.exportConfig.fps}fps</span>
              </>
            )}
          </button>
        </div>
      )}

      {browserOpen && (
        <StyleBrowser
          activeMode={patch.visual.mode}
          onSelect={(mode) => onVisualChange({ mode })}
          onClose={() => setBrowserOpen(false)}
        />
      )}
    </div>
  );
};
