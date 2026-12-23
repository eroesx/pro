import type { CompanionBase, ThemeColorId } from '../types';

export interface CharacterAnchor {
  /** Horizontal center of the character face on front/back view (0..420) */
  cx: number;
  /** Y coordinate of the top of the forehead/crown where hats rest */
  crownY: number;
  /** Y coordinate of the eyes line */
  eyeY: number;
  /** Half distance between left & right eye centers */
  eyeHalfSep: number;
  /** Approximate eye lens radius */
  eyeR: number;
  /** Width of the head (for headphones & astronaut helmet bubble) */
  headW: number;
  /** Y coordinate of the neck/collar */
  neckY: number;
  /** Y coordinate of the chest/torso center */
  chestY: number;
  /** Width of the torso/chest area */
  chestW: number;
  /** Head X center on LEFT profile view */
  leftHeadX: number;
  /** Head X center on RIGHT profile view */
  rightHeadX: number;
  /** Extra top Y padding for astronaut helmet bubble center */
  helmetCenterY: number;
  /** Radius of astronaut helmet bubble */
  helmetR: number;
}

export const CHARACTER_ANCHORS: Record<CompanionBase, CharacterAnchor> = {
  cat: {
    cx: 210, crownY: 74, eyeY: 158, eyeHalfSep: 40, eyeR: 25,
    headW: 196, neckY: 228, chestY: 288, chestW: 112,
    leftHeadX: 190, rightHeadX: 230, helmetCenterY: 152, helmetR: 118,
  },
  dog: {
    cx: 210, crownY: 70, eyeY: 162, eyeHalfSep: 43, eyeR: 24,
    headW: 186, neckY: 242, chestY: 292, chestW: 100,
    leftHeadX: 188, rightHeadX: 232, helmetCenterY: 158, helmetR: 118,
  },
  horse: {
    cx: 207, crownY: 108, eyeY: 174, eyeHalfSep: 31, eyeR: 19,
    headW: 120, neckY: 244, chestY: 296, chestW: 92,
    leftHeadX: 144, rightHeadX: 276, helmetCenterY: 162, helmetR: 96,
  },
  cow: {
    cx: 209, crownY: 80, eyeY: 160, eyeHalfSep: 41, eyeR: 22,
    headW: 166, neckY: 246, chestY: 296, chestW: 118,
    leftHeadX: 132, rightHeadX: 288, helmetCenterY: 154, helmetR: 112,
  },
  sheep: {
    cx: 210, crownY: 64, eyeY: 160, eyeHalfSep: 33, eyeR: 22,
    headW: 170, neckY: 238, chestY: 286, chestW: 126,
    leftHeadX: 146, rightHeadX: 274, helmetCenterY: 146, helmetR: 114,
  },
  lion: {
    cx: 208, crownY: 66, eyeY: 160, eyeHalfSep: 42, eyeR: 23,
    headW: 208, neckY: 254, chestY: 306, chestW: 94,
    leftHeadX: 146, rightHeadX: 274, helmetCenterY: 152, helmetR: 124,
  },
  elephant: {
    cx: 210, crownY: 88, eyeY: 166, eyeHalfSep: 42, eyeR: 22,
    headW: 168, neckY: 248, chestY: 292, chestW: 120,
    leftHeadX: 176, rightHeadX: 244, helmetCenterY: 162, helmetR: 116,
  },
  giraffe: {
    cx: 209, crownY: 96, eyeY: 154, eyeHalfSep: 31, eyeR: 20,
    headW: 114, neckY: 244, chestY: 302, chestW: 78,
    leftHeadX: 156, rightHeadX: 264, helmetCenterY: 148, helmetR: 92,
  },
  bear: {
    cx: 210, crownY: 68, eyeY: 154, eyeHalfSep: 36, eyeR: 22,
    headW: 184, neckY: 220, chestY: 286, chestW: 128,
    leftHeadX: 212, rightHeadX: 208, helmetCenterY: 146, helmetR: 114,
  },
  wolf: {
    cx: 202, crownY: 70, eyeY: 154, eyeHalfSep: 41, eyeR: 24,
    headW: 188, neckY: 238, chestY: 290, chestW: 112,
    leftHeadX: 148, rightHeadX: 272, helmetCenterY: 146, helmetR: 118,
  },
  fox: {
    cx: 186, crownY: 78, eyeY: 168, eyeHalfSep: 39, eyeR: 22,
    headW: 184, neckY: 244, chestY: 290, chestW: 94,
    leftHeadX: 180, rightHeadX: 240, helmetCenterY: 154, helmetR: 112,
  },
  rabbit: {
    cx: 209, crownY: 140, eyeY: 200, eyeHalfSep: 35, eyeR: 21,
    headW: 142, neckY: 254, chestY: 306, chestW: 88,
    leftHeadX: 208, rightHeadX: 212, helmetCenterY: 190, helmetR: 96,
  },
  eagle: {
    cx: 210, crownY: 74, eyeY: 146, eyeHalfSep: 39, eyeR: 23,
    headW: 192, neckY: 222, chestY: 288, chestW: 128,
    leftHeadX: 176, rightHeadX: 244, helmetCenterY: 142, helmetR: 114,
  },
  penguin: {
    cx: 209, crownY: 88, eyeY: 166, eyeHalfSep: 37, eyeR: 22,
    headW: 172, neckY: 236, chestY: 294, chestW: 138,
    leftHeadX: 205, rightHeadX: 215, helmetCenterY: 158, helmetR: 112,
  },
  turtle: {
    cx: 209, crownY: 96, eyeY: 166, eyeHalfSep: 37, eyeR: 24,
    headW: 162, neckY: 242, chestY: 294, chestW: 126,
    leftHeadX: 174, rightHeadX: 246, helmetCenterY: 164, helmetR: 108,
  },
};

