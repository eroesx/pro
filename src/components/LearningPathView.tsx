import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Crown,
  Flame,
  Heart,
  Lightbulb,
  Loader2,
  Lock,
  MessageCircle,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { t } from '../i18n/translations';
import type {
  CharacterConfig,
  CompanionMood,
  HomeworkAssignment,
  Language,
  NodeProgress,
  PathNode,
  SubjectId,
} from '../types';
import { CharacterAvatar } from './CharacterAvatar';
import { DailyCuriosityCard } from './DailyCuriosityCard';
import { InteractiveMiniLabs } from './InteractiveMiniLabs';
import { LiveTopicGeneratorCard } from './LiveTopicGeneratorCard';

interface LearningPathViewProps {
  language: Language;
  selectedSubject: SubjectId;
  onSelectSubject: (subject: SubjectId) => void;
  allNodes: PathNode[];
  nodeProgress: Record<string, NodeProgress>;
  character: CharacterConfig;
  companionMood: CompanionMood;
  companionMoodReasonKey: string;
  studentName: string;
  xp: number;
  gems: number;
  streak: number;
  homework: HomeworkAssignment[];
  parentEncouragement: { message: string; bonusStars: number; from: string } | null;
  isOnline: boolean;
  lastSyncedAt: string;
  refreshingNodeId: string | null;
  mistakeCount: number;
  solvedCuriosityIds: string[];
  classTotalXp: number;
  classGoalTarget: number;
  onDismissEncouragement: () => void;
  onOpenNode: (node: PathNode, mode: 'lesson' | 'quiz') => void;
  onStartMistakeReview: () => void;
  onSolveCuriosity: (wonderId: string) => void;
  onAddLiveNode: (node: PathNode) => void;
  onRefreshNodeQuestions: (node: PathNode) => void;
  onSyncTimestamp: (iso: string) => void;
  onOpenGuide: () => void;
  onSummonPopup?: () => void;
}

