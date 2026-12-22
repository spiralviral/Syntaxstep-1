import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Play, Search } from 'lucide-react';
import { STUDY_REFERENCES } from '../data/presets';
import { VisualMode } from '../types';

interface ReferencesViewProps {
  onLoadStudy: (presetId: string, visualMode: VisualMode) => void;
}

export const ReferencesView: React.FC<ReferencesViewProps> = ({ onLoadStudy }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(STUDY_REFERENCES.map((r) => r.category)));
    return ['All', ...uniq];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STUDY_REFERENCES.filter((r) => {
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.appliedFeature.toLowerCase().includes(q) ||
        r.index.includes(q)
      );
    });
  }, [selectedCategory, query]);

  return (
    <div className="space-y-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#ffffff] pb-6">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight text-[#ffffff]">
            50 Source Repositories &amp; Studies
          </h2>
          <p className="mt-2 text-sm text-[#ffffff] leading-relaxed">
            Every synthesis engine, BPM/beat/key analyzer, onset tracker, waveform scrubber, cellular rule, and 60fps video export pipeline inside SYNTAXSTEP is derived from these 50 open-source repositories.
          </p>
        </div>

        <span className="font-mono text-xs tabular-nums text-[#ff0000]">
          {filtered.length} / {STUDY_REFERENCES.length} indexed
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs border whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#ff0000] text-[#ffffff] border-[#ff0000] font-semibold'
                    : 'border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center border border-[#ffffff] bg-[#000000] px-2.5 py-1.5 min-w-[210px]">
          <Search className="w-3.5 h-3.5 text-[#ff0000] shrink-0 mr-2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter repositories..."
            aria-label="Filter repositories"
            className="w-full bg-[#000000] text-xs font-mono text-[#ffffff] placeholder:text-[#ffffff] focus:outline-none"
          />
        </label>
      </div>

      <div className="divide-y divide-[#ffffff] border-t border-b border-[#ffffff]">
        {filtered.map((ref) => (
          <article
            key={ref.id}
            className="grid grid-cols-1 lg:grid-cols-[56px_minmax(0,1.2fr)_minmax(0,1.4fr)_auto] gap-5 py-4 items-center"
          >
            <div className="font-mono text-sm tabular-nums text-[#ff0000]">
              {ref.index}
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#ffffff] truncate">
                {ref.title}
              </h3>
              <div className="text-xs text-[#ff0000] flex flex-wrap items-center gap-2 mt-0.5">
                <span>{ref.author}</span>
                <span aria-hidden="true">·</span>
                <span>{ref.category}</span>
              </div>
            </div>

            <p className="text-xs text-[#ffffff] leading-relaxed">
              {ref.appliedFeature}
            </p>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onLoadStudy(ref.linkedPresetId, ref.linkedVisualMode)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#ffffff] text-[#000000] border border-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] hover:text-[#ffffff] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3 h-3" />
                <span>Load</span>
              </button>
              <a
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ff0000] hover:text-[#ff0000] whitespace-nowrap"
              >
                <span>GitHub</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          </article>
        ))}

        {filtered.length === 0 && (
          <div className="py-8 text-center text-xs font-mono text-[#ff0000]">
            No matching repositories found.
          </div>
        )}
      </div>
    </div>
  );
};
