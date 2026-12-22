/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { SyntaxstepAudioEngine } from './audio/engine';
import { CanvasStage } from './components/CanvasStage';
import { ReferencesView } from './components/ReferencesView';
import { SequencerView } from './components/SequencerView';
import { StageMatrixRack, StageSideRack } from './components/StageDeck';
import { SynthesisView } from './components/SynthesisView';
import { TrackDeck } from './components/TrackDeck';
import {
  BUILTIN_PRESETS,
  DEFAULT_EXPORT_SETTINGS,
  applySeedToPatch,
  clonePatch,
  createEmptySteps,
} from './data/presets';
import { useTrackController } from './hooks/useTrackController';
import { AppView, ChannelId, ExportSettings, StudioPatch, VisualMode } from './types';
import { generateSeedCode } from './utils/prng';
import { VISUAL_STYLES } from './visuals/catalog';

const STORAGE_CUSTOM_PRESETS = 'syntaxstep_custom_presets_v2';
const STORAGE_ACTIVE_PATCH = 'syntaxstep_active_patch_v2';
const STORAGE_BPM_LOCKED = 'syntaxstep_bpm_locked_v1';

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'stage', label: 'Stage' },
  { id: 'sequencer', label: 'Sequencer' },
  { id: 'synthesis', label: 'Synthesis' },
  { id: 'references', label: 'References' },
];

function normalizePatch(raw: Partial<StudioPatch> | null | undefined): StudioPatch {
  const base = clonePatch(BUILTIN_PRESETS[0]);
  if (!raw || !raw.patterns || !raw.synth || !raw.visual) return base;
  return {
    ...base,
    ...raw,
    seed: raw.seed || base.seed,
    patterns: {
      sub: raw.patterns.sub ?? base.patterns.sub,
      click: raw.patterns.click ?? base.patterns.click,
      tone: raw.patterns.tone ?? base.patterns.tone,
      noise: raw.patterns.noise ?? base.patterns.noise,
      grain: raw.patterns.grain ?? createEmptySteps(),
      byte: raw.patterns.byte ?? createEmptySteps(),
    },
    synth: {
      sub: { ...base.synth.sub, ...raw.synth.sub },
      click: { ...base.synth.click, ...raw.synth.click },
      tone: { ...base.synth.tone, ...raw.synth.tone },
      noise: { ...base.synth.noise, ...raw.synth.noise },
      grain: { ...base.synth.grain, ...raw.synth.grain },
      byte: { ...base.synth.byte, ...raw.synth.byte },
      drone: { ...base.synth.drone, ...raw.synth.drone },
      fx: { ...base.synth.fx, ...raw.synth.fx },
    },
    visual: { ...base.visual, ...raw.visual },
    exportConfig: { ...DEFAULT_EXPORT_SETTINGS, ...raw.exportConfig },
  };
}

function loadCustomPresets(): StudioPatch[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_PRESETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizePatch) : [];
  } catch {
    return [];
  }
}

function loadInitialPatch(): StudioPatch {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_PATCH);
    if (raw) return normalizePatch(JSON.parse(raw) as Partial<StudioPatch>);
  } catch {
    // ignore storage parse failure
  }
  return clonePatch(BUILTIN_PRESETS[0]);
}

