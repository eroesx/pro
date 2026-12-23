export interface EvolutionInfo {
  stage: 1 | 2 | 3 | 4;
  minXp: number;
  nextXp: number | null;
  progressPct: number;
  titleKey: 'stage1Title' | 'stage2Title' | 'stage3Title' | 'stage4Title';
}

export const EVOLUTION_THRESHOLDS: {
  stage: 1 | 2 | 3 | 4;
  minXp: number;
  nextXp: number | null;
  titleKey: 'stage1Title' | 'stage2Title' | 'stage3Title' | 'stage4Title';
}[] = [
  { stage: 1, minXp: 0, nextXp: 250, titleKey: 'stage1Title' },
  { stage: 2, minXp: 250, nextXp: 600, titleKey: 'stage2Title' },
  { stage: 3, minXp: 600, nextXp: 1200, titleKey: 'stage3Title' },
  { stage: 4, minXp: 1200, nextXp: null, titleKey: 'stage4Title' },
];

export function getEvolutionStage(xp: number): EvolutionInfo {
  const safeXp = Math.max(0, Math.round(xp));
  let current = EVOLUTION_THRESHOLDS[0];
  for (const tier of EVOLUTION_THRESHOLDS) {
    if (safeXp >= tier.minXp) {
      current = tier;
    }
  }

  if (current.nextXp === null) {
    return {
      ...current,
      progressPct: 100,
    };
  }

  const span = current.nextXp - current.minXp;
  const gained = safeXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    ...current,
    progressPct,
  };
}
