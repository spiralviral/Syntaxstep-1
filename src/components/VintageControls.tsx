import React, { useRef, useState } from 'react';

interface VintageToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  onText?: string;
  offText?: string;
  title?: string;
  size?: 'xs' | 'sm';
  accentOn?: boolean;
  ariaLabel?: string;
  inlineLabel?: boolean;
}

/**
 * Vintage panel-mounted bat-handle toggle switch rendered in pure #000000 / #FFFFFF / #FF0000.
 * Features mounting screws, hex bushing nut, snapping angled bat lever, and red lamp bar.
 */
export const VintageToggle: React.FC<VintageToggleProps> = ({
  checked,
  onChange,
  label,
  onText,
  offText,
  title,
  size = 'sm',
  accentOn = true,
  ariaLabel,
  inlineLabel = false,
}) => {
  const isXs = size === 'xs';
  const activeColor = accentOn ? '#ff0000' : '#ffffff';

  const switchSvg = (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 border bg-[#000000] transition-colors ${
        checked ? 'border-[#ff0000]' : 'border-[#ffffff]'
      } ${isXs ? 'w-[28px] h-[18px]' : 'w-[30px] h-[34px]'}`}
    >
      {isXs ? (
        <svg viewBox="0 0 28 18" className="w-full h-full block" aria-hidden="true">
          {/* Mounting rivets */}
          <rect x="2" y="2" width="1.5" height="1.5" fill="#ffffff" />
          <rect x="24.5" y="14.5" width="1.5" height="1.5" fill="#ffffff" />
          {/* Slotted channel */}
          <rect x="5" y="7" width="18" height="4" fill="#000000" stroke="#ffffff" strokeWidth="1" />
          {/* Active red lamp pip */}
          <rect x={checked ? '22' : '2'} y="2" width="4" height="2" fill={checked ? activeColor : '#000000'} />
          {/* Bat-handle lever snapping left (OFF) / right (ON) */}
          {checked ? (
            <g>
              <polygon points="15,9 22,4 24,6 17,11" fill={activeColor} stroke="#ffffff" strokeWidth="0.7" />
              <circle cx="14" cy="9" r="3" fill="#000000" stroke="#ffffff" strokeWidth="1.2" />
              <circle cx="14" cy="9" r="1.1" fill={activeColor} />
            </g>
          ) : (
            <g>
              <polygon points="13,9 6,4 4,6 11,11" fill="#ffffff" stroke="#000000" strokeWidth="0.7" />
              <circle cx="14" cy="9" r="3" fill="#000000" stroke="#ffffff" strokeWidth="1.2" />
              <circle cx="14" cy="9" r="1.1" fill="#ffffff" />
            </g>
          )}
        </svg>
      ) : (
        <svg viewBox="0 0 30 34" className="w-full h-full block" aria-hidden="true">
          {/* Top & bottom mounting screws */}
          <circle cx="15" cy="4" r="1.4" fill="#ffffff" />
          <line x1="13.8" y1="4" x2="16.2" y2="4" stroke="#000000" strokeWidth="0.7" />
          <circle cx="15" cy="30" r="1.4" fill="#ffffff" />
          <line x1="13.8" y1="30" x2="16.2" y2="30" stroke="#000000" strokeWidth="0.7" />
          {/* Red lamp indicator at top of switch plate */}
          <rect
            x="4"
            y="2.5"
            width="6"
            height="3"
            fill={checked ? activeColor : '#000000'}
            stroke={checked ? activeColor : '#ffffff'}
            strokeWidth="0.8"
          />
          {/* Hex bushing collar */}
          <polygon
            points="15,11 20.2,14 20.2,20 15,23 9.8,20 9.8,14"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="1.1"
          />
          <circle cx="15" cy="17" r="3.4" fill="#000000" stroke="#ffffff" strokeWidth="1" />
          {/* Vertical bat-handle lever */}
          {checked ? (
            <g>
              <polygon
                points="12.6,17 17.4,17 19.2,7.5 10.8,7.5"
                fill={activeColor}
                stroke="#ffffff"
                strokeWidth="0.9"
              />
              <rect x="11.2" y="8.2" width="7.6" height="2" fill="#ffffff" />
            </g>
          ) : (
            <g>
              <polygon
                points="12.6,17 17.4,17 19.2,26.5 10.8,26.5"
                fill="#ffffff"
                stroke="#000000"
                strokeWidth="0.8"
              />
              <rect x="11.2" y="23.8" width="7.6" height="2" fill="#000000" />
            </g>
          )}
        </svg>
      )}
    </span>
  );

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || label}
      title={title || `${label}: ${checked ? onText || 'On' : offText || 'Off'}`}
      onClick={() => onChange(!checked)}
      className={`group inline-flex items-center cursor-pointer select-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#ff0000] focus-visible:outline-offset-2 ${
        inlineLabel ? 'flex-row gap-1.5' : 'flex-col gap-0.5'
      }`}
    >
      {switchSvg}
      <span
        className={`font-mono leading-none whitespace-nowrap tracking-wider ${
          isXs ? 'text-[9px]' : 'text-[9px]'
        } ${checked ? 'text-[#ff0000] font-semibold' : 'text-[#ffffff] group-hover:text-[#ff0000]'}`}
      >
        {checked && onText ? onText : !checked && offText ? offText : label}
      </span>
    </button>
  );
};

interface VintageKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  displayValue: string;
  onChange: (next: number) => void;
  size?: number;
  lockedBadge?: boolean;
  ariaLabel?: string;
}

const START_ANGLE = -135;
const SWEEP_ANGLE = 270;

/**
 * Vintage fluted rotary potentiometer knob with 11 calibrated radial ticks,
 * pure black/white/red styling, drag/wheel/keyboard/double-click reset control.
 */
export const VintageKnob: React.FC<VintageKnobProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  displayValue,
  onChange,
  size = 52,
  lockedBadge = false,
  ariaLabel,
}) => {
  const [active, setActive] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const cancelRef = useRef(false);
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);

  const clamped = Math.max(min, Math.min(max, value));
  const norm = max > min ? (clamped - min) / (max - min) : 0;
  const angleDeg = START_ANGLE + norm * SWEEP_ANGLE;

  const snap = (raw: number) => {
    const c = Math.max(min, Math.min(max, raw));
    const snapped = Math.round((c - min) / step) * step + min;
    const dec = step < 1 ? Math.max(1, String(step).split('.')[1]?.length || 2) : 0;
    return Number(Math.max(min, Math.min(max, snapped)).toFixed(dec));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragRef.current = { startY: e.clientY, startVal: clamped };
    setActive(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    const sensitivity = e.shiftKey ? 0.0022 : 0.0075;
    const next = snap(dragRef.current.startVal + dy * sensitivity * (max - min));
    if (next !== value) onChange(next);
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setActive(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    const mult = e.shiftKey ? 1 : Math.max(1, Math.round((max - min) / step / 40));
    onChange(snap(clamped + dir * step * mult));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let delta = 0;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') delta = step;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') delta = -step;
    else if (e.key === 'PageUp') delta = step * 5;
    else if (e.key === 'PageDown') delta = -step * 5;
    else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
      return;
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
      return;
    }
    if (delta !== 0) {
      e.preventDefault();
      onChange(snap(clamped + delta));
    }
  };

  const ticks = 11;
  const knurls = 16;
  const cx = 32;
  const cy = 32;

  return (
    <div className="flex flex-col items-center gap-0.5 select-none">
      <div
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel || label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        title={`${label}: ${displayValue} (drag up/down, scroll, or double-click to reset)`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        onDoubleClick={() => {
          if (defaultValue !== undefined) onChange(snap(defaultValue));
        }}
        className="relative cursor-ns-resize touch-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#ff0000]"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 64 64" className="w-full h-full block" aria-hidden="true">
          {/* Outer calibrated scale ticks */}
          {Array.from({ length: ticks }, (_, i) => {
            const t = i / (ticks - 1);
            const a = ((START_ANGLE + t * SWEEP_ANGLE - 90) * Math.PI) / 180;
            const r1 = i === 0 || i === ticks - 1 || i === 5 ? 24.5 : 26;
            const r2 = 30.5;
            const lit = t <= norm + 0.001;
            return (
              <line
                key={i}
                x1={cx + Math.cos(a) * r1}
                y1={cy + Math.sin(a) * r1}
                x2={cx + Math.cos(a) * r2}
                y2={cy + Math.sin(a) * r2}
                stroke={lit ? '#ff0000' : '#ffffff'}
                strokeWidth={i === 0 || i === ticks - 1 || i === 5 ? 2 : 1.2}
              />
            );
          })}

          {/* Rotating fluted/knurled vintage dial body */}
          <g transform={`rotate(${angleDeg} ${cx} ${cy})`}>
            {/* Outer knurled ring notches */}
            <circle cx={cx} cy={cy} r="21" fill="#000000" stroke="#ffffff" strokeWidth="1.5" />
            {Array.from({ length: knurls }, (_, i) => {
              const a = (i / knurls) * Math.PI * 2;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(a) * 18.2}
                  y1={cy + Math.sin(a) * 18.2}
                  x2={cx + Math.cos(a) * 21.4}
                  y2={cy + Math.sin(a) * 21.4}
                  stroke="#ffffff"
                  strokeWidth="1.4"
                />
              );
            })}
            {/* Recessed inner cap */}
            <circle
              cx={cx}
              cy={cy}
              r="15.5"
              fill={active ? '#ff0000' : '#000000'}
              stroke="#ffffff"
              strokeWidth="1.2"
            />
            {/* Bold white/red indicator pointer needle */}
            <rect
              x={cx - 1.6}
              y={cy - 19.5}
              width="3.2"
              height="15"
              fill={active ? '#ffffff' : '#ff0000'}
            />
            <circle cx={cx} cy={cy} r="2.8" fill="#ffffff" />
          </g>
        </svg>
      </div>

      <div className="flex flex-col items-center leading-tight">
        {draft === null ? (
          <button
            type="button"
            title={`Type ${label} (${min} to ${max})`}
            onClick={() => {
              cancelRef.current = false;
              setDraft(String(clamped));
            }}
            className="font-mono text-[11px] tabular-nums font-semibold text-[#ff0000] cursor-text hover:underline"
          >
            {displayValue}
          </button>
        ) : (
          <input
            autoFocus
            inputMode="decimal"
            aria-label={`${label} value`}
            value={draft}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              const n = parseFloat(draft.replace(',', '.'));
              if (!cancelRef.current && Number.isFinite(n)) onChange(snap(n));
              setDraft(null);
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') cancelRef.current = true;
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
            }}
            className="w-12 bg-[#000000] border border-[#ff0000] text-center font-mono text-[11px] text-[#ffffff] focus:outline-none"
          />
        )}
        <span className="font-mono text-[9px] tracking-wider uppercase text-[#ffffff] inline-flex items-center gap-0.5">
          <span>{label}</span>
          {lockedBadge && <span className="text-[#ff0000] font-bold">·L</span>}
        </span>
      </div>
    </div>
  );
};

interface VintageFaderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Vintage machined horizontal fader slider with recessed tick rail and notched cap.
 */
export const VintageFader: React.FC<VintageFaderProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  ariaLabel,
  className = '',
}) => (
  <div className={`relative flex items-center w-full h-5 ${className}`}>
    {/* Background calibration tick marks */}
    <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-[3px]">
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className={`w-px ${i === 0 || i === 4 || i === 8 ? 'h-3 bg-[#ffffff]' : 'h-1.5 bg-[#ffffff]'}`}
        />
      ))}
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(Number(e.target.value))}
      className="vintage-fader relative z-10"
    />
  </div>
);