export const LearningPathView: React.FC<LearningPathViewProps> = ({
  language,
  selectedSubject,
  onSelectSubject,
  allNodes,
  nodeProgress,
  character,
  companionMood,
  companionMoodReasonKey,
  studentName,
  xp,
  gems,
  streak,
  homework,
  parentEncouragement,
  isOnline,
  lastSyncedAt,
  refreshingNodeId,
  mistakeCount,
  solvedCuriosityIds,
  classTotalXp,
  classGoalTarget,
  onDismissEncouragement,
  onOpenNode,
  onStartMistakeReview,
  onSolveCuriosity,
  onAddLiveNode,
  onRefreshNodeQuestions,
  onSyncTimestamp,
  onOpenGuide,
  onSummonPopup,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [openCardsByNode, setOpenCardsByNode] = useState<Record<string, boolean>>({});
  const [openQuickReviewByNode, setOpenQuickReviewByNode] = useState<Record<string, boolean>>({});
  const [activeCardIdxByNode, setActiveCardIdxByNode] = useState<Record<string, number>>({});
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingCardId(null);
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [selectedSubject]);

  const stopCardSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingCardId(null);
  };

  const toggleNodeInfoCards = (nodeId: string) => {
    stopCardSpeech();
    setOpenCardsByNode((prev) => {
      const nextOpen = !prev[nodeId];
      if (nextOpen) {
        setOpenQuickReviewByNode((qr) => ({ ...qr, [nodeId]: false }));
      }
      return {
        ...prev,
        [nodeId]: nextOpen,
      };
    });
  };

  const toggleNodeQuickReview = (nodeId: string) => {
    stopCardSpeech();
    setOpenQuickReviewByNode((prev) => {
      const nextOpen = !prev[nodeId];
      if (nextOpen) {
        setOpenCardsByNode((ic) => ({ ...ic, [nodeId]: false }));
      }
      return {
        ...prev,
        [nodeId]: nextOpen,
      };
    });
  };

  const buildQuickReviewPoints = (node: PathNode): Array<{ label: string; text: string }> => {
    const points: Array<{ label: string; text: string }> = [];
    const cards = node.lessonCards;

    if (cards.length >= 2) {
      points.push({
        label: cards[0].title[language],
        text: cards[0].summary[language],
      });
      points.push({
        label: cards[1].title[language],
        text: cards[1].summary[language],
      });
      const tipText =
        cards[0].tip[language] !== cards[1].tip[language]
          ? `${cards[0].tip[language]} ${cards[1].tip[language]}`
          : cards[0].tip[language];
      points.push({
        label: t(language, 'quickReviewKeyRule'),
        text: tipText,
      });
      return points.slice(0, 3);
    }

    if (cards.length === 1) {
      const card = cards[0];
      points.push({
        label: card.title[language],
        text: card.summary[language],
      });
      points.push({
        label: t(language, 'quickReviewKeyRule'),
        text: card.tip[language],
      });
      const thirdText = card.example[language]?.trim()
        ? card.example[language]
        : node.questions[0]?.explanation[language] || node.subtitle[language];
      points.push({
        label: t(language, 'infoCardExampleBadge'),
        text: thirdText,
      });
      return points;
    }

    points.push({
      label: t(language, 'quickReviewTopicPoint'),
      text: node.subtitle[language],
    });
    for (const q of node.questions) {
      if (points.length >= 3) break;
      if (q.explanation[language]) {
        points.push({
          label: t(language, 'quickReviewKeyRule'),
          text: q.explanation[language],
        });
      }
    }
    return points.slice(0, 3);
  };

  const setNodeCardIndex = (nodeId: string, idx: number) => {
    stopCardSpeech();
    setActiveCardIdxByNode((prev) => ({
      ...prev,
      [nodeId]: idx,
    }));
  };

  const toggleSpeakCard = (cardId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingCardId === cardId) {
      window.speechSynthesis.cancel();
      setSpeakingCardId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'tr' ? 'tr-TR' : language === 'de' ? 'de-DE' : 'en-US';
    utter.rate = 0.96;
    utter.onend = () => setSpeakingCardId(null);
    utter.onerror = () => setSpeakingCardId(null);
    setSpeakingCardId(cardId);
    window.speechSynthesis.speak(utter);
  };

  const subjectNodes = allNodes
    .filter((n) => n.subjectId === selectedSubject)
    .sort((a, b) => a.unitNumber - b.unitNumber);
  const currentSubject = SUBJECTS.find((s) => s.id === selectedSubject) ?? SUBJECTS[0];

  const nextActiveNode =
    subjectNodes.find((n) => !nodeProgress[n.id]?.completed) ?? subjectNodes[0];

  const isNodeUnlocked = (index: number, node: PathNode) => {
    if (index === 0 || node.isLiveTopic) return true;
    if (nodeProgress[node.id]?.completed) return true;
    const prevNode = subjectNodes[index - 1];
    return Boolean(prevNode && nodeProgress[prevNode.id]?.completed);
  };

  const pendingHomework = homework.filter((h) => !h.completedByStudent);
  const classGoalPct = Math.min(100, Math.round((classTotalXp / classGoalTarget) * 100));

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Hero Section */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 md:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4 mb-4">
              <CharacterAvatar
                base={character.base}
                accessory={character.accessory}
                costume={character.costume}
                theme={character.theme}
                xp={xp}
                size="md"
                interactive
                mood={companionMood}
                onCheer={onOpenGuide}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                  <span>{studentName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t(language, 'gradeSubtitle')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                    {xp} {t(language, 'xpLabel')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-amber-700 font-semibold">
                    {streak} {t(language, 'daysUnit')}
                  </span>
                </div>
                <h1 className="mt-1 text-xl md:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  {t(language, 'welcomeTitle')}
                </h1>
              </div>
            </div>

            <p className="text-slate-600 text-[15px] leading-relaxed max-w-2xl">
              {t(language, 'welcomeDesc')}
            </p>

            <div
              className={`mt-3 rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-xs ${
                companionMood === 'happy'
                  ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                  : companionMood === 'thoughtful'
                    ? 'border-blue-200 bg-blue-50/60 text-blue-950'
                    : 'border-amber-200 bg-amber-50/65 text-amber-950'
              }`}
            >
              {companionMood === 'happy' ? (
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : companionMood === 'thoughtful' ? (
                <Lightbulb className="w-4 h-4 text-blue-600 shrink-0" />
              ) : (
                <Flame className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <p className="leading-snug">
                <span className="font-bold">
                  {character.nickname} ·{' '}
                  {t(
                    language,
                    companionMood === 'happy'
                      ? 'moodHappyLabel'
                      : companionMood === 'thoughtful'
                        ? 'moodThoughtfulLabel'
                        : 'moodMotivatingLabel'
                  )}
                  :
                </span>{' '}
                <span>{t(language, companionMoodReasonKey)}</span>
              </p>
            </div>

            {parentEncouragement && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Heart className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-amber-900">
                      {t(language, 'parentNoteTitle')} · {parentEncouragement.from}
                    </p>
                    <p className="mt-0.5 text-sm text-amber-950">{parentEncouragement.message}</p>
                    {parentEncouragement.bonusStars > 0 && (
                      <p className="mt-1 text-xs font-mono tabular-nums text-amber-800">
                        +{parentEncouragement.bonusStars} {t(language, 'gemsLabel')}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDismissEncouragement}
                  className="min-h-[44px] px-2 text-xs font-medium text-amber-800 hover:text-amber-950 underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t(language, 'close')}
                </button>
              </div>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              <span>{currentSubject.name[language]}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>
                {t(language, 'unitLabel')} {nextActiveNode.unitNumber}: {nextActiveNode.title[language]}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {onSummonPopup && (
                <button
                  type="button"
                  onClick={onSummonPopup}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 sm:px-4 min-h-[46px] text-xs sm:text-sm font-semibold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{t(language, 'summonPopupBtn')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenGuide}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 sm:px-4 min-h-[46px] text-xs sm:text-sm font-semibold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{t(language, 'talkToGuide')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenNode(nextActiveNode, 'lesson')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 min-h-[48px] text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{t(language, 'continuePath')}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden relative min-h-[220px]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_learning_adventure_1795554156682.jpg"
              alt={t(language, 'welcomeTitle')}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex flex-col items-center justify-center p-6 text-center">
              <BookOpen className="w-10 h-10 text-emerald-600 mb-2" />
              <p className="text-sm font-semibold text-slate-800">{t(language, 'brand')}</p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent p-5">
            <p className="text-xs font-medium text-emerald-200">
              {character.nickname} · {gems} {t(language, 'gemsLabel')}
            </p>
            <p className="text-sm font-semibold text-white mt-0.5">
              {currentSubject.description[language]}
            </p>
          </div>
        </div>
      </section>

      {/* Live Classroom Topic & Question Updater */}
      <LiveTopicGeneratorCard
        language={language}
        selectedSubject={selectedSubject}
        isOnline={isOnline}
        lastSyncedAt={lastSyncedAt}
        existingUnitCount={subjectNodes.length}
        onTopicGenerated={(node) => onAddLiveNode(node)}
        onSyncTimestamp={onSyncTimestamp}
      />

      {/* Main Workspace: Interactive Learning Path + Curiosity/Review/Homework Sidebar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{t(language, 'pathTitle')}</h2>
                <p className="text-sm text-slate-600 mt-0.5">{t(language, 'pathSubtitle')}</p>
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                {subjectNodes.filter((n) => nodeProgress[n.id]?.completed).length} /{' '}
                {subjectNodes.length} {t(language, 'completedLabel')}
              </div>
            </div>

            <div
              className="mt-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-xl"
              role="tablist"
              aria-label={t(language, 'subjectSelectLabel')}
            >
              {SUBJECTS.map((subj, idx) => {
                const isSelected = subj.id === selectedSubject;
                const subjCompleted = allNodes.filter(
                  (n) => n.subjectId === subj.id && nodeProgress[n.id]?.completed
                ).length;
                const subjTotal = allNodes.filter((n) => n.subjectId === subj.id).length;

                return (
                  <button
                    key={subj.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onSelectSubject(subj.id)}
                    className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 ${
                      idx === SUBJECTS.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: subj.accentHex }}
                    />
                    <span className="truncate">{subj.name[language]}</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400">
                      {subjCompleted}/{subjTotal}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Serpentine Duolingo-Style Learning Path */}
            <div className="mt-8 relative py-4">
              <div className="flex flex-col items-center space-y-6">
                {subjectNodes.map((node, idx) => {
                  const progress = nodeProgress[node.id];
                  const unlocked = isNodeUnlocked(idx, node);
                  const completed = Boolean(progress?.completed);
                  const isNext = unlocked && !completed;
                  const stars = progress?.stars ?? 0;
                  const isRefreshing = refreshingNodeId === node.id;

                  const offsetClasses = [
                    'md:-translate-x-14',
                    'md:translate-x-14',
                    'md:-translate-x-10',
                    'md:translate-x-0',
                  ];
                  const offsetClass = offsetClasses[idx % offsetClasses.length];

                  return (
                    <div key={node.id} className="w-full flex flex-col items-center">
                      {idx > 0 && (
                        <div
                          className={`h-8 w-0.5 mb-2 rounded-full ${
                            unlocked ? 'bg-emerald-300' : 'bg-slate-200'
                          }`}
                          aria-hidden="true"
                        />
                      )}

                      <div
                        className={`w-full max-w-lg transition-transform duration-200 ${offsetClass}`}
                      >
                        <div
                          className={`rounded-2xl border p-5 transition-colors ${
                            completed
                              ? 'border-emerald-200 bg-emerald-50/40'
                              : isNext
                                ? 'border-emerald-500 bg-white shadow-sm'
                                : 'border-slate-200 bg-slate-50/70 opacity-80'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-4">
                              <div
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 font-display font-bold text-base ${
                                  completed
                                    ? 'bg-emerald-600 text-white'
                                    : isNext
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-slate-200 text-slate-500'
                                }`}
                              >
                                {completed ? (
                                  node.type === 'boss' ? (
                                    <Crown className="w-6 h-6" />
                                  ) : (
                                    <CheckCircle2 className="w-6 h-6" />
                                  )
                                ) : unlocked ? (
                                  node.type === 'boss' ? (
                                    <Crown className="w-6 h-6" />
                                  ) : (
                                    <span>{node.unitNumber}</span>
                                  )
                                ) : (
                                  <Lock className="w-5 h-5" />
                                )}
                              </div>

                              <div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                  <span>
                                    {t(language, 'unitLabel')} {node.unitNumber}
                                  </span>
                                  {node.isLiveTopic && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-semibold text-blue-700">
                                        {t(language, 'liveTopicBadge')}
                                      </span>
                                    </>
                                  )}
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {node.questions.length} {t(language, 'questionCountLabel')}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums text-emerald-700 font-medium">
                                    +{node.xpReward} {t(language, 'xpLabel')}
                                  </span>
                                </div>
                                <h3 className="mt-1 text-base font-bold text-slate-900">
                                  {node.title[language]}
                                </h3>
                                <p className="text-xs text-slate-600 mt-0.5">
                                  {node.subtitle[language]}
                                </p>
                              </div>
                            </div>

                            <div
                              className="flex items-center gap-0.5 shrink-0 pt-1"
                              aria-label={`${stars}/3 ${t(language, 'starsLabel')}`}
                            >
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-4 h-4 ${
                                    s <= stars
                                      ? 'text-amber-500 fill-amber-400'
                                      : 'text-slate-200 fill-slate-100'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs text-slate-500 font-mono tabular-nums">
                              {progress?.bestScore !== undefined
                                ? `${t(language, 'bestScoreLabel')}: %${progress.bestScore}`
                                : `+${node.gemReward} ${t(language, 'gemsLabel')}`}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {completed && (
                                <button
                                  type="button"
                                  aria-expanded={Boolean(openQuickReviewByNode[node.id])}
                                  onClick={() => toggleNodeQuickReview(node.id)}
                                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 min-h-[44px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    openQuickReviewByNode[node.id]
                                      ? 'border-emerald-500 bg-emerald-100 text-emerald-950'
                                      : 'border-emerald-300 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100'
                                  }`}
                                >
                                  <Zap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>{t(language, 'quickReviewBtn')}</span>
                                  {openQuickReviewByNode[node.id] ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                  )}
                                </button>
                              )}

                              {node.lessonCards.length > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={Boolean(openCardsByNode[node.id])}
                                  onClick={() => toggleNodeInfoCards(node.id)}
                                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 min-h-[44px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    openCardsByNode[node.id]
                                      ? 'border-amber-400 bg-amber-50 text-amber-900'
                                      : 'border-amber-200 bg-amber-50/60 text-amber-900 hover:bg-amber-100/80'
                                  }`}
                                >
                                  <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>{t(language, 'infoCardsBtn')}</span>
                                  <span className="font-mono tabular-nums text-[11px] text-amber-700">
                                    ({node.lessonCards.length})
                                  </span>
                                  {openCardsByNode[node.id] ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                  )}
                                </button>
                              )}

                              {unlocked ? (
                                <>
                                  {isOnline && (
                                    <button
                                      type="button"
                                      disabled={isRefreshing}
                                      onClick={() => onRefreshNodeQuestions(node)}
                                      title={t(language, 'refreshQuestionsBtn')}
                                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 min-h-[44px] text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      {isRefreshing ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <RefreshCw className="w-3.5 h-3.5" />
                                      )}
                                      <span className="hidden sm:inline">
                                        {t(language, 'refreshQuestionsBtn')}
                                      </span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => onOpenNode(node, 'lesson')}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 min-h-[44px] text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <BookOpen className="w-3.5 h-3.5" />
                                    <span>{t(language, 'lessonReviewBtn')}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => onOpenNode(node, 'quiz')}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 min-h-[44px] text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <Play className="w-3.5 h-3.5 fill-current" />
                                    <span>{t(language, 'startQuizBtn')}</span>
                                  </button>
                                </>
                              ) : (
                                <span className="text-xs font-medium text-slate-400">
                                  {t(language, 'lockedBtn')}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Clickable Info Cards (Bilgi Kartları) Deck for this Node */}
                          {openCardsByNode[node.id] && node.lessonCards.length > 0 && (() => {
                            const cards = node.lessonCards;
                            const activeIdx = Math.min(
                              activeCardIdxByNode[node.id] ?? 0,
                              cards.length - 1
                            );
                            const activeCard = cards[activeIdx];
                            const cardSpeakId = `${node.id}-${activeCard.id}`;
                            const isCardSpeaking = speakingCardId === cardSpeakId;

                            return (
                              <div className="mt-4 rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50/75 via-white to-blue-50/40 p-4 space-y-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                                    <span className="text-xs font-bold text-amber-950">
                                      {t(language, 'infoCardsBtn')} · {activeIdx + 1}/{cards.length}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleSpeakCard(
                                          cardSpeakId,
                                          `${activeCard.title[language]}. ${activeCard.tip[language]}. ${activeCard.summary[language]}`
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 min-h-[34px] text-[11px] font-semibold text-amber-900 hover:bg-amber-50 cursor-pointer"
                                    >
                                      {isCardSpeaking ? (
                                        <VolumeX className="w-3.5 h-3.5" />
                                      ) : (
                                        <Volume2 className="w-3.5 h-3.5" />
                                      )}
                                      <span>
                                        {t(
                                          language,
                                          isCardSpeaking ? 'stopListeningBtn' : 'listenBtn'
                                        )}
                                      </span>
                                    </button>

                                    {cards.length > 1 && (
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          aria-label={t(language, 'prevCard')}
                                          disabled={activeIdx === 0}
                                          onClick={() =>
                                            setNodeCardIndex(node.id, Math.max(0, activeIdx - 1))
                                          }
                                          className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                        >
                                          <ChevronLeft className="w-4 h-4" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={t(language, 'nextCard')}
                                          disabled={activeIdx === cards.length - 1}
                                          onClick={() =>
                                            setNodeCardIndex(
                                              node.id,
                                              Math.min(cards.length - 1, activeIdx + 1)
                                            )
                                          }
                                          className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                        >
                                          <ChevronRight className="w-4 h-4" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Clickable Card Selector Chips */}
                                {cards.length > 1 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {cards.map((c, cIdx) => {
                                      const selected = cIdx === activeIdx;
                                      return (
                                        <button
                                          key={c.id}
                                          type="button"
                                          onClick={() => setNodeCardIndex(node.id, cIdx)}
                                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors text-left cursor-pointer ${
                                            selected
                                              ? 'border-amber-500 bg-amber-100 text-amber-950'
                                              : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-slate-900'
                                          }`}
                                        >
                                          {cIdx + 1}. {c.title[language]}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Active Card Content */}
                                <div className="rounded-xl border border-amber-200/80 bg-white p-3.5 space-y-2.5 shadow-2xs">
                                  <h4 className="text-sm font-bold text-slate-900">
                                    {activeCard.title[language]}
                                  </h4>

                                  <div className="rounded-lg border border-amber-200 bg-amber-50/75 p-2.5 flex items-start gap-2">
                                    <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div className="text-xs">
                                      <span className="font-bold text-amber-900">
                                        {t(language, 'infoCardTipBadge')}:{' '}
                                      </span>
                                      <span className="text-amber-950 font-medium leading-relaxed">
                                        {activeCard.tip[language]}
                                      </span>
                                    </div>
                                  </div>

                                  <p className="text-xs text-slate-700 leading-relaxed">
                                    {activeCard.summary[language]}
                                  </p>

                                  <div className="rounded-lg border border-blue-200/80 bg-blue-50/50 px-3 py-2 text-xs text-blue-950">
                                    <span className="font-bold text-blue-900">
                                      {t(language, 'infoCardExampleBadge')}:{' '}
                                    </span>
                                    <span>{activeCard.example[language]}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })()}

                          {/* Quick Review Card (Hızlı Tekrar Kartı) for Completed Nodes */}
                          {completed && openQuickReviewByNode[node.id] && (() => {
                            const reviewPoints = buildQuickReviewPoints(node);
                            const quickSpeakId = `quick-review-${node.id}`;
                            const isQuickSpeaking = speakingCardId === quickSpeakId;
                            const speechText = `${node.title[language]}. ${reviewPoints
                              .map((pt, i) => `${i + 1}. ${pt.label}: ${pt.text}`)
                              .join(' ')}`;

                            return (
                              <div className="mt-4 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/50 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span className="text-xs font-bold text-emerald-950">
                                      {t(language, 'quickReviewTitle')}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => toggleSpeakCard(quickSpeakId, speechText)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 min-h-[34px] text-[11px] font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                                  >
                                    {isQuickSpeaking ? (
                                      <VolumeX className="w-3.5 h-3.5" />
                                    ) : (
                                      <Volume2 className="w-3.5 h-3.5" />
                                    )}
                                    <span>
                                      {t(
                                        language,
                                        isQuickSpeaking ? 'stopListeningBtn' : 'listenBtn'
                                      )}
                                    </span>
                                  </button>
                                </div>

                                <ol className="space-y-2.5">
                                  {reviewPoints.map((point, pIdx) => (
                                    <li
                                      key={`${node.id}-qr-${pIdx}`}
                                      className="rounded-xl border border-emerald-200/80 bg-white p-3 flex items-start gap-3 shadow-2xs"
                                    >
                                      <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-mono tabular-nums text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                        {pIdx + 1}
                                      </span>
                                      <div className="min-w-0 text-xs leading-relaxed">
                                        <p className="font-bold text-slate-900">{point.label}</p>
                                        <p className="mt-0.5 text-slate-700">{point.text}</p>
                                      </div>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Touch Discovery Mini Labs */}
          <InteractiveMiniLabs language={language} />
        </div>

        {/* Right Sidebar: Smart Mistake Box, Daily Curiosity Card, Class Goal, Homework */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Smart Mistake Review Box */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {t(language, 'mistakeBoxTitle')}
                </h2>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-amber-700">
                {mistakeCount}
              </span>
            </div>

            {mistakeCount === 0 ? (
              <p className="text-xs text-emerald-700 font-medium">
                {t(language, 'mistakeBoxEmpty')}
              </p>
            ) : (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t(language, 'mistakeBoxDesc')}
                </p>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-600">
                    {mistakeCount} {t(language, 'questionsWaiting')}
                  </span>
                  <button
                    type="button"
                    onClick={onStartMistakeReview}
                    className="rounded-xl bg-amber-600 px-4 min-h-[44px] text-xs font-semibold text-white hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t(language, 'startMistakeReview')}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Daily "Why?" Curiosity Card */}
          <DailyCuriosityCard
            language={language}
            solvedIds={solvedCuriosityIds}
            onSolveWonder={onSolveCuriosity}
          />

          {/* Class 4-A Shared Collaborative Goal */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {t(language, 'classGoalTitle')}
                </h2>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-emerald-700">
                %{classGoalPct}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {classGoalPct >= 100
                ? t(language, 'classGoalReached')
                : t(language, 'classGoalDesc')}
            </p>
            <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${classGoalPct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500">
              <span>{classTotalXp} XP</span>
              <span>{classGoalTarget} XP</span>
            </div>
          </div>

          {/* Teacher Homework Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {t(language, 'pendingHomework')}
                </h2>
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold text-blue-700">
                {pendingHomework.length}
              </span>
            </div>

            {homework.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">{t(language, 'noPendingHomework')}</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {homework.map((hw) => {
                  const subj = SUBJECTS.find((s) => s.id === hw.subjectId);
                  const hwNode = allNodes.find((n) => n.id === hw.nodeId);
                  return (
                    <div key={hw.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>{subj?.name[language]}</span>
                        <span className="font-mono tabular-nums">
                          {hw.completedByStudent
                            ? `${t(language, 'completedLabel')} · %${hw.studentScore ?? hw.minScore}`
                            : `${t(language, 'dueLabel')}: ${hw.dueDate}`}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{hw.title}</p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500 font-mono tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {t(language, 'minScoreLabel')}: %{hw.minScore}
                        </span>
                        {hw.completedByStudent ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            {t(language, 'completedLabel')}
                          </span>
                        ) : (
                          hwNode && (
                            <button
                              type="button"
                              onClick={() => onOpenNode(hwNode, 'quiz')}
                              className="rounded-xl bg-blue-600 px-4 min-h-[44px] text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {t(language, 'startHomework')}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
};