export default function App() {
  const [view, setView] = useState<AppView>('stage');
  const [customPresets, setCustomPresets] = useState<StudioPatch[]>(loadCustomPresets);
  const [patch, setPatch] = useState<StudioPatch>(loadInitialPatch);
  const [seedInput, setSeedInput] = useState(patch.seed);
  const [bpmLocked, setBpmLocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_BPM_LOCKED) === '1';
    } catch {
      return false;
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);

  const engineRef = useRef<SyntaxstepAudioEngine | null>(null);
  if (!engineRef.current) engineRef.current = new SyntaxstepAudioEngine(patch);

  const syncPatchBpm = useCallback((bpm: number) => {
    setPatch((prev) => ({ ...prev, bpm: Math.max(40, Math.min(240, bpm)) }));
  }, []);

  const track = useTrackController({
    engineRef,
    setIsPlaying,
    onSyncPatchBpm: syncPatchBpm,
  });

  const allPresets = useMemo(
    () => [...BUILTIN_PRESETS, ...customPresets],
    [customPresets]
  );

  useEffect(() => {
    setSeedInput(patch.seed);
  }, [patch.seed]);

  useEffect(() => {
    const engine = engineRef.current!;
    engine.setCallbacks({
      onStepChange: (step) => setCurrentStep(step),
      onTuringMutate: (ch, step) => {
        setPatch((prev) => {
          const next = prev.patterns[ch].map((c) => ({ ...c }));
          if (next[step]) next[step].active = !next[step].active;
          return { ...prev, patterns: { ...prev.patterns, [ch]: next } };
        });
      },
    });
  }, []);

  useEffect(() => {
    engineRef.current?.updatePatch(patch);
    try {
      localStorage.setItem(STORAGE_ACTIVE_PATCH, JSON.stringify(patch));
    } catch {
      // ignore quota errors
    }
  }, [patch]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_PRESETS, JSON.stringify(customPresets));
    } catch {
      // ignore quota errors
    }
  }, [customPresets]);

  useEffect(() => {
    return () => engineRef.current?.dispose();
  }, []);

  const handlePatchChange = useCallback(
    (updater: (prev: StudioPatch) => StudioPatch) => setPatch((prev) => updater(prev)),
    []
  );

  const handleVisualChange = useCallback(
    (updates: Partial<StudioPatch['visual']>) =>
      setPatch((prev) => ({ ...prev, visual: { ...prev.visual, ...updates } })),
    []
  );

  const handleExportConfigChange = useCallback(
    (updates: Partial<ExportSettings>) =>
      setPatch((prev) => ({
        ...prev,
        exportConfig: { ...prev.exportConfig, ...updates },
      })),
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BPM_LOCKED, bpmLocked ? '1' : '0');
    } catch {
      // ignore quota errors
    }
  }, [bpmLocked]);

  const handleToggleBpmLock = useCallback(() => {
    setBpmLocked((prev) => !prev);
  }, []);

  const handleApplySeed = useCallback(
    (nextSeed: string) => {
      const clean = nextSeed.trim() || generateSeedCode();
      setPatch((prev) => applySeedToPatch(prev, clean, bpmLocked));
      setSeedInput(clean);
    },
    [bpmLocked]
  );

  const loadPreset = useCallback((preset: StudioPatch) => {
    setPatch(normalizePatch(clonePatch(preset)));
  }, []);

  const handleLoadStudy = useCallback((presetId: string, visualMode: VisualMode) => {
    const found = BUILTIN_PRESETS.find((p) => p.id === presetId) ?? BUILTIN_PRESETS[0];
    const next = clonePatch(found);
    next.visual.mode = visualMode;
    setPatch(next);
    setView('stage');
    if (!engineRef.current?.getIsPlaying()) {
      engineRef.current?.start();
      setIsPlaying(true);
    }
  }, []);

  const handleSavePreset = useCallback(
    (name: string) => {
      const saved: StudioPatch = {
        ...clonePatch(patch),
        id: `custom-${Date.now()}`,
        name,
        subtitle: `${patch.seed} · ${patch.bpm} BPM · ${patch.exportConfig.aspectRatio}`,
        sourceLabel: 'User Preset',
        isCustom: true,
      };
      setCustomPresets((prev) => [...prev, saved]);
      setPatch(saved);
    },
    [patch]
  );

  const handleDeleteCustomPreset = useCallback((id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleAudition = useCallback((channel: ChannelId, ratioIndex = 0) => {
    engineRef.current?.audition(channel, ratioIndex);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        track.togglePlay();
      } else if (e.key === 'i' || e.key === 'I') {
        handleVisualChange({ inverted: !patch.visual.inverted });
      } else if (e.key === 'r' || e.key === 'R') {
        handleApplySeed(generateSeedCode());
      } else if (e.key === '1') {
        handleVisualChange({ mode: 'composite' });
      } else if (e.key === '2') {
        handleVisualChange({ mode: 'barcode' });
      } else if (e.key === '3') {
        handleVisualChange({ mode: 'vector' });
      } else if (e.key === '4') {
        handleVisualChange({ mode: 'helix' });
      } else if (e.key === '5') {
        handleVisualChange({ mode: 'automata' });
      } else if (e.key === '6') {
        handleVisualChange({ mode: 'spectrogram' });
      } else if (e.key === '[') {
        const idx = VISUAL_STYLES.findIndex((st) => st.id === patch.visual.mode);
        handleVisualChange({ mode: VISUAL_STYLES[(idx - 1 + VISUAL_STYLES.length) % VISUAL_STYLES.length].id });
      } else if (e.key === ']') {
        const idx = VISUAL_STYLES.findIndex((st) => st.id === patch.visual.mode);
        handleVisualChange({ mode: VISUAL_STYLES[(idx + 1) % VISUAL_STYLES.length].id });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [track.togglePlay, handleVisualChange, handleApplySeed, patch.visual.inverted, patch.visual.mode]);

  const isStage = view === 'stage';

  return (
    <div
      className={`bg-[#000000] text-[#ffffff] flex flex-col ${
        isStage ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Strict 3-Zone Top Bar — pure black, white, red */}
      <header className="sticky top-0 z-30 h-11 shrink-0 px-4 lg:px-5 border-b border-[#ffffff] bg-[#000000] flex items-center justify-between gap-8">
        <a
          href="#stage"
          onClick={(e) => {
            e.preventDefault();
            setView('stage');
          }}
          className="text-lg font-bold tracking-tight text-[#ffffff] whitespace-nowrap shrink-0"
        >
          SYNTAXSTEP
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Studio views">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ff0000] border-[#ff0000] font-semibold'
                    : 'text-[#ffffff] border-transparent hover:text-[#ff0000]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={track.togglePlay}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            isPlaying
              ? 'bg-[#ff0000] border-[#ff0000] text-[#ffffff] hover:bg-[#000000] hover:text-[#ff0000]'
              : 'bg-[#ffffff] border-[#ffffff] text-[#000000] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff]'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              <span>Stop Audio</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" />
              <span>Play Audio</span>
            </>
          )}
        </button>
      </header>

      <main
        className={`flex-1 min-h-0 w-full ${
          isStage
            ? 'overflow-y-auto lg:overflow-hidden flex flex-col'
            : 'max-w-[1440px] mx-auto px-6 lg:px-8 pb-12'
        }`}
      >
        {isStage && (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_348px] xl:grid-cols-[minmax(0,1fr)_384px]">
            {/* Left Console: Full-Height Visualizer + Vintage Export/Toggle Strip + 6-Ch Fader Matrix */}
            <div className="min-w-0 min-h-0 flex flex-col border-b lg:border-b-0 lg:border-r border-[#ffffff]">
              <CanvasStage
                audioEngine={engineRef.current!}
                trackPlayer={track.trackPlayerRef.current!}
                sourceMode={track.sourceMode}
                trackDurationSec={track.trackAnalysis?.durationSec}
                patch={patch}
                currentStep={currentStep}
                isPlaying={isPlaying || track.isTrackPlaying}
                fillHeight
                onStartAudioForExport={track.startAudioForExport}
                onVisualChange={handleVisualChange}
                onExportConfigChange={handleExportConfigChange}
              />
              <StageMatrixRack
                patch={patch}
                currentStep={currentStep}
                onPatchChange={handlePatchChange}
                onAudition={handleAudition}
                onNavigate={setView}
              />
            </div>

            {/* Right Hardware Rack: Track Analyzer + Seed/Lock + 4 Rotary Knobs + Studies */}
            <aside className="min-w-0 min-h-0 flex flex-col overflow-hidden">
              <TrackDeck
                sourceMode={track.sourceMode}
                trackPlayer={track.trackPlayerRef.current!}
                analysis={track.trackAnalysis}
                trackSettings={track.trackSettings}
                isTrackPlaying={track.isTrackPlaying}
                isAnalyzing={track.isAnalyzing}
                analysisProgress={track.analysisProgress}
                analysisStage={track.analysisStage}
                trackError={track.trackError}
                compact
                onSourceModeChange={track.handleSourceModeChange}
                onUploadFile={track.handleUploadFile}
                onToggleTrackPlay={track.handleToggleTrackPlay}
                onStopTrack={track.handleStopTrack}
                onClearTrack={track.handleClearTrack}
                onSeekTrack={track.handleSeekTrack}
                onUpdateTrackSettings={track.handleUpdateTrackSettings}
                onSyncPatchBpm={syncPatchBpm}
              />
              <StageSideRack
                patch={patch}
                allPresets={allPresets}
                seedInput={seedInput}
                bpmLocked={bpmLocked}
                onToggleBpmLock={handleToggleBpmLock}
                onSeedInputChange={setSeedInput}
                onApplySeed={handleApplySeed}
                onLoadPreset={loadPreset}
                onDeleteCustomPreset={handleDeleteCustomPreset}
                onPatchChange={handlePatchChange}
                onVisualChange={handleVisualChange}
              />
            </aside>
          </div>
        )}

        {view === 'sequencer' && (
          <SequencerView
            patch={patch}
            currentStep={currentStep}
            bpmLocked={bpmLocked}
            onToggleBpmLock={handleToggleBpmLock}
            onPatchChange={handlePatchChange}
            onApplySeed={handleApplySeed}
            onAudition={handleAudition}
            onSavePreset={handleSavePreset}
          />
        )}

        {view === 'synthesis' && (
          <div className="pt-5 space-y-6">
            <CanvasStage
              audioEngine={engineRef.current!}
              trackPlayer={track.trackPlayerRef.current!}
              sourceMode={track.sourceMode}
              trackDurationSec={track.trackAnalysis?.durationSec}
              patch={patch}
              currentStep={currentStep}
              isPlaying={isPlaying || track.isTrackPlaying}
              compact
              onStartAudioForExport={track.startAudioForExport}
              onVisualChange={handleVisualChange}
              onExportConfigChange={handleExportConfigChange}
            />
            <SynthesisView
              patch={patch}
              onPatchChange={handlePatchChange}
              onAudition={handleAudition}
            />
          </div>
        )}

        {view === 'references' && <ReferencesView onLoadStudy={handleLoadStudy} />}
      </main>

      <footer
        className={`border-t border-[#ffffff] px-6 lg:px-8 py-4 text-xs text-[#ffffff] flex-wrap items-center justify-between gap-4 ${
          isStage ? 'flex lg:hidden' : 'flex'
        }`}
      >
        <span>SYNTAXSTEP · 6-voice audiovisual synthesizer, track BPM analyzer &amp; 4K 60fps studio</span>
        <button
          type="button"
          onClick={() => setView('references')}
          className="text-[#ff0000] hover:text-[#ffffff] cursor-pointer"
        >
          50 source repositories
        </button>
      </footer>
    </div>
  );
}
