import React, { useState } from 'react';
import {
  ALL_CHANNELS,
  CHANNEL_META,
  INTERVAL_PRESETS,
  generateEuclideanPattern,
} from '../data/presets';
import { ChannelId, StudioPatch } from '../types';

interface SequencerToolsProps {
  patch: StudioPatch;
  onPatchChange: (updater: (prev: StudioPatch) => StudioPatch) => void;
  onSavePreset: (name: string) => void;
}

export const SequencerTools: React.FC<SequencerToolsProps> = ({
  patch,
  onPatchChange,
  onSavePreset,
}) => {
  const [eucChannel, setEucChannel] = useState<ChannelId>('click');
  const [eucPulses, setEucPulses] = useState(11);
  const [eucRotation, setEucRotation] = useState(0);
  const [presetName, setPresetName] = useState('');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const stepCount = patch.stepCount;

  const applyEuclidean = () => {
    onPatchChange((prev) => {
      const generated = generateEuclideanPattern(
        prev.stepCount,
        Math.min(prev.stepCount, eucPulses),
        eucRotation,
        0.86
      );
      return {
        ...prev,
        patterns: {
          ...prev.patterns,
          [eucChannel]: generated,
        },
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
    setSaveFeedback(`Saved "${trimmed}"`);
    window.setTimeout(() => setSaveFeedback(null), 2600);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-6 border-t border-[#ffffff]">
      {/* Euclidean Pulse Generator */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#ffffff]">Euclidean Generator</h3>
        <div className="flex flex-wrap items-center gap-1">
          {ALL_CHANNELS.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setEucChannel(ch)}
              className={`px-2 py-1 text-xs font-mono border cursor-pointer transition-colors ${
                eucChannel === ch
                  ? 'bg-[#ff0000] text-[#ffffff] border-[#ff0000] font-semibold'
                  : 'border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ff0000]'
              }`}
            >
              {CHANNEL_META[ch].shortName}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <div className="flex justify-between text-xs">
              <span className="text-[#ffffff]">Pulses</span>
              <span className="font-mono tabular-nums text-[#ff0000]">
                {Math.min(stepCount, eucPulses)} / {stepCount}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={stepCount}
              value={Math.min(stepCount, eucPulses)}
              onChange={(e) => setEucPulses(Number(e.target.value))}
              className="studio-slider"
            />
          </label>

          <label className="space-y-1.5 block">
            <div className="flex justify-between text-xs">
              <span className="text-[#ffffff]">Rotation</span>
              <span className="font-mono tabular-nums text-[#ff0000]">{eucRotation}</span>
            </div>
            <input
              type="range"
              min={0}
              max={stepCount - 1}
              value={eucRotation % stepCount}
              onChange={(e) => setEucRotation(Number(e.target.value))}
              className="studio-slider"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={applyEuclidean}
          className="px-4 py-2 text-xs font-semibold bg-[#ffffff] text-[#000000] border border-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff] cursor-pointer transition-colors"
        >
          Apply to {CHANNEL_META[eucChannel].name}
        </button>
      </div>

      {/* Interval Ratio Table */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#ffffff]">Interval Ratio Table</h3>
        <div className="flex flex-wrap gap-1.5">
          {INTERVAL_PRESETS.map((ip) => (
            <button
              key={ip.label}
              type="button"
              onClick={() =>
                onPatchChange((prev) => ({
                  ...prev,
                  intervalRatios: [...ip.ratios],
                }))
              }
              className="px-2.5 py-1 text-xs border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] cursor-pointer transition-colors"
            >
              {ip.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2 font-mono text-xs tabular-nums">
          {patch.intervalRatios.map((r, i) => (
            <div
              key={i}
              className="flex items-center justify-between px-2 py-1.5 border border-[#ffffff] bg-[#000000]"
            >
              <span className="text-[#ff0000]">{i + 1}</span>
              <span className="text-[#ffffff]">{r.toFixed(3)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Save Custom Preset */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#ffffff]">Save Custom Patch</h3>
        <p className="text-xs text-[#ffffff] leading-relaxed">
          Store your active seed, 6-channel sequence, FX bus, and export aspect ratio locally.
        </p>
        <form onSubmit={handleSave} className="flex items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Patch name..."
            className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#000000] border border-[#ffffff] text-[#ffffff] placeholder:text-[#ff0000] focus:outline-none focus:border-[#ff0000]"
          />
          <button
            type="submit"
            disabled={!presetName.trim()}
            className="px-4 py-2 text-xs font-semibold bg-[#ffffff] text-[#000000] border border-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff] disabled:bg-[#000000] disabled:text-[#ff0000] disabled:border-[#ff0000] cursor-pointer whitespace-nowrap"
          >
            Save
          </button>
        </form>
        {saveFeedback && (
          <p className="text-xs font-mono text-[#ff0000]">{saveFeedback}</p>
        )}
      </div>
    </div>
  );
};
