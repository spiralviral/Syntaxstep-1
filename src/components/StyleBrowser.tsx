import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Grid3x3,
  Search,
  Star,
  X,
} from 'lucide-react';
import { VisualMode } from '../types';
import { VISUAL_CATEGORIES, VISUAL_STYLES, VisualCategory } from '../visuals/catalog';

import { useFavourites } from './useFavourites';

interface StyleBrowserProps {
  activeMode: VisualMode;
  onSelect: (mode: VisualMode) => void;
  onClose: () => void;
}

/**
 * Pure black/white/red catalog browser for all visual styles with category counts,
 * live search, keyboard scrolling, and a large 48px vertical scroll rail with
 * Top / Up / draggable position thumb / Down / End controls.
 */
export const StyleBrowser: React.FC<StyleBrowserProps> = ({
  activeMode,
  onSelect,
  onClose,
}) => {
  const [category, setCategory] = useState<'All' | 'Favourites' | VisualCategory>('All');
  const [favourites, toggleFavourite] = useFavourites();
  const [query, setQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const [scrollState, setScrollState] = useState({ ratio: 0, thumbFrac: 0.25, canScroll: false });

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: VISUAL_STYLES.length };
    for (const st of VISUAL_STYLES) {
      counts[st.category] = (counts[st.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VISUAL_STYLES.filter((st) => {
      if (category === 'Favourites') {
        if (!favourites.has(st.id)) return false;
      } else if (category !== 'All' && st.category !== category) return false;
      if (!q) return true;
      return (
        st.label.toLowerCase().includes(q) ||
        st.category.toLowerCase().includes(q) ||
        st.description.toLowerCase().includes(q) ||
        st.index.includes(q)
      );
    });
  }, [category, query, favourites]);

  const syncScrollMetrics = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const canScroll = maxScroll > 4;
    const thumbFrac = el.scrollHeight > 0 ? Math.max(0.1, Math.min(1, el.clientHeight / el.scrollHeight)) : 1;
    const ratio = canScroll ? Math.max(0, Math.min(1, el.scrollTop / maxScroll)) : 0;
    setScrollState({ ratio, thumbFrac, canScroll });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
    const id = requestAnimationFrame(syncScrollMetrics);
    return () => cancelAnimationFrame(id);
  }, [category, query, syncScrollMetrics]);

  useEffect(() => {
    window.addEventListener('resize', syncScrollMetrics);
    return () => window.removeEventListener('resize', syncScrollMetrics);
  }, [syncScrollMetrics]);

  const stopHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopHold(), [stopHold]);

  const scrollByAmount = useCallback((delta: number, smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ top: delta, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  const jumpToEdge = useCallback((edge: 'top' | 'bottom') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: edge === 'top' ? 0 : el.scrollHeight, behavior: 'smooth' });
  }, []);

  const startHoldScroll = useCallback((dir: -1 | 1) => {
    stopHold();
    scrollByAmount(dir * 260, false);
    holdTimerRef.current = window.setInterval(() => {
      scrollByAmount(dir * 110, false);
    }, 55);
  }, [scrollByAmount, stopHold]);

  const seekFromTrackY = useCallback((clientY: number) => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;
    const rect = track.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    el.scrollTop = frac * maxScroll;
  }, []);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    seekFromTrackY(e.clientY);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    seekFromTrackY(e.clientY);
  };

  const handleTrackPointerUp = () => {
    draggingRef.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      scrollByAmount(e.key === 'PageDown' ? 420 : 180);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      scrollByAmount(e.key === 'PageUp' ? -420 : -180);
    } else if (e.key === 'Home') {
      e.preventDefault();
      jumpToEdge('top');
    } else if (e.key === 'End') {
      e.preventDefault();
      jumpToEdge('bottom');
    }
  };

  const thumbTopPct = scrollState.ratio * (1 - scrollState.thumbFrac) * 100;
  const thumbHeightPct = scrollState.thumbFrac * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5 bg-[#000000]"
      role="dialog"
      aria-modal="true"
      aria-label="Visual Styles Catalog"
      onKeyDown={handleKeyDown}
    >
      <div className="w-full max-w-7xl h-[90vh] flex flex-col border-2 border-[#ffffff] bg-[#000000]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b-2 border-[#ffffff] shrink-0">
          <div className="flex items-center gap-2.5">
            <Grid3x3 className="w-4 h-4 text-[#ff0000]" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#ffffff]">
              Visual Style Catalog · {filtered.length} / {VISUAL_STYLES.length}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <label className="relative flex items-center border border-[#ffffff] bg-[#000000] px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-[#ff0000] mr-2 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${VISUAL_STYLES.length} styles...`}
                autoFocus
                className="bg-[#000000] text-xs font-mono text-[#ffffff] placeholder:text-[#ffffff] focus:outline-none w-48"
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close style catalog"
              className="p-2 border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ff0000] hover:border-[#ff0000] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 py-3 border-b border-[#ffffff] shrink-0">
          {(['All', 'Favourites', ...VISUAL_CATEGORIES.slice(1)] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 text-xs border whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#ff0000] border-[#ff0000] text-[#ffffff] font-semibold'
                    : 'bg-[#000000] border-[#ffffff] text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000]'
                }`}
              >
                {cat} ({cat === 'Favourites' ? favourites.size : (categoryCounts[cat] ?? 0)})
              </button>
            );
          })}
        </div>

        {/* Main Scroll Area + Big Accessible Right-Edge Arrow & Drag Scroll Rail */}
        <div className="flex-1 min-h-0 flex">
          <div
            ref={scrollRef}
            onScroll={syncScrollMetrics}
            className="flex-1 min-w-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 content-start"
          >
            {filtered.map((st) => {
              const active = st.id === activeMode;
              return (
                <div key={st.id} className="relative grid">
                <button
                  type="button"
                  onClick={() => {
                    onSelect(st.id);
                    onClose();
                  }}
                  className={`text-left p-3 border transition-colors cursor-pointer flex flex-col gap-1.5 ${
                    active
                      ? 'bg-[#ff0000] border-[#ff0000] text-[#ffffff]'
                      : 'bg-[#000000] border-[#ffffff] text-[#ffffff] hover:border-[#ff0000]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full pr-7">
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-[#ffffff]' : 'text-[#ff0000]'
                      }`}
                    >
                      {st.index} · {st.category}
                    </span>
                    {active && (
                      <span className="font-mono text-[10px] font-bold px-1 bg-[#000000] text-[#ff0000]">
                        LIVE
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-semibold">{st.label}</div>
                  <p className="text-[11px] leading-snug">{st.description}</p>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavourite(st.id)}
                  aria-pressed={favourites.has(st.id)}
                  aria-label={`Favourite ${st.label}`}
                  className={`absolute top-1.5 right-1.5 p-1.5 cursor-pointer ${active ? 'text-[#ffffff]' : 'text-[#ff0000]'}`}
                >
                  <Star className="w-4 h-4" fill={favourites.has(st.id) ? 'currentColor' : 'none'} />
                </button>
                </div>
              );
            })}

            {filtered.length === 0 && (
              <div className="col-span-full py-12 text-center font-mono text-xs text-[#ff0000]">
                No visual styles match your filter.
              </div>
            )}
          </div>

          {/* Dedicated 52px Wide Scroll Control Rail (click, hold, or drag) */}
          <div
            className="w-13 shrink-0 flex flex-col border-l-2 border-[#ffffff] bg-[#000000] select-none"
            aria-label="Catalog scroll controls"
          >
            <button
              type="button"
              onClick={() => jumpToEdge('top')}
              title="Jump to top (Home)"
              aria-label="Jump to top"
              className="h-11 flex items-center justify-center border-b border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ff0000] cursor-pointer"
            >
              <ChevronsUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              onPointerDown={() => startHoldScroll(-1)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              title="Scroll up (hold or press Up arrow)"
              aria-label="Scroll up"
              className="h-14 flex items-center justify-center border-b-2 border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ff0000] active:bg-[#ff0000] cursor-pointer"
            >
              <ChevronUp className="w-7 h-7" />
            </button>

            {/* Draggable / Clickable Position Track */}
            <div
              ref={trackRef}
              onPointerDown={handleTrackPointerDown}
              onPointerMove={handleTrackPointerMove}
              onPointerUp={handleTrackPointerUp}
              onPointerCancel={handleTrackPointerUp}
              className="relative flex-1 bg-[#000000] cursor-pointer touch-none"
              title="Click or drag anywhere to jump"
            >
              {scrollState.canScroll && (
                <div
                  className="absolute left-1.5 right-1.5 bg-[#ffffff] hover:bg-[#ff0000] border-2 border-[#000000]"
                  style={{
                    top: `${thumbTopPct}%`,
                    height: `${thumbHeightPct}%`,
                    minHeight: '42px',
                  }}
                />
              )}
            </div>

            <button
              type="button"
              onPointerDown={() => startHoldScroll(1)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              title="Scroll down (hold or press Down arrow)"
              aria-label="Scroll down"
              className="h-14 flex items-center justify-center border-t-2 border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ff0000] active:bg-[#ff0000] cursor-pointer"
            >
              <ChevronDown className="w-7 h-7" />
            </button>
            <button
              type="button"
              onClick={() => jumpToEdge('bottom')}
              title="Jump to bottom (End)"
              aria-label="Jump to bottom"
              className="h-11 flex items-center justify-center border-t border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#ff0000] cursor-pointer"
            >
              <ChevronsDown className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Footer Hint */}
        <div className="px-5 py-2.5 border-t-2 border-[#ffffff] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[#ffffff]">
              Keys: 1–6 Core · [ / ] Prev/Next · Hold arrows or drag rail to scroll
            </span>
          </div>
          <span className="text-[#ff0000]">
            All {VISUAL_STYLES.length} styles run in pure #000000 / #FFFFFF / #FF0000
          </span>
        </div>
      </div>
    </div>
  );
};
