import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  ALL_CHANNELS,
  CHANNEL_META,
  createEmptySteps,
  generateSeededPatterns,
} from '../data/presets';
import { ChannelId, StudioPatch } from '../types';
import { generateSeedCode } from '../utils/prng';
import { SequencerTools } from './SequencerTools';

interface SequencerViewProps {
  patch: StudioPatch;
  currentStep: number;
  bpmLocked: boolean;
  onToggleBpmLock: () => void;
  onPatchChange: (updater: (prev: StudioPatch) => StudioPatch) => void;
  onApplySeed: (seed: string) => void;
  onAudition: (channel: ChannelId, ratioIndex?: number) => void;
  onSavePreset: (name: string) => void;
}

export const SequencerView: React.FC<SequencerViewProps> = ({
  patch,
  currentStep,
  bpmLocked,
  onToggleBpmLock,
  onPatchChange,
  onApplySeed,
  onAudition,
  onSavePreset,
}) => {
  const [editMode, setEditMode] = useState<'trigger' | 'ratchet' | 'ratio'>('trigger');
  const stepCount = patch.stepCount;

  const handleStepClick = (channel: ChannelId, idx: number, shiftKey: boolean) => {
    onPatchChange((prev) => {
      const nextSteps = prev.patterns[channel].map((s) => ({ ...s }));
      const cell = nextSteps[idx];

      if (editMode === 'ratchet' || shiftKey) {
        if (!cell.active) {
          cell.active = true;
          cell.ratchet = 2;
        } else {
          cell.ratchet = ((cell.ratchet % 4) + 1) as 1 | 2 | 3 | 4;
        }
      } else if (editMode === 'ratio') {
        if (!cell.active) cell.active = true;
        cell.ratioIndex = (cell.ratioIndex + 1) % prev.intervalRatios.length;
      } else {
        cell.active = !cell.active;
      }

      return {
        ...prev,
        patterns: { ...prev.patterns, [channel]: nextSteps },
      };
    });
  };

  const shiftChannel = (channel: ChannelId, delta: number) => {
    onPatchChange((prev) => {
      const len = prev.stepCount;
      const src = prev.patterns[channel];
      const next = src.map((s) => ({ ...s }));
      for (let i = 0; i < len; i++) {
        const from = (i - delta + len * 4) % len;
        next[i] = { ...src[from] };
      }
      return { ...prev, patterns: { ...prev.patterns, [channel]: next } };
    });
  };

  const clearChannel = (channel: ChannelId) => {
    onPatchChange((prev) => ({
      ...prev,
      patterns: { ...prev.patterns, [channel]: createEmptySteps() },
    }));
  };

  const randomizeBySeed = () => {
    const newSeed = generateSeedCode();
    onPatchChange((prev) => ({
      ...prev,
      seed: newSeed,
      patterns: generateSeededPatterns(newSeed, prev.stepCount, prev.intervalRatios.length),
    }));
  };

  return (
    <div className="space-y-8 py-6">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#ffffff] pb-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#ffffff]">
            6-Channel Algorithmic Matrix
          </h2>
          <p className="mt-1 text-sm text-[#ffffff]">
            Seeded 16th-note scheduler with TDuty probability gating, 1×–4× ratchets, Granular Cloud, Bytebeat bursts, and live Turing Machine mutation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border border-[#ffffff]">
            {(
              [
                { id: 'trigger', label: 'Trigger' },
                { id: 'ratchet', label: 'Ratchet' },
                { id: 'ratio', label: 'Interval' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setEditMode(mode.id)}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  editMode === mode.id
                    ? 'bg-[#ffffff] text-[#000000] font-semibold'
                    : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="flex items-center border border-[#ffffff]">
            {([16, 32] as const).map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => onPatchChange((p) => ({ ...p, stepCount: len }))}
                className={`px-3 py-1.5 text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                  patch.stepCount === len
                    ? 'bg-[#ffffff] text-[#000000] font-semibold'
                    : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                }`}
              >
                {len}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={randomizeBySeed}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Seed Pattern</span>
          </button>

          <button
            type="button"
            onClick={onToggleBpmLock}
            aria-pressed={bpmLocked}
            title={bpmLocked ? 'BPM frozen during seed shuffle (click to unlock)' : 'Freeze BPM when shuffling seed'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border cursor-pointer whitespace-nowrap transition-colors ${
              bpmLocked
                ? 'bg-[#ffffff] border-[#ffffff] text-[#000000] font-semibold'
                : 'bg-[#000000] border-[#ffffff] text-[#ffffff] hover:border-[#ff0000] hover:text-[#ff0000]'
            }`}
          >
            {bpmLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{bpmLocked ? `${patch.bpm} BPM Locked` : 'Lock BPM'}</span>
          </button>

          <button
            type="button"
            onClick={() => onApplySeed(generateSeedCode())}
            title={bpmLocked ? 'Shuffle full patch seed (BPM frozen)' : 'Shuffle full patch seed'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#ff0000] bg-[#ff0000] text-[#ffffff] hover:bg-[#000000] hover:text-[#ff0000] cursor-pointer whitespace-nowrap font-semibold"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Seed Full Patch</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onPatchChange((prev) => ({
                ...prev,
                patterns: {
                  sub: createEmptySteps(),
                  click: createEmptySteps(),
                  tone: createEmptySteps(),
                  noise: createEmptySteps(),
                  grain: createEmptySteps(),
                  byte: createEmptySteps(),
                },
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ff0000] hover:text-[#ff0000] cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Step Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[840px] space-y-2.5">
          <div className="grid grid-cols-[210px_1fr_92px] gap-4 items-center">
            <div className="text-[11px] font-mono text-[#ff0000]">Channel / Actions</div>
            <div
              className="grid gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${stepCount}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: stepCount }, (_, i) => {
                const isNow = i === currentStep;
                const isBar = i % 4 === 0;
                return (
                  <div
                    key={i}
                    className={`text-center font-mono text-[10px] tabular-nums pb-1 ${
                      isNow
                        ? 'text-[#ff0000] font-bold'
                        : isBar
                        ? 'text-[#ffffff] font-semibold'
                        : 'text-[#ffffff]'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </div>
                );
              })}
            </div>
            <div className="text-right text-[11px] font-mono text-[#ff0000]">Prob %</div>
          </div>

          {ALL_CHANNELS.map((ch) => {
            const voice = patch.synth[ch];
            const meta = CHANNEL_META[ch];
            const steps = patch.patterns[ch].slice(0, stepCount);

            return (
              <div
                key={ch}
                className="grid grid-cols-[210px_1fr_92px] gap-4 items-center py-2 border-t border-[#ffffff]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-[#ffffff] truncate block">
                      {meta.name}
                    </span>
                    <div className="text-[11px] text-[#ff0000] font-mono">
                      {meta.shortName}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAudition(ch)}
                      title={`Audition ${meta.name}`}
                      aria-label={`Audition ${meta.name}`}
                      className="p-1 border border-[#ffffff] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftChannel(ch, -1)}
                      title="Shift left"
                      aria-label={`Shift ${meta.name} left`}
                      className="p-1 border border-[#ffffff] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] cursor-pointer"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftChannel(ch, 1)}
                      title="Shift right"
                      aria-label={`Shift ${meta.name} right`}
                      className="p-1 border border-[#ffffff] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] cursor-pointer"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => clearChannel(ch)}
                      title="Clear channel"
                      aria-label={`Clear ${meta.name}`}
                      className="p-1 border border-[#ffffff] text-[#ffffff] hover:border-[#ff0000] hover:text-[#ff0000] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div
                  className="grid gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${stepCount}, minmax(0, 1fr))` }}
                >
                  {steps.map((cell, idx) => {
                    const isNow = idx === currentStep;
                    const isBeat = idx % 4 === 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => handleStepClick(ch, idx, e.shiftKey)}
                        title={`Step ${idx + 1} · ${cell.ratchet}× · Ratio ${patch.intervalRatios[cell.ratioIndex] ?? 1}`}
                        className={`relative h-9 border transition-colors cursor-pointer flex items-center justify-center font-mono text-[10px] tabular-nums ${
                          cell.active
                            ? isNow
                              ? 'bg-[#ff0000] border-[#ff0000] text-[#ffffff] font-bold'
                              : 'bg-[#ffffff] border-[#ffffff] text-[#000000] font-semibold'
                            : isNow
                            ? 'bg-[#000000] border-[#ff0000] text-[#ff0000]'
                            : isBeat
                            ? 'bg-[#000000] border-[#ffffff] hover:border-[#ff0000] text-transparent'
                            : 'bg-[#000000] border-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] text-transparent'
                        }`}
                      >
                        {cell.active && editMode === 'ratio' ? (
                          <span>{cell.ratioIndex + 1}</span>
                        ) : cell.active && cell.ratchet > 1 ? (
                          <span>{cell.ratchet}×</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col items-end gap-0.5">
                  <span className="font-mono text-xs tabular-nums text-[#ffffff]">
                    {voice.probability}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={voice.probability}
                    aria-label={`${meta.name} trigger probability`}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onPatchChange((prev) => ({
                        ...prev,
                        synth: {
                          ...prev.synth,
                          [ch]: { ...prev.synth[ch], probability: val },
                        },
                      }));
                    }}
                    className="studio-slider"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <SequencerTools
        patch={patch}
        onPatchChange={onPatchChange}
        onSavePreset={onSavePreset}
      />
    </div>
  );
};
