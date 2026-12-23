import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  Lock,
  Shield,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { BADGES, SUBJECTS } from '../data/curriculum';
import { t } from '../i18n/translations';
import type {
  BadgeDef,
  ClassStudent,
  Language,
  NodeProgress,
  PathNode,
  WeeklyDayStat,
} from '../types';
import { ClassLeaderboard } from './ClassLeaderboard';

interface ProgressAndBadgesViewProps {
  language: Language;
  xp: number;
  streak: number;
  allNodes: PathNode[];
  nodeProgress: Record<string, NodeProgress>;
  unlockedBadges: string[];
  weeklyStats: WeeklyDayStat[];
  weeklyXpGoal: number;
  weeklyGoalReachedAt?: string | null;
  onChangeWeeklyGoal: (goal: number) => void;
  classRoster: ClassStudent[];
  studentName: string;
}

const DAY_KEY_TO_T: Record<WeeklyDayStat['dayKey'], string> = {
  mon: 'dayMon',
  tue: 'dayTue',
  wed: 'dayWed',
  thu: 'dayThu',
  fri: 'dayFri',
  sat: 'daySat',
  sun: 'daySun',
};

function renderBadgeIcon(name: BadgeDef['iconName'], unlocked: boolean) {
  const cls = `w-6 h-6 ${unlocked ? 'text-amber-600' : 'text-slate-400'}`;
  switch (name) {
    case 'trophy':
      return <Trophy className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'star':
      return <Star className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'award':
      return <Award className={cls} />;
  }
}

