export interface BarcodeSlice {
  yFrac: number;
  hFrac: number;
  speed: number;
  scaleX: number;
  seedRow: number;
  threshold: number;
  bandBin: number;
  tier: 'sub' | 'mid' | 'high';
  subColumns: 1 | 2 | 3 | 4;
  invertBias: number;
}

export interface ExclusionBlock {
  xFrac: number;
  yFrac: number;
  wFrac: number;
  hFrac: number;
  life: number;
  kind: 'block' | 'slash' | 'frame';
  isRed: boolean;
}

export interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  isRed: boolean;
}

export interface FractureRay {
  angle: number;
  len: number;
  life: number;
  accent: boolean;
}

export interface XYHistoryFrame {
  left: Float32Array;
  right: Float32Array;
}

export interface VisualPalette {
  bg: string;
  fg: string;
  fgHigh: string;
  fgMid: string;
  fgSoft: string;
  fgGrid: string;
  accent: string;
}

export const HEX_CHARS = '0123456789ABCDEF';
export const NOISE_LUT_W = 256;
export const NOISE_LUT_H = 64;

/** Strict black, white, and red palette — zero grey tones anywhere. */
export function makePalette(inverted: boolean): VisualPalette {
  const fg = inverted ? '#000000' : '#ffffff';
  const bg = inverted ? '#ffffff' : '#000000';
  return {
    bg,
    fg,
    fgHigh: fg,
    fgMid: fg,
    fgSoft: fg,
    fgGrid: fg,
    accent: '#ff0000',
  };
}
