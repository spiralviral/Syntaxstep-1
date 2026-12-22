import React from 'react';
import { Dices, Trash2, Volume2 } from 'lucide-react';
import { ALL_CHANNELS, CHANNEL_META } from '../data/presets';
import { AppView, ChannelId, StudioPatch } from '../types';
import { generateSeedCode } from '../utils/prng';
import { VintageFader, VintageKnob, VintageToggle } from './VintageControls';

interface StageMatrixRackProps {
  patch: StudioPatch;
  currentStep: number;
  onPatchChange: (updater: (prev: StudioPatch) => StudioPatch) => void;
  onAudition: (channel: ChannelId, ratioIndex?: number) => void;
  onNavigate: (view: AppView) => void;
}

/** Compact 6-channel live matrix rack with vintage mini toggle switches and machined faders. */
export const StageMatrixRack: React.FC<StageMatrixRackProps> = ({
  patch,
  currentStep,
  onPatchChange,
  onAudition,
  onNavigate,
}) => {
  const anySolo = ALL_CHANNELS.some((ch) => patch.synth[ch].solo);

  return (
    <section className="shrink-0 bg-[#000000] px-3 py-2 flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#ffffff]">
        <div className="flex items-center gap-4 min-w-0">
          <h2 className="font-mono text-[10px] font-semibold tracking-wider uppercase text-[#ffffff] whitespace-nowrap">
            Live 6-Channel Matrix
          </h2>
          <div className="hidden xl:flex items-center gap-3 text-[9px] font-mono text-[#ff0000] whitespace-nowrap">
            <span>Space: Play</span>
            <span>1–6: Modes</span>
            <span>[ / ]: Style</span>
            <span>R: Roll</span>
            <span>I: Polarity</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('sequencer')}
          className="font-mono text-[10px] text-[#ff0000] hover:text-[#ffffff] underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          Full Sequencer
        </button>
      </div>

      <div className="divide-y divide-[#ffffff]">
        {ALL_CHANNELS.map((ch) => {
          const meta = CHANNEL_META[ch];
          const voice = patch.synth[ch];
          const audible = anySolo ? voice.solo : !voice.muted;
          const steps = patch.patterns[ch].slice(0, patch.stepCount);

          return (
            <div
              key={ch}
              className="py-1 grid grid-cols-1 sm:grid-cols-[204px_minmax(0,1fr)_116px] gap-2.5 items-center"
            >
              {/* Name + Trigger + Vintage M/S Toggles */}
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onAudition(ch)}
                    title={`Trigger ${meta.name}`}
                    aria-label={`Trigger ${meta.name}`}
                    className="p-1 border border-[#ffffff] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-2.5 h-2.5" />
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`text-[11px] font-semibold leading-none truncate ${
                        audible ? 'text-[#ffffff]' : 'text-[#ff0000] line-through'
                      }`}
                    >
                      {meta.shortName}
                      <span className="font-mono font-normal text-[9px] text-[#ff0000] ml-1">
                        {voice.probability}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <VintageToggle
                    size="xs"
                    inlineLabel
                    checked={voice.muted}
                    onChange={(next) =>
                      onPatchChange((p) => ({
                        ...p,
                        synth: { ...p.synth, [ch]: { ...p.synth[ch], muted: next } },
                      }))
                    }
                    label="M"
                    title={voice.muted ? `Unmute ${meta.name}` : `Mute ${meta.name}`}
                    ariaLabel={`Mute ${meta.name}`}
                  />
                  <VintageToggle
                    size="xs"
                    inlineLabel
                    accentOn={false}
                    checked={voice.solo}
                    onChange={(next) =>
                      onPatchChange((p) => ({
                        ...p,
                        synth: { ...p.synth, [ch]: { ...p.synth[ch], solo: next } },
                      }))
                    }
                    label="S"
                    title={voice.solo ? `Unsolo ${meta.name}` : `Solo ${meta.name}`}
                    ariaLabel={`Solo ${meta.name}`}
                  />
                </div>
              </div>

              {/* Interactive Step Strip */}
              <div
                className="grid gap-[2px] h-[18px] items-center"
                style={{ gridTemplateColumns: `repeat(${patch.stepCount}, minmax(0, 1fr))` }}
              >
                {steps.map((s, idx) => {
                  const isNow = idx === currentStep;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onPatchChange((prev) => {
                          const next = prev.patterns[ch].map((c) => ({ ...c }));
                          next[idx].active = !next[idx].active;
                          return { ...prev, patterns: { ...prev.patterns, [ch]: next } };
                        })
                      }
                      aria-label={`${meta.name} step ${idx + 1}`}
                      className={`h-full border transition-colors cursor-pointer ${
                        s.active
                          ? isNow
                            ? 'bg-[#ff0000] border-[#ff0000]'
                            : audible
                            ? 'bg-[#ffffff] border-[#ffffff]'
                            : 'bg-[#000000] border-[#ff0000]'
                          : isNow
                          ? 'bg-[#000000] border-[#ff0000]'
                          : idx % 4 === 0
                          ? 'bg-[#000000] border-[#ffffff] hover:bg-[#ff0000]'
                          : 'bg-[#000000] border-[#000000] border-b-[#ffffff] hover:border-[#ff0000]'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Machined Vintage Fader Slider */}
              <div className="flex items-center gap-1.5">
                <VintageFader
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(voice.level * 100)}
                  ariaLabel={`${meta.name} level`}
                  onChange={(val) =>
                    onPatchChange((prev) => ({
                      ...prev,
                      synth: {
                        ...prev.synth,
                        [ch]: { ...prev.synth[ch], level: val / 100 },
                      },
                    }))
                  }
                />
                <span className="font-mono text-[9px] tabular-nums text-[#ffffff] w-7 text-right shrink-0">
                  {Math.round(voice.level * 100)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface StageSideRackProps {
  patch: StudioPatch;
  allPresets: StudioPatch[];
  seedInput: string;
  bpmLocked: boolean;
  onToggleBpmLock: () => void;
  onSeedInputChange: (val: string) => void;
  onApplySeed: (seed: string) => void;
  onLoadPreset: (preset: StudioPatch) => void;
  onDeleteCustomPreset: (id: string) => void;
  onPatchChange: (updater: (prev: StudioPatch) => StudioPatch) => void;
  onVisualChange: (updates: Partial<StudioPatch['visual']>) => void;
}

/** Right console rack: Seed & Clock + 4 Vintage Rotary Knobs + Composition Studies. */
export const StageSideRack: React.FC<StageSideRackProps> = ({
  patch,
  allPresets,
  seedInput,
  bpmLocked,
  onToggleBpmLock,
  onSeedInputChange,
  onApplySeed,
  onLoadPreset,
  onDeleteCustomPreset,
  onPatchChange,
  onVisualChange,
}) => {
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#000000]">
      {/* Seed & BPM Lock Module */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onApplySeed(seedInput);
        }}
        className="shrink-0 p-2.5 border-b border-[#ffffff] space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="seed-input"
            className="font-mono text-[10px] font-semibold tracking-wider uppercase text-[#ff0000]"
          >
            Synthesis Seed
          </label>
          <VintageToggle
            size="xs"
            inlineLabel
            checked={bpmLocked}
            onChange={() => onToggleBpmLock()}
            label="BPM LOCK"
            onText="BPM LCK"
            offText="BPM LCK"
            title={bpmLocked ? 'BPM frozen during seed shuffle' : 'Freeze BPM when shuffling seed'}
            ariaLabel="Toggle BPM lock during seed shuffle"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <input
            id="seed-input"
            type="text"
            value={seedInput}
            onChange={(e) => onSeedInputChange(e.target.value)}
            className="flex-1 min-w-0 px-2 py-1 text-[11px] font-mono bg-[#000000] border border-[#ffffff] text-[#ffffff] focus:outline-none focus:border-[#ff0000]"
          />
          <button
            type="submit"
            className="px-2 py-1 text-[10px] font-mono border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] cursor-pointer whitespace-nowrap"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => onApplySeed(generateSeedCode())}
            title={bpmLocked ? 'Roll new random seed (BPM frozen)' : 'Roll new random seed'}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono font-semibold bg-[#ff0000] border border-[#ff0000] text-[#ffffff] hover:bg-[#ffffff] hover:border-[#ffffff] hover:text-[#000000] cursor-pointer whitespace-nowrap transition-colors"
          >
            <Dices className="w-3 h-3" />
            <span>Roll</span>
          </button>
        </div>
      </form>

      {/* 4 Vintage Fluted Rotary Calibration Knobs */}
      <div className="shrink-0 p-2.5 border-b border-[#ffffff] space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold tracking-wider uppercase text-[#ffffff]">
            Master Calibration
          </span>
          <span className="font-mono text-[9px] text-[#ff0000]">Drag · Scroll · 2× Reset</span>
        </div>
        <div className="grid grid-cols-4 gap-1 py-1">
          <VintageKnob
            label="Tempo"
            value={patch.bpm}
            min={40}
            max={240}
            step={1}
            defaultValue={128}
            displayValue={`${patch.bpm}`}
            lockedBadge={bpmLocked}
            size={54}
            onChange={(v) => onPatchChange((p) => ({ ...p, bpm: v }))}
          />
          <VintageKnob
            label="Master"
            value={Math.round(patch.masterVolume * 100)}
            min={0}
            max={100}
            step={1}
            defaultValue={80}
            displayValue={`${Math.round(patch.masterVolume * 100)}%`}
            size={54}
            onChange={(v) => onPatchChange((p) => ({ ...p, masterVolume: v / 100 }))}
          />
          <VintageKnob
            label="Density"
            value={Math.round(patch.visual.complexity * 100)}
            min={0}
            max={100}
            step={1}
            defaultValue={65}
            displayValue={`${Math.round(patch.visual.complexity * 100)}%`}
            size={54}
            onChange={(v) => onVisualChange({ complexity: v / 100 })}
          />
          <VintageKnob
            label="Zoom"
            value={Math.round(patch.visual.vectorScale * 100)}
            min={45}
            max={140}
            step={1}
            defaultValue={85}
            displayValue={`${Math.round(patch.visual.vectorScale * 100)}%`}
            size={54}
            onChange={(v) => onVisualChange({ vectorScale: v / 100 })}
          />
        </div>
      </div>

      {/* Composition Studies List */}
      <div className="flex-1 min-h-0 flex flex-col p-2.5 gap-1.5">
        <div className="flex items-baseline justify-between shrink-0">
          <h2 className="font-mono text-[10px] font-semibold tracking-wider uppercase text-[#ffffff]">
            Composition Studies
          </h2>
          <span className="font-mono text-[10px] tabular-nums text-[#ff0000]">
            {allPresets.length}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#ffffff] border border-[#ffffff]">
          {allPresets.map((preset) => {
            const active = preset.id === patch.id;
            return (
              <div
                key={preset.id}
                className={`flex items-center justify-between gap-2 px-2 py-1.5 transition-colors ${
                  active ? 'bg-[#ffffff] text-[#000000]' : 'bg-[#000000] text-[#ffffff] hover:bg-[#ff0000]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onLoadPreset(preset)}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                    <span
                      className={`font-mono text-[9px] tabular-nums shrink-0 ${
                        active ? 'text-[#ff0000]' : 'text-[#ffffff]'
                      }`}
                    >
                      {preset.bpm}
                    </span>
                  </div>
                </button>

                {preset.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPreset(preset.id)}
                    title={`Delete ${preset.name}`}
                    aria-label={`Delete ${preset.name}`}
                    className={`p-0.5 cursor-pointer shrink-0 ${
                      active ? 'text-[#ff0000]' : 'text-[#ffffff] hover:text-[#000000]'
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
