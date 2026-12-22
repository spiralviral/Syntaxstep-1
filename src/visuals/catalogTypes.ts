import { VisualMode } from '../types';

export type VisualCategory =
  | 'Core'
  | 'Scan & Code'
  | 'Oscilloscope'
  | 'Geometric'
  | 'Lattice & Grid'
  | 'Field & Flow'
  | 'Spectral'
  | 'Glitch & Data'
  | 'Sculptural'
  | 'Symbolic'
  | 'Kené & Tribal'
  | 'Dither'
  | 'Syntax'
  | 'Entheo'
  | 'Kinetic'
  | 'Material'
  | 'Build Arc'
  | 'Moiré'
  | 'Texture';

export interface VisualStyleMeta {
  id: VisualMode;
  index: string;
  label: string;
  category: VisualCategory;
  description: string;
  isCore?: boolean;
}
