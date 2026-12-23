import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Lightbulb } from 'lucide-react';
import { CURIOSITY_WONDERS } from '../data/curiosityCards';
import { t } from '../i18n/translations';
import type { Language } from '../types';

interface DailyCuriosityCardProps {
  language: Language;
  solvedIds: string[];
  onSolveWonder: (wonderId: string) => void;
}

export const DailyCuriosityCard: React.FC<DailyCuriosityCardProps> = ({
  language,
  solvedIds,
  onSolveWonder,
}) => {
  const [index, setIndex] = useState(0);
  const [selectedGuess, setSelectedGuess] = useState<number | null>(null);

  const wonder = CURIOSITY_WONDERS[index % CURIOSITY_WONDERS.length];
  const alreadySolved = solvedIds.includes(wonder.id);
  const revealed = selectedGuess !== null || alreadySolved;

  const handleGuess = (gIdx: number) => {
    if (selectedGuess !== null) return;
    setSelectedGuess(gIdx);
    if (!alreadySolved) {
      onSolveWonder(wonder.id);
    }
  };

  const handleNext = () => {
    setSelectedGuess(null);
    setIndex((i) => (i + 1) % CURIOSITY_WONDERS.length);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-amber-600" />
          <h2 className="text-base font-bold text-slate-900">
            {t(language, 'curiosityTitle')}
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {wonder.subjectTag[language]}
        </span>
      </div>

      <p className="text-sm font-bold text-slate-900 leading-snug">
        {wonder.question[language]}
      </p>

      <div className="space-y-2">
        {wonder.guesses.map((g, gIdx) => {
          const isCorrect = gIdx === wonder.correctGuessIndex;
          const isPicked = selectedGuess === gIdx;

          let cls = 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-800';
          if (revealed && isCorrect) {
            cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
          } else if (revealed && isPicked && !isCorrect) {
            cls = 'border-amber-300 bg-amber-50 text-amber-900';
          }

          return (
            <button
              key={gIdx}
              type="button"
              disabled={revealed}
              onClick={() => handleGuess(gIdx)}
              className={`w-full min-h-[44px] text-left rounded-xl border px-3.5 py-2 text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${cls}`}
            >
              <span>{g[language]}</span>
              {revealed && isCorrect && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-amber-900">
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-600" />
              <span>{t(language, 'curiositySolved')}</span>
            </span>
          </div>
          <p className="text-xs text-amber-950 leading-relaxed">
            {wonder.discoveryAnswer[language]}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] font-medium text-slate-400">
          {t(language, 'curiosityReveal')}
        </span>
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 min-h-[38px] px-2 cursor-pointer"
        >
          <span>{t(language, 'nextCuriosity')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
