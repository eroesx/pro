import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gem, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import type { CuriosityPopupQuestion } from '../data/curiosityPopups';
import { t } from '../i18n/translations';
import type { CharacterConfig, Language, NotificationMode } from '../types';
import { getEvolutionStage } from '../utils/evolution';
import { playSuccessFanfare, playWrongSound } from '../utils/soundEffects';
import { CharacterAvatar } from './CharacterAvatar';

interface CuriosityPopupModalProps {
  language: Language;
  character: CharacterConfig;
  xp: number;
  notificationMode?: NotificationMode;
  question: CuriosityPopupQuestion;
  onAnswer: (questionId: string, isCorrect: boolean, gemReward: number) => void;
  onNextQuestion: () => void;
  onClose: () => void;
}

export const CuriosityPopupModal: React.FC<CuriosityPopupModalProps> = ({
  language,
  character,
  xp,
  notificationMode = 'sound_and_visual',
  question,
  onAnswer,
  onNextQuestion,
  onClose,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [cheerBurstKey, setCheerBurstKey] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const stageInfo = getEvolutionStage(xp);
  const answered = selectedIdx !== null;
  const isCorrect = answered && selectedIdx === question.correctIndex;

  useEffect(() => {
    setSelectedIdx(null);
    setIsSpeaking(false);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [question.id]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeech = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const text = `${question.intro[language]} ${question.question[language]}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'tr' ? 'tr-TR' : language === 'de' ? 'de-DE' : 'en-US';
    utter.rate = 0.96;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleChooseOption = (idx: number) => {
    if (answered) return;
    setSelectedIdx(idx);
    const correct = idx === question.correctIndex;
    if (correct) {
      setCheerBurstKey((k) => k + 1);
      playSuccessFanfare(notificationMode);
    } else {
      playWrongSound(notificationMode);
    }
    onAnswer(question.id, correct, question.gemReward);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (!answered && ['1', '2', '3'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < question.options.length) {
          handleChooseOption(idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-2.5 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'popupHeader')}
    >
      <div className="w-full max-w-xl max-h-[calc(100dvh-1.25rem)] flex flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-gradient-to-r from-amber-50/80 via-white to-emerald-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {character.nickname} · {t(language, 'popupHeader')}
              </h2>
              <p className="text-[11px] font-medium text-emerald-700">
                {t(language, 'evolutionStageLabel')} {stageInfo.stage}/4 ·{' '}
                {t(language, stageInfo.titleKey)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 border border-amber-200 px-2.5 py-1 text-xs font-mono font-bold tabular-nums text-amber-800">
              <Gem className="w-3.5 h-3.5 text-amber-600" />+{question.gemReward}{' '}
              {t(language, 'gemsLabel')}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(language, 'close')}
              className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3D Interactive Stage + Question */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto">
          <div className="flex flex-col items-center gap-2">
            <CharacterAvatar
              base={character.base}
              accessory={character.accessory}
              costume={character.costume}
              theme={character.theme}
              xp={xp}
              size="xl"
              interactive
              speaking={isSpeaking || isCorrect}
              mood={answered ? (isCorrect ? 'happy' : 'motivating') : 'thoughtful'}
              cheerBurstKey={cheerBurstKey}
            />
            <p className="text-[11px] font-medium text-slate-500">
              {t(language, 'popupDragHint')}
            </p>
          </div>

          {/* Speech Bubble Question */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-blue-800">{question.intro[language]}</p>
              <button
                type="button"
                onClick={handleToggleSpeech}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 min-h-[34px] text-[11px] font-semibold text-blue-700 hover:bg-blue-50 shrink-0 cursor-pointer"
              >
                {isSpeaking ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{t(language, isSpeaking ? 'stopListeningBtn' : 'listenBtn')}</span>
              </button>
            </div>
            <p className="text-base font-bold text-slate-900 leading-snug">
              {question.question[language]}
            </p>
          </div>

          {/* 3 Answer Options */}
          <div className="space-y-2.5">
            {question.options.map((opt, idx) => {
              const isChosen = selectedIdx === idx;
              const isRightOpt = idx === question.correctIndex;

              let btnClass =
                'border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40';
              if (answered) {
                if (isRightOpt) {
                  btnClass = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                } else if (isChosen) {
                  btnClass = 'border-red-300 bg-red-50 text-red-900';
                } else {
                  btnClass = 'border-slate-100 bg-slate-50 text-slate-400';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleChooseOption(idx)}
                  className={`w-full text-left rounded-xl border px-4 min-h-[48px] py-2.5 text-sm font-medium transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${btnClass}`}
                >
                  <span>
                    <span className="font-mono font-bold mr-2.5 text-slate-400">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt[language]}
                  </span>
                  {answered && isRightOpt && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback + Actions */}
          {answered ? (
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isCorrect ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-sm font-bold ${
                    isCorrect ? 'text-emerald-900' : 'text-amber-900'
                  }`}
                >
                  {isCorrect ? t(language, 'popupCorrectTitle') : t(language, 'popupWrongTitle')}
                </p>
                {isCorrect && (
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-bold text-emerald-700">
                    +{question.gemReward} {t(language, 'gemsLabel')} · +10 XP
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{question.funFact[language]}</p>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="rounded-xl border border-slate-200 bg-white px-4 min-h-[44px] text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  {t(language, 'popupNextQuestion')}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-emerald-600 px-5 min-h-[44px] text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  {t(language, 'close')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {t(language, 'popupAskLater')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
