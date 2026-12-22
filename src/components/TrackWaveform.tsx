import React, { useEffect, useRef } from 'react';
import { SyntaxstepTrackPlayer } from '../audio/trackPlayer';
import { TrackAnalysis } from '../types';

interface TrackWaveformProps {
  analysis: TrackAnalysis;
  trackPlayer: SyntaxstepTrackPlayer;
  onPlayheadTick: (sec: number) => void;
  onSeek: (sec: number) => void;
  compact?: boolean;
}

/**
 * Pure black/white/red interactive peak waveform timeline with
 * red downbeat grid lines, bold drop flags, and click/drag scrubbing.
 */
export const TrackWaveform: React.FC<TrackWaveformProps> = ({
  analysis,
  trackPlayer,
  onPlayheadTick,
  onSeek,
  compact = false,
}) => {
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrubbingRef = useRef(false);

  useEffect(() => {
    let rafId = 0;
    let lastUiTick = 0;

    const draw = (now: number) => {
      const canvas = waveCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(compact ? 36 : 56, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Pure black ground
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const dur = Math.max(0.01, analysis.durationSec);
      const curSec = trackPlayer.getCurrentTime();
      const curX = (curSec / dur) * w;

      // Center zero-axis
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, Math.floor(h * 0.5), w, 1);

      // Beat grid ticks (#FF0000 for downbeats, #FFFFFF ticks on top/bottom rail)
      const beatPath = new Path2D();
      const downPath = new Path2D();
      for (let i = 0; i < analysis.beats.length; i++) {
        const bx = Math.round((analysis.beats[i] / dur) * w);
        if (i % 4 === 0) {
          downPath.rect(bx, 0, 1, h);
        } else {
          beatPath.rect(bx, 0, 1, 5);
          beatPath.rect(bx, h - 5, 1, 5);
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.fill(beatPath);
      ctx.fillStyle = '#ff0000';
      ctx.fill(downPath);

      // Normalized peak waveform (played = red, upcoming = white)
      const peaks = analysis.waveformPeaks;
      const count = peaks.length;
      const barW = Math.max(1, w / count - 0.8);
      const playedPath = new Path2D();
      const remainPath = new Path2D();
      const midY = h * 0.5;
      const ampMax = h * 0.39;

      for (let i = 0; i < count; i++) {
        const x = (i / count) * w;
        const amp = Math.max(1.5, peaks[i] * ampMax);
        const y = midY - amp;
        const bh = amp * 2;
        if (x <= curX) playedPath.rect(x, y, barW, bh);
        else remainPath.rect(x, y, barW, bh);
      }
      ctx.fillStyle = '#ff0000';
      ctx.fill(playedPath);
      ctx.fillStyle = '#ffffff';
      ctx.fill(remainPath);

      // Drop markers — sharp red flags on top rail
      for (let i = 0; i < analysis.drops.length; i++) {
        const dx = Math.round((analysis.drops[i] / dur) * w);
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(dx - 1, 0, 3, h);
        ctx.fillRect(dx - 4, 0, 9, 8);
      }

      // Live playhead cursor
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(curX) - 1, 0, 3, h);
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(Math.round(curX), 0, 1, h);

      if (now - lastUiTick > 100) {
        lastUiTick = now;
        onPlayheadTick(curSec);
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [analysis, trackPlayer, onPlayheadTick]);

  const seekFromPointer = (clientX: number) => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const sec = ratio * analysis.durationSec;
    onPlayheadTick(sec);
    onSeek(sec);
  };

  return (
    <div className="border border-[#ffffff] bg-[#000000] relative">
      <canvas
        ref={waveCanvasRef}
        onPointerDown={(e) => {
          scrubbingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          seekFromPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (scrubbingRef.current) seekFromPointer(e.clientX);
        }}
        onPointerUp={(e) => {
          scrubbingRef.current = false;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // noop
          }
        }}
        className={`block w-full cursor-ew-resize select-none ${compact ? 'h-11' : 'h-20'}`}
      />
    </div>
  );
};
