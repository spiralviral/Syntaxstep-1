import { VisualMode } from '../types';
import { VISUAL_STYLES_PART_1 } from './catalogPart1';
import { VISUAL_STYLES_PART_2 } from './catalogPart2';
import { VISUAL_STYLES_PART_3 } from './catalogPart3';
import { VISUAL_STYLES_PART_4 } from './catalogPart4';
import { VISUAL_STYLES_PART_5 } from './catalogPart5';
import { VisualCategory, VisualStyleMeta } from './catalogTypes';

export type { VisualCategory, VisualStyleMeta };

export const VISUAL_CATEGORIES: Array<'All' | VisualCategory> = [
  'All',
  'Core',
  'Scan & Code',
  'Oscilloscope',
  'Geometric',
  'Lattice & Grid',
  'Field & Flow',
  'Spectral',
  'Glitch & Data',
  'Sculptural',
  'Symbolic',
  'Kené & Tribal',
  'Dither',
  'Syntax',
  'Entheo',
  'Kinetic',
  'Material',
  'Build Arc',
  'Moiré',
  'Texture',
];

export const VISUAL_STYLES: VisualStyleMeta[] = [
  ...VISUAL_STYLES_PART_1,
  ...VISUAL_STYLES_PART_2,
  ...VISUAL_STYLES_PART_3,
  ...VISUAL_STYLES_PART_4,
  ...VISUAL_STYLES_PART_5,
];

export const CORE_VISUAL_MODES: VisualStyleMeta[] = VISUAL_STYLES.filter((s) => s.isCore);

export function getVisualStyleMeta(id: VisualMode): VisualStyleMeta {
  return VISUAL_STYLES.find((s) => s.id === id) ?? VISUAL_STYLES[0];
}
