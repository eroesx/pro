import type { CompanionBase } from '../types';

export type CharacterView = 'front' | 'right' | 'back' | 'left';

export const COMPANION_BASES: readonly CompanionBase[] = [
  'cat',
  'dog',
  'horse',
  'cow',
  'sheep',
  'lion',
  'elephant',
  'giraffe',
  'bear',
  'wolf',
  'fox',
  'rabbit',
  'eagle',
  'penguin',
  'turtle',
] as const;

const VALID_BASE_SET = new Set<string>(COMPANION_BASES);

const LEGACY_BASE_MAP: Record<string, CompanionBase> = {
  owl: 'eagle',
  bird: 'penguin',
  deer: 'giraffe',
  panda: 'bear',
};

export function normalizeCompanionBase(raw?: string | null): CompanionBase {
  if (!raw) return 'cat';
  if (VALID_BASE_SET.has(raw)) return raw as CompanionBase;
  return LEGACY_BASE_MAP[raw] ?? 'cat';
}

export function getCharacterSprite(base: CompanionBase, view: CharacterView = 'front'): string {
  const safeBase = normalizeCompanionBase(base);
  return `/assets/characters/${safeBase}_${view}.webp`;
}

export function angleToCharacterView(angle: number | null | undefined): CharacterView {
  if (angle === null || angle === undefined || Number.isNaN(angle)) return 'front';
  const twoPi = Math.PI * 2;
  const norm = ((angle % twoPi) + twoPi) % twoPi;
  if (norm >= Math.PI * 0.25 && norm < Math.PI * 0.75) return 'right';
  if (norm >= Math.PI * 0.75 && norm < Math.PI * 1.25) return 'back';
  if (norm >= Math.PI * 1.25 && norm < Math.PI * 1.75) return 'left';
  return 'front';
}
