import React from 'react';
import { Volume2 } from 'lucide-react';
import { BYTEBEAT_FORMULAS } from '../data/presets';
import { ChannelId, StudioPatch } from '../types';

interface SynthesisViewProps {
  patch: StudioPatch;
  onPatchChange: (updater: (prev: StudioPatch) => StudioPatch) => void;
  onAudition: (channel: ChannelId, ratioIndex?: number) => void;
}

interface ParamRowProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  onChange: (value: number) => void;
}

const ParamRow: React.FC<ParamRowProps> = ({
  label,
  value,
  unit,
  min,
  max,
  step,
  decimals = 0,
  onChange,
}) => (
  <label className="block space-y-1">
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-xs text-[#ffffff]">{label}</span>
      <span className="font-mono text-xs tabular-nums text-[#ffffff]">
        {value.toFixed(decimals)}
        {unit && <span className="text-[#ff0000] ml-1">{unit}</span>}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-slider"
    />
  </label>
);

const AUTOMATA_RULES: Array<30 | 90 | 110 | 184> = [30, 90, 110, 184];

export const SynthesisView: React.FC<SynthesisViewProps> = ({
  patch,
  onPatchChange,
  onAudition,
}) => {
  const { sub, click, tone, noise, grain, byte, drone, fx } = patch.synth;

  return (
    <div className="space-y-8 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ffffff] pb-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#ffffff]">
            Microsound Synthesis &amp; FX Console
          </h2>
          <p className="mt-1 text-sm text-[#ffffff]">
            Six procedural synthesis voices, master Bitcrusher, stereo ping-pong delay, seeded convolver space, and Turing Machine mutation.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-mono tabular-nums text-[#ff0000]">
          <div>
            <span>Seed </span>
            <span className="text-[#ffffff]">{patch.seed}</span>
          </div>
          <div>
            <span>Tempo </span>
            <span className="text-[#ffffff]">{patch.bpm} BPM</span>
          </div>
        </div>
      </div>

      {/* 6 Voice Engines */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        <section className="space-y-4 border-t border-[#ffffff] pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#ffffff]">Sub Pulse</h3>
              <p className="text-xs text-[#ff0000]">Pure sine with pitch drop &amp; drive</p>
            </div>
            <button
              type="button"
              onClick={() => onAudition('sub')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#ffffff] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Frequency" value={sub.freqHz} unit="Hz" min={30} max={120} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, sub: { ...p.synth.sub, freqHz: v } } }))} />
            <ParamRow label="Pitch Drop" value={sub.pitchDropHz} unit="Hz" min={0} max={140} step={2} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, sub: { ...p.synth.sub, pitchDropHz: v } } }))} />
            <ParamRow label="Decay" value={sub.decayMs} unit="ms" min={40} max={500} step={5} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, sub: { ...p.synth.sub, decayMs: v } } }))} />
            <ParamRow label="Drive" value={sub.drive * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, sub: { ...p.synth.sub, drive: v / 100 } } }))} />
          </div>
        </section>

        <section className="space-y-4 border-t border-[#ffffff] pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#ffffff]">Click Impulse</h3>
              <p className="text-xs text-[#ff0000]">Resonant bandpass burst + wavefold</p>
            </div>
            <button
              type="button"
              onClick={() => onAudition('click')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#ffffff] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Cutoff" value={click.freqHz} unit="Hz" min={600} max={11000} step={50} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, click: { ...p.synth.click, freqHz: v } } }))} />
            <ParamRow label="Resonance" value={click.q} unit="Q" min={1} max={24} step={0.5} decimals={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, click: { ...p.synth.click, q: v } } }))} />
            <ParamRow label="Decay" value={click.decayMs} unit="ms" min={5} max={80} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, click: { ...p.synth.click, decayMs: v } } }))} />
            <ParamRow label="Wavefold" value={click.fold * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, click: { ...p.synth.click, fold: v / 100 } } }))} />
          </div>
        </section>

        <section className="space-y-4 border-t border-[#ffffff] pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#ffffff]">High Tone</h3>
              <p className="text-xs text-[#ff0000]">Stereo phase-paired sine / FM blips</p>
            </div>
            <button
              type="button"
              onClick={() => onAudition('tone', 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#ffffff] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Fundamental" value={tone.baseFreqHz} unit="Hz" min={440} max={9500} step={20} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, tone: { ...p.synth.tone, baseFreqHz: v } } }))} />
            <ParamRow label="Gate" value={tone.gateMs} unit="ms" min={15} max={320} step={5} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, tone: { ...p.synth.tone, gateMs: v } } }))} />
            <ParamRow label="FM Index" value={tone.fmIndex * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, tone: { ...p.synth.tone, fmIndex: v / 100 } } }))} />
            <ParamRow label="Stereo Spread" value={tone.panSpread * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, tone: { ...p.synth.tone, panSpread: v / 100 } } }))} />
          </div>
        </section>

        <section className="space-y-4 border-t border-[#ffffff] pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#ffffff]">Noise Burst</h3>
              <p className="text-xs text-[#ff0000]">Seeded pink/white filtered grain</p>
            </div>
            <button
              type="button"
              onClick={() => onAudition('noise')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#ffffff] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test</span>
            </button>
          </div>
          <div className="flex items-center border border-[#ffffff]">
            {(['pink', 'white'] as const).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onPatchChange((p) => ({ ...p, synth: { ...p.synth, noise: { ...p.synth.noise, color } } }))}
                className={`flex-1 py-1 text-xs capitalize cursor-pointer ${
                  noise.color === color ? 'bg-[#ffffff] text-[#000000] font-semibold' : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                }`}
              >
                {color}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Cutoff" value={noise.filterFreqHz} unit="Hz" min={500} max={12000} step={50} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, noise: { ...p.synth.noise, filterFreqHz: v } } }))} />
            <ParamRow label="Resonance" value={noise.filterQ} unit="Q" min={0.6} max={18} step={0.2} decimals={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, noise: { ...p.synth.noise, filterQ: v } } }))} />
            <ParamRow label="Decay" value={noise.decayMs} unit="ms" min={12} max={180} step={2} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, noise: { ...p.synth.noise, decayMs: v } } }))} />
            <ParamRow label="Wavefold" value={noise.fold * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, noise: { ...p.synth.noise, fold: v / 100 } } }))} />
          </div>
        </section>

        <section className="space-y-4 border-t border-[#ffffff] pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#ffffff]">Grain Cloud</h3>
              <p className="text-xs text-[#ff0000]">Overlapping windowed micro-grains</p>
            </div>
            <button
              type="button"
              onClick={() => onAudition('grain', 2)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#ffffff] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Center Pitch" value={grain.baseFreqHz} unit="Hz" min={300} max={7500} step={25} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, grain: { ...p.synth.grain, baseFreqHz: v } } }))} />
            <ParamRow label="Grain Size" value={grain.grainMs} unit="ms" min={8} max={90} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, grain: { ...p.synth.grain, grainMs: v } } }))} />
            <ParamRow label="Density" value={grain.density} unit="gr" min={1} max={6} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, grain: { ...p.synth.grain, density: v } } }))} />
            <ParamRow label="Spread" value={grain.spread * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, grain: { ...p.synth.grain, spread: v / 100 } } }))} />
          </div>
        </section>

        <section className="space-y-4 border-t border-[#ffffff] pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#ffffff]">Bytebeat</h3>
              <p className="text-xs text-[#ff0000]">8-bit mathematical data pulse burst</p>
            </div>
            <button
              type="button"
              onClick={() => onAudition('byte')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#ffffff] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {BYTEBEAT_FORMULAS.map((bf) => (
              <button
                key={bf.id}
                type="button"
                title={bf.expr}
                onClick={() => onPatchChange((p) => ({ ...p, synth: { ...p.synth, byte: { ...p.synth.byte, formula: bf.id } } }))}
                className={`px-2 py-1 text-[11px] border cursor-pointer truncate ${
                  byte.formula === bf.id ? 'bg-[#ff0000] text-[#ffffff] border-[#ff0000] font-semibold' : 'border-[#ffffff] bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                }`}
              >
                {bf.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Clock Rate" value={byte.clockHz} unit="Hz" min={2000} max={16000} step={200} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, byte: { ...p.synth.byte, clockHz: v } } }))} />
            <ParamRow label="Bit Mask" value={byte.bits} unit="bit" min={3} max={8} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, byte: { ...p.synth.byte, bits: v } } }))} />
            <ParamRow label="Duration" value={byte.durationMs} unit="ms" min={12} max={180} step={2} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, byte: { ...p.synth.byte, durationMs: v } } }))} />
            <ParamRow label="Level" value={byte.level * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, byte: { ...p.synth.byte, level: v / 100 } } }))} />
          </div>
        </section>
      </div>

      {/* Bottom Row: Master FX Bus + Helix Bed + Visual Calibration */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-6 border-t border-[#ffffff]">
        <section className="space-y-4">
          <h3 className="text-base font-semibold text-[#ffffff]">Master FX &amp; Mutation</h3>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Bitcrusher" value={fx.bitcrushBits} unit="bit" min={4} max={16} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, fx: { ...p.synth.fx, bitcrushBits: v } } }))} />
            <ParamRow label="Turing Mutation" value={fx.turingMutation} unit="%" min={0} max={35} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, fx: { ...p.synth.fx, turingMutation: v } } }))} />
            <ParamRow label="Delay Time" value={fx.delayMs} unit="ms" min={15} max={260} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, fx: { ...p.synth.fx, delayMs: v } } }))} />
            <ParamRow label="Delay Mix" value={fx.delayMix * 100} unit="%" min={0} max={65} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, fx: { ...p.synth.fx, delayMix: v / 100 } } }))} />
            <ParamRow label="Delay Feedback" value={fx.delayFeedback * 100} unit="%" min={0} max={72} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, fx: { ...p.synth.fx, delayFeedback: v / 100 } } }))} />
            <ParamRow label="Convolver Space" value={fx.reverbMix * 100} unit="%" min={0} max={60} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, fx: { ...p.synth.fx, reverbMix: v / 100 } } }))} />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#ffffff]">Helix Bed &amp; Dust</h3>
            <button
              type="button"
              onClick={() => onPatchChange((p) => ({ ...p, synth: { ...p.synth, drone: { ...p.synth.drone, enabled: !p.synth.drone.enabled } } }))}
              className={`px-3 py-1 text-xs border cursor-pointer font-semibold ${
                drone.enabled ? 'bg-[#ff0000] text-[#ffffff] border-[#ff0000]' : 'border-[#ffffff] bg-[#000000] text-[#ffffff]'
              }`}
            >
              {drone.enabled ? 'On' : 'Off'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Carrier Freq" value={drone.freqHz} unit="Hz" min={32} max={240} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, drone: { ...p.synth.drone, freqHz: v } } }))} />
            <ParamRow label="Beat Offset" value={drone.detuneHz} unit="Hz" min={0} max={8} step={0.1} decimals={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, drone: { ...p.synth.drone, detuneHz: v } } }))} />
            <ParamRow label="Dust Rate" value={drone.dustRate * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, drone: { ...p.synth.drone, dustRate: v / 100 } } }))} />
            <ParamRow label="Bed Level" value={drone.level * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, synth: { ...p.synth, drone: { ...p.synth.drone, level: v / 100 } } }))} />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#ffffff]">Visual Calibration</h3>
            <div className="flex items-center border border-[#ffffff]">
              {AUTOMATA_RULES.map((rule) => (
                <button
                  key={rule}
                  type="button"
                  title={`Cellular Automata Rule ${rule}`}
                  onClick={() => onPatchChange((p) => ({ ...p, visual: { ...p.visual, automataRule: rule } }))}
                  className={`px-2 py-1 text-[10px] font-mono cursor-pointer ${
                    patch.visual.automataRule === rule ? 'bg-[#ffffff] text-[#000000] font-semibold' : 'bg-[#000000] text-[#ffffff] hover:text-[#ff0000]'
                  }`}
                >
                  R{rule}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ParamRow label="Complexity" value={patch.visual.complexity * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, visual: { ...p.visual, complexity: v / 100 } }))} />
            <ParamRow label="Accent Bloom" value={patch.visual.glow * 100} unit="%" min={0} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, visual: { ...p.visual, glow: v / 100 } }))} />
            <ParamRow label="Barcode Density" value={patch.visual.barcodeDensity * 100} unit="%" min={15} max={100} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, visual: { ...p.visual, barcodeDensity: v / 100 } }))} />
            <ParamRow label="Trail History" value={patch.visual.persistence * 100} unit="%" min={0} max={92} step={1} onChange={(v) => onPatchChange((p) => ({ ...p, visual: { ...p.visual, persistence: v / 100 } }))} />
          </div>
        </section>
      </div>
    </div>
  );
};
