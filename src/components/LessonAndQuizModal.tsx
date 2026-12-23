import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  Lightbulb,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { t } from '../i18n/translations';
import type {
  CharacterConfig,
  CompanionMood,
  Language,
  PathNode,
  TimerSettings,
} from '../types';
import {
  playCorrectSound,
  playSuccessFanfare,
  playWrongSound,
} from '../utils/soundEffects';
import { CharacterAvatar } from './CharacterAvatar';

interface LessonAndQuizModalProps {
  language: Language;
  node: PathNode;
  initialMode: 'lesson' | 'quiz';
  timerSettings: TimerSettings;
  character: CharacterConfig;
  xp: number;
  initialMood?: CompanionMood;
  onClose: () => void;
  onCompleteQuiz: (result: {
    node: PathNode;
    score: number;
    maxCombo: number;
    durationSeconds: number;
    correctQuestionIds: string[];
    missedQuestionIds: string[];
  }) => { xpEarned: number; gemsEarned: number };
  onRequestBreak: () => void;
}

const SPEECH_LANG_MAP: Record<Language, string> = {
  tr: 'tr-TR',
  en: 'en-US',
  de: 'de-DE',
};

export const LessonAndQuizModal: React.FC<LessonAndQuizModalProps> = ({
  language,
  node,
  initialMode,
  timerSettings,
  character,
  xp,
  initialMood = 'happy',
  onClose,
  onCompleteQuiz,
  onRequestBreak,
}) => {
  const [mode, setMode] = useState<'lesson' | 'quiz' | 'result'>(initialMode);
  const [cardIndex, setCardIndex] = useState(0);

  // Quiz state
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [secondChanceUsed, setSecondChanceUsed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);
  const [scorePoints, setScorePoints] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctIds, setCorrectIds] = useState<string[]>([]);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [cheerBurstKey, setCheerBurstKey] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(
    timerSettings.quizMinutesPerTest * 60
  );
  const [earnedReward, setEarnedReward] = useState<{ xpEarned: number; gemsEarned: number } | null>(
    null
  );
  const [isSpeaking, setIsSpeaking] = useState(false);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  useEffect(() => {
    stopSpeech();
  }, [mode, cardIndex, qIndex]);

  useEffect(() => {
    setQuestionSeconds(0);
  }, [qIndex, mode]);

  useEffect(() => {
    if (mode !== 'quiz') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setQuestionSeconds((prev) => prev + 1);
      if (timerSettings.timedQuizEnabled) {
        setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [mode, timerSettings.timedQuizEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeech();
        onClose();
        return;
      }
      if (mode === 'quiz' && node.questions[qIndex]) {
        const current = node.questions[qIndex];
        const keyLower = e.key.toLowerCase();
        const optionIdx =
          keyLower >= '1' && keyLower <= '4'
            ? Number(keyLower) - 1
            : keyLower >= 'a' && keyLower <= 'd'
              ? keyLower.charCodeAt(0) - 97
              : -1;
        if (
          optionIdx >= 0 &&
          optionIdx < current.options.length &&
          !checked &&
          !eliminatedOptions.includes(optionIdx)
        ) {
          setSelectedOption(optionIdx);
          return;
        }
        if (e.key === 'Enter') {
          if (!checked && selectedOption !== null) {
            e.preventDefault();
            handleCheck();
          } else if (checked) {
            e.preventDefault();
            handleNextQuestion();
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = SPEECH_LANG_MAP[language];
    utter.rate = 0.95;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const resetQuiz = () => {
    stopSpeech();
    setQIndex(0);
    setSelectedOption(null);
    setEliminatedOptions([]);
    setSecondChanceUsed(false);
    setShowHint(false);
    setChecked(false);
    setScorePoints(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrectIds([]);
    setMissedIds([]);
    setElapsedSeconds(0);
    setQuestionSeconds(0);
    setRemainingSeconds(timerSettings.quizMinutesPerTest * 60);
    setEarnedReward(null);
    setMode('quiz');
  };

  const currentCard = node.lessonCards[cardIndex];
  const currentQ = node.questions[qIndex];
  const nodeHintText =
    node.lessonCards[0]?.tip[language] || t(language, 'mistakeReviewHint');

  const handleCheck = () => {
    if (selectedOption === null || checked) return;

    if (selectedOption === currentQ.correctIndex) {
      playCorrectSound(timerSettings.notificationMode);
      setChecked(true);
      setCheerBurstKey((k) => k + 1);
      setCorrectIds((prev) => [...prev, currentQ.id]);
      if (!secondChanceUsed) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((prev) => Math.max(prev, nextCombo));
        setScorePoints((prev) => prev + 1);
      } else {
        setScorePoints((prev) => prev + 0.7);
      }
      return;
    }

    // Wrong answer: offer a Second Chance on first mistake!
    playWrongSound(timerSettings.notificationMode);
    setCombo(0);
    if (!secondChanceUsed) {
      setSecondChanceUsed(true);
      setShowHint(true);
      setEliminatedOptions((prev) => [...prev, selectedOption]);
      setSelectedOption(null);
    } else {
      setChecked(true);
      setMissedIds((prev) => [...prev, currentQ.id]);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 < node.questions.length) {
      setQIndex((prev) => prev + 1);
      setSelectedOption(null);
      setEliminatedOptions([]);
      setSecondChanceUsed(false);
      setShowHint(false);
      setChecked(false);
    } else {
      const score = Math.round((scorePoints / node.questions.length) * 100);
      playSuccessFanfare(timerSettings.notificationMode);
      if (score >= 80) {
        setCheerBurstKey((k) => k + 1);
      }
      const rewards = onCompleteQuiz({
        node,
        score,
        maxCombo,
        durationSeconds: elapsedSeconds,
        correctQuestionIds: correctIds,
        missedQuestionIds: missedIds,
      });
      setEarnedReward(rewards);
      setMode('result');
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const finalScore = Math.round((scorePoints / Math.max(1, node.questions.length)) * 100);
  const stars = finalScore >= 90 ? 3 : finalScore >= 70 ? 2 : finalScore >= 50 ? 1 : 0;

  const quizLiveMood: CompanionMood = (() => {
    if (mode === 'result') {
      if (finalScore >= 80) return 'happy';
      if (finalScore >= 55) return 'thoughtful';
      return 'motivating';
    }
    if (mode === 'quiz' && currentQ) {
      if (checked) {
        return selectedOption === currentQ.correctIndex ? 'happy' : 'motivating';
      }
      if (secondChanceUsed) return 'motivating';
      if (combo >= 2) return 'happy';
      if (showHint || questionSeconds >= 12) return 'thoughtful';
      return initialMood;
    }
    return 'thoughtful';
  })();

  const quizLiveMessage = (() => {
    if (mode === 'result') {
      if (finalScore >= 80) return t(language, 'moodReasonHappyPerformance');
      if (finalScore >= 55) return t(language, 'moodReasonThoughtfulFocus');
      return t(language, 'moodReasonMotivatingScore');
    }
    if (quizLiveMood === 'happy') return t(language, 'moodQuizHappyCombo');
    if (quizLiveMood === 'motivating') return t(language, 'moodQuizMotivatingNudge');
    return t(language, 'moodQuizHintThoughtful');
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2.5 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={node.title[language]}
    >
      <div className="w-full max-w-3xl max-h-[calc(100dvh-1.25rem)] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              {t(language, 'unitLabel')} {node.unitNumber} ·{' '}
              {mode === 'lesson' ? t(language, 'lessonModeTitle') : node.title[language]}
            </p>
            <h2 className="text-base font-bold text-slate-900 truncate">
              {node.title[language]}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mode === 'quiz' && timerSettings.timedQuizEnabled && (
              <div
                className={`inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-semibold px-2.5 py-1.5 rounded-lg border ${
                  remainingSeconds <= 30
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTimer(remainingSeconds)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label={t(language, 'close')}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* LESSON REVIEW MODE */}
        {mode === 'lesson' && currentCard && (
          <div className="p-4 sm:p-6 md:p-8 space-y-5 overflow-y-auto">
            <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-sans font-semibold text-emerald-700">
                <BookOpen className="w-4 h-4" />
                {t(language, 'lessonModeTitle')}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `${currentCard.title[language]}. ${currentCard.summary[language]}. ${currentCard.example[language]}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 min-h-[38px] font-sans text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? t(language, 'stopListeningBtn') : t(language, 'listenBtn')}</span>
                </button>
                <span>
                  {cardIndex + 1} / {node.lessonCards.length}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                {currentCard.title[language]}
              </h3>
              <p className="text-[15px] text-slate-700 leading-relaxed">
                {currentCard.summary[language]}
              </p>

              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                <p className="text-xs font-semibold text-blue-900">
                  {t(language, 'lessonExample')}
                </p>
                <p className="mt-1 text-sm text-blue-950 font-medium">
                  {currentCard.example[language]}
                </p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-amber-900">
                    {t(language, 'lessonTip')}
                  </p>
                  <p className="mt-0.5 text-sm text-amber-950">
                    {currentCard.tip[language]}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={cardIndex === 0}
                onClick={() => setCardIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 min-h-[48px] text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t(language, 'prevCard')}</span>
              </button>

              {cardIndex + 1 < node.lessonCards.length ? (
                <button
                  type="button"
                  onClick={() => setCardIndex((i) => i + 1)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 min-h-[48px] text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <span>{t(language, 'nextCard')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetQuiz}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 min-h-[48px] text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <span>{t(language, 'goToQuiz')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* QUIZ MODE */}
        {mode === 'quiz' && currentQ && (
          <div className="p-4 sm:p-6 md:p-8 space-y-5 overflow-y-auto">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
                <span className="font-mono tabular-nums">
                  {t(language, 'questionProgress')} {qIndex + 1} / {node.questions.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        `${currentQ.prompt[language]}. ${currentQ.options
                          .map((o, i) => `${String.fromCharCode(65 + i)}: ${o[language]}`)
                          .join('. ')}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 min-h-[36px] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isSpeaking ? t(language, 'stopListeningBtn') : t(language, 'listenBtn')}
                    </span>
                  </button>

                  {!checked && !showHint && (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 min-h-[36px] text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>{t(language, 'hintBtn')}</span>
                    </button>
                  )}

                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-700 font-semibold">
                    <Flame className="w-4 h-4 text-amber-500" />
                    {combo}x
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
                  style={{
                    width: `${((qIndex + (checked ? 1 : 0)) / node.questions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex items-center gap-3">
              <CharacterAvatar
                base={character.base}
                accessory={character.accessory}
                costume={character.costume}
                theme={character.theme}
                xp={xp}
                size="sm"
                speaking={isSpeaking}
                mood={quizLiveMood}
                cheerBurstKey={cheerBurstKey}
              />
              <div className="min-w-0 text-xs">
                <p className="font-bold text-slate-900 truncate">
                  {character.nickname} ·{' '}
                  <span
                    className={
                      quizLiveMood === 'happy'
                        ? 'text-emerald-700'
                        : quizLiveMood === 'thoughtful'
                          ? 'text-blue-700'
                          : 'text-amber-700'
                    }
                  >
                    {t(
                      language,
                      quizLiveMood === 'happy'
                        ? 'moodHappyLabel'
                        : quizLiveMood === 'thoughtful'
                          ? 'moodThoughtfulLabel'
                          : 'moodMotivatingLabel'
                    )}
                  </span>
                </p>
                <p className="text-slate-600 truncate">{quizLiveMessage}</p>
              </div>
            </div>

            <h3 className="text-lg md:text-xl font-bold text-slate-900 leading-snug">
              {currentQ.prompt[language]}
            </h3>

            {timerSettings.timedQuizEnabled && remainingSeconds === 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                {t(language, 'timeUpNotice')}
              </div>
            )}

            {/* Hint / Second Chance Banner */}
            {!checked && (showHint || secondChanceUsed) && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-3.5 flex items-start gap-2.5 text-amber-950">
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  {secondChanceUsed && (
                    <p className="font-bold text-amber-900">
                      {t(language, 'secondChanceMsg')}
                    </p>
                  )}
                  <p className="leading-relaxed">{nodeHintText}</p>
                </div>
              </div>
            )}

            {/* Options Grid */}
            <div className="space-y-3">
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQ.correctIndex;
                const isEliminated = eliminatedOptions.includes(idx);

                let stateClasses = 'border-slate-200 bg-white hover:border-slate-300 text-slate-800';
                if (isEliminated && !checked) {
                  stateClasses = 'border-red-200 bg-red-50/40 text-slate-400 opacity-60 line-through';
                } else if (!checked && isSelected) {
                  stateClasses = 'border-blue-600 bg-blue-50/70 text-blue-950';
                } else if (checked && isCorrect) {
                  stateClasses = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                } else if (checked && isSelected && !isCorrect) {
                  stateClasses = 'border-red-500 bg-red-50 text-red-950';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={checked || isEliminated}
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full min-h-[56px] text-left rounded-xl border p-4 transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${stateClasses}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg border border-current/20 flex items-center justify-center text-xs font-mono font-semibold shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-sm md:text-[15px] font-medium">
                        {opt[language]}
                      </span>
                    </div>
                    {checked && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    )}
                    {((checked && isSelected && !isCorrect) || isEliminated) && (
                      <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {checked && (
              <div
                className={`rounded-xl border p-4 ${
                  selectedOption === currentQ.correctIndex
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                    : 'border-amber-200 bg-amber-50/80 text-amber-950'
                }`}
              >
                <p className="text-xs font-bold">
                  {selectedOption === currentQ.correctIndex
                    ? secondChanceUsed
                      ? t(language, 'secondChanceCorrect')
                      : t(language, 'correctFeedback')
                    : t(language, 'wrongFeedback')}
                </p>
                <p className="mt-1 text-sm leading-relaxed">
                  {currentQ.explanation[language]}
                </p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              {!checked ? (
                <button
                  type="button"
                  disabled={selectedOption === null}
                  onClick={handleCheck}
                  className="min-h-[48px] rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {t(language, 'checkAnswer')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span>
                    {qIndex + 1 < node.questions.length
                      ? t(language, 'nextQuestion')
                      : t(language, 'finishQuiz')}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* RESULT MODE */}
        {mode === 'result' && (
          <div className="p-4 sm:p-6 md:p-8 text-center space-y-6 overflow-y-auto">
            <div className="flex flex-col items-center gap-3">
              <CharacterAvatar
                base={character.base}
                accessory={character.accessory}
                costume={character.costume}
                theme={character.theme}
                xp={xp}
                size="md"
                interactive
                mood={quizLiveMood}
                cheerBurstKey={cheerBurstKey}
              />
              <div className="flex justify-center gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-10 h-10 ${
                      s <= stars
                        ? 'text-amber-500 fill-amber-400'
                        : 'text-slate-200 fill-slate-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-bold text-slate-900">
                {t(language, 'quizResultTitle')}
              </h3>
              <p className="text-sm text-slate-600 mt-1">{node.title[language]}</p>
              <p className="text-xs font-medium text-emerald-700 mt-1.5">{quizLiveMessage}</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-md mx-auto">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{t(language, 'accuracyLabel')}</p>
                <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                  %{finalScore}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <p className="text-xs text-emerald-700">{t(language, 'earnedXp')}</p>
                <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700">
                  +{earnedReward?.xpEarned ?? node.xpReward}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <p className="text-xs text-amber-700">{t(language, 'earnedGems')}</p>
                <p className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-700">
                  +{earnedReward?.gemsEarned ?? node.gemReward}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Coffee className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-950">{t(language, 'takeBreakSuggestion')}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestBreak();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 min-h-[44px] text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{t(language, 'startBreakNow')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={resetQuiz}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 min-h-[48px] text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t(language, 'retryQuiz')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                {t(language, 'backToPath')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