export const ProgressAndBadgesView: React.FC<ProgressAndBadgesViewProps> = ({
  language,
  xp,
  streak,
  allNodes,
  nodeProgress,
  unlockedBadges,
  weeklyStats,
  weeklyXpGoal,
  weeklyGoalReachedAt,
  onChangeWeeklyGoal,
  classRoster,
  studentName,
}) => {
  const [medallionFailed, setMedallionFailed] = useState(false);

  const maxDailyXp = Math.max(100, ...weeklyStats.map((d) => d.xp));

  const totalWeeklyXp = weeklyStats.reduce((sum, d) => sum + d.xp, 0);
  const safeGoal = Math.max(100, weeklyXpGoal || 600);
  const weeklyGoalPct = Math.min(100, Math.round((totalWeeklyXp / safeGoal) * 100));
  const remainingWeeklyXp = Math.max(0, safeGoal - totalWeeklyXp);
  const goalReached = totalWeeklyXp >= safeGoal;

  const totalWeeklyMinutes = weeklyStats.reduce((sum, d) => sum + d.minutes, 0);
  const avgWeeklyAccuracy = Math.round(
    weeklyStats.reduce((sum, d) => sum + d.accuracy, 0) / weeklyStats.length
  );

  const goalPresets = [400, 600, 800, 1000];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Weekly XP Goal Visual Progress Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 md:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                goalReached
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                  : 'border-blue-200 bg-blue-50 text-blue-600'
              }`}
            >
              {goalReached ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Target className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {t(language, 'weeklyGoalTitle')}
              </h2>
              <p
                className={`text-xs font-medium mt-0.5 ${
                  goalReached ? 'text-emerald-700 font-semibold' : 'text-slate-600'
                }`}
              >
                {goalReached
                  ? t(language, 'weeklyGoalReached')
                  : `${t(language, 'weeklyGoalRemaining')}: ${remainingWeeklyXp} XP`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200"
              role="group"
              aria-label={t(language, 'weeklyGoalSelectLabel')}
            >
              {goalPresets.map((preset) => {
                const active = safeGoal === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeWeeklyGoal(preset)}
                    className={`min-h-[34px] px-2.5 rounded-lg font-mono tabular-nums text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <span
              className={`font-mono tabular-nums text-sm font-bold px-3 py-1.5 rounded-xl border ${
                goalReached
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-blue-200 bg-blue-50 text-blue-700'
              }`}
            >
              %{weeklyGoalPct}
            </span>
          </div>
        </div>

        {/* Progress Bar with Milestone Ticks */}
        <div className="space-y-2">
          <div
            className="relative h-4 w-full rounded-full bg-slate-100 border border-slate-200/80 overflow-hidden"
            role="progressbar"
            aria-valuenow={totalWeeklyXp}
            aria-valuemin={0}
            aria-valuemax={safeGoal}
            aria-label={t(language, 'weeklyGoalTitle')}
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                goalReached
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                  : 'bg-gradient-to-r from-blue-600 via-emerald-500 to-emerald-600'
              }`}
              style={{ width: `${weeklyGoalPct}%` }}
            />
            {[25, 50, 75].map((mark) => (
              <span
                key={mark}
                aria-hidden="true"
                className="absolute top-0 bottom-0 w-px bg-white/70"
                style={{ left: `${mark}%` }}
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
            <span className="font-semibold text-slate-800">
              {totalWeeklyXp} / {safeGoal} XP
            </span>
            <div className="flex items-center gap-4 text-[11px] text-slate-400">
              <span>%25</span>
              <span>%50</span>
              <span>%75</span>
              <span className="text-emerald-700 font-semibold">%100</span>
            </div>
          </div>
        </div>
      </section>

      {/* Class Leaderboard & First-to-Goal Celebration */}
      <ClassLeaderboard
        language={language}
        classRoster={classRoster}
        studentName={studentName}
        xp={xp}
        streak={streak}
        totalWeeklyXp={totalWeeklyXp}
        weeklyXpGoal={safeGoal}
        weeklyGoalReachedAt={weeklyGoalReachedAt}
      />

      {/* Top Analytics Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Weekly XP & Minutes Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {t(language, 'analyticsTitle')}
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {t(language, 'weeklyXpChart')}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums">
              <span>{totalWeeklyMinutes} {t(language, 'minutesShort')}</span>
              <span aria-hidden="true">·</span>
              <span>%{avgWeeklyAccuracy} {t(language, 'accuracyLabel')}</span>
            </div>
          </div>

          <div className="mt-6">
            <div className="grid grid-cols-7 gap-1.5 sm:gap-3 items-end h-48 sm:h-52 pt-4">
              {weeklyStats.map((stat) => {
                const heightPct = Math.max(10, Math.round((stat.xp / maxDailyXp) * 100));
                return (
                  <div
                    key={stat.dayKey}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-[11px] font-mono tabular-nums text-slate-600 font-semibold">
                      {stat.xp}
                    </span>
                    <div className="w-full max-w-[42px] flex-1 flex items-end bg-slate-100 rounded-xl overflow-hidden">
                      <div
                        className="w-full bg-emerald-600 rounded-t-xl transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                        title={`${stat.xp} XP · ${stat.minutes} ${t(language, 'minutesShort')}`}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-semibold text-slate-700">
                        {t(language, DAY_KEY_TO_T[stat.dayKey])}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-slate-400">
                        {stat.minutes}{t(language, 'minutesShort')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Subject Mastery Breakdown */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 md:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t(language, 'subjectMastery')}
            </h2>
            <div className="mt-5 space-y-4">
              {SUBJECTS.map((subj) => {
                const subjNodes = allNodes.filter((n) => n.subjectId === subj.id);
                const doneCount = subjNodes.filter((n) => nodeProgress[n.id]?.completed).length;
                const pct = subjNodes.length > 0 ? Math.round((doneCount / subjNodes.length) * 100) : 0;
                return (
                  <div key={subj.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">{subj.name[language]}</span>
                      <span className="font-mono tabular-nums text-xs text-slate-500">
                        {doneCount}/{subjNodes.length} · %{pct}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: subj.accentHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{t(language, 'streakLabel')}</span>
            <span className="font-mono tabular-nums font-semibold text-amber-700">
              {streak} {t(language, 'daysUnit')}
            </span>
          </div>
        </div>
      </section>

      {/* Badges Collection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl border border-amber-200 bg-amber-50 overflow-hidden shrink-0 flex items-center justify-center">
              {!medallionFailed ? (
                <img
                  src="/src/assets/images/badge_explorer_compass_1795554156731.jpg"
                  alt={t(language, 'badgesTitle')}
                  referrerPolicy="no-referrer"
                  onError={() => setMedallionFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Award className="w-7 h-7 text-amber-600" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {t(language, 'badgesTitle')}
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {unlockedBadges.length} / {BADGES.length} {t(language, 'unlockedCount')}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGES.map((badge) => {
            const isUnlocked = unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 flex items-start gap-4 ${
                  isUnlocked
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-slate-200 bg-slate-50/60 opacity-75'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                    isUnlocked
                      ? 'bg-white border-amber-200'
                      : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  {isUnlocked ? (
                    renderBadgeIcon(badge.iconName, true)
                  ) : (
                    <Lock className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className={isUnlocked ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                      {isUnlocked ? t(language, 'unlockedState') : t(language, 'lockedState')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">+{badge.xpBonus} XP</span>
                  </div>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-900">
                    {badge.title[language]}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {badge.description[language]}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                    {badge.criteria[language]}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