export interface ThemePalette {
  id: ThemeColorId;
  bg: string;
  bgSoft: string;
  bgDeep: string;
  ring: string;
  accent: string;
  text: string;
  pedestal: string;
  swatchFrom: string;
  swatchTo: string;
  buttonBg: string;
  buttonHover: string;
}

export const THEME_PALETTES: Record<ThemeColorId, ThemePalette> = {
  emerald: {
    id: 'emerald',
    bg: '#ECFDF5',
    bgSoft: '#D1FAE5',
    bgDeep: '#A7F3D0',
    ring: '#059669',
    accent: '#10B981',
    text: '#065F46',
    pedestal: 'rgba(5, 150, 105, 0.24)',
    swatchFrom: '#10B981',
    swatchTo: '#047857',
    buttonBg: 'bg-emerald-600',
    buttonHover: 'hover:bg-emerald-700',
  },
  cobalt: {
    id: 'cobalt',
    bg: '#EFF6FF',
    bgSoft: '#DBEAFE',
    bgDeep: '#BFDBFE',
    ring: '#2563EB',
    accent: '#3B82F6',
    text: '#1E40AF',
    pedestal: 'rgba(37, 99, 235, 0.24)',
    swatchFrom: '#3B82F6',
    swatchTo: '#1D4ED8',
    buttonBg: 'bg-blue-600',
    buttonHover: 'hover:bg-blue-700',
  },
  amber: {
    id: 'amber',
    bg: '#FFFBEB',
    bgSoft: '#FEF3C7',
    bgDeep: '#FDE68A',
    ring: '#D97706',
    accent: '#F59E0B',
    text: '#92400E',
    pedestal: 'rgba(217, 119, 6, 0.24)',
    swatchFrom: '#F59E0B',
    swatchTo: '#B45309',
    buttonBg: 'bg-amber-600',
    buttonHover: 'hover:bg-amber-700',
  },
  rose: {
    id: 'rose',
    bg: '#FFF1F2',
    bgSoft: '#FFE4E6',
    bgDeep: '#FECDD3',
    ring: '#E11D48',
    accent: '#F43F5E',
    text: '#9F1239',
    pedestal: 'rgba(225, 29, 72, 0.24)',
    swatchFrom: '#F43F5E',
    swatchTo: '#BE123C',
    buttonBg: 'bg-rose-600',
    buttonHover: 'hover:bg-rose-700',
  },
};
