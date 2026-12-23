import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Award, CheckCircle2, Crown, Flame, Medal, Sparkles, Trophy } from 'lucide-react';
import { t } from '../i18n/translations';
import type { ClassStudent, Language } from '../types';

interface ClassLeaderboardProps {
  language: Language;
  classRoster: ClassStudent[];
  studentName: string;
  xp: number;
  streak: number;
  totalWeeklyXp: number;
  weeklyXpGoal: number;
  weeklyGoalReachedAt?: string | null;
}

interface EnrichedStudent extends ClassStudent {
  isMe: boolean;
  effectiveWeeklyXp: number;
  reachedGoal: boolean;
  reachedAtMs: number;
}

export const ClassLeaderboard: React.FC<ClassLeaderboardProps> = ({
  language,
  classRoster,
  studentName,
  xp,
  streak,
  totalWeeklyXp,
  weeklyXpGoal,
  weeklyGoalReachedAt,
}) => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const safeGoal = Math.max(100, weeklyXpGoal || 600);

  const enriched: EnrichedStudent[] = classRoster.map((stu) => {
    const isMe = stu.name === studentName;
    const effectiveXp = isMe ? xp : stu.xp;
    const effectiveStreak = isMe ? streak : stu.streak;
    const effectiveWeeklyXp = isMe ? totalWeeklyXp : (stu.weeklyXp ?? stu.xp);
    const reachedGoal = effectiveWeeklyXp >= safeGoal;
    const rawTime = isMe
      ? (weeklyGoalReachedAt ?? stu.weeklyGoalReachedAt)
      : stu.weeklyGoalReachedAt;
    const parsedTime = rawTime ? new Date(rawTime).getTime() : Number.NaN;

    return {
      ...stu,
      xp: effectiveXp,
      streak: effectiveStreak,
      isMe,
      effectiveWeeklyXp,
      reachedGoal,
      reachedAtMs: Number.isFinite(parsedTime) ? parsedTime : Number.MAX_SAFE_INTEGER,
    };
  });

  const sortedByTotalXp = [...enriched].sort((a, b) => b.xp - a.xp);
  const topTotalXp = Math.max(1, sortedByTotalXp[0]?.xp ?? 1);

  const weeklyFinishers = enriched
    .filter((s) => s.reachedGoal)
    .sort((a, b) => {
      if (a.reachedAtMs !== b.reachedAtMs) return a.reachedAtMs - b.reachedAtMs;
      return b.effectiveWeeklyXp - a.effectiveWeeklyXp;
    });

  const finisherRankMap = new Map<string, number>();
  weeklyFinishers.forEach((fin, idx) => {
    finisherRankMap.set(fin.id, idx + 1);
  });

  const iReachedGoal = weeklyFinishers.some((s) => s.isMe);

  return (
    <section
      aria-label={t(language, 'classLeaderboardTitle')}
      className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 md:p-7 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl border border-amber-200 bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {t(language, 'classLeaderboardTitle')}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {t(language, 'classLeaderboardSubtitle')}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-700 self-start sm:self-auto shrink-0">
          <Award className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {t(language, 'weeklyGoalSelectLabel')}: <strong>{safeGoal} XP</strong>
          </span>
        </div>
      </div>

      {/* First-to-Reach Weekly Goal Celebration Banner */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
          weeklyFinishers.length > 0
            ? 'border-amber-200 bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/70'
            : 'border-blue-200 bg-blue-50/60'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <motion.div
              animate={
                shouldReduceMotion || weeklyFinishers.length === 0
                  ? undefined
                  : { rotate: [0, -8, 8, -4, 0], scale: [1, 1.08, 1] }
              }
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.5 }}
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                weeklyFinishers.length > 0
                  ? 'border-amber-300 bg-amber-100 text-amber-700'
                  : 'border-blue-200 bg-white text-blue-600'
              }`}
            >
              {weeklyFinishers.length > 0 ? (
                <Crown className="w-5 h-5" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </motion.div>

            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t(language, 'classLeaderboardFirstWinners')}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {weeklyFinishers.length > 0
                  ? iReachedGoal
                    ? t(language, 'classLeaderboardYouReached')
                    : t(language, 'classLeaderboardCelebrateDesc')
                  : t(language, 'classLeaderboardNoWinnerYet')}
              </p>
            </div>
          </div>
        </div>

        {weeklyFinishers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {weeklyFinishers.map((winner, idx) => (
              <div
                key={winner.id}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2.5 bg-white shadow-2xs ${
                  idx === 0
                    ? 'border-amber-300'
                    : winner.isMe
                      ? 'border-emerald-300'
                      : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono tabular-nums text-xs font-bold shrink-0 ${
                      idx === 0
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : idx === 1
                          ? 'bg-slate-100 text-slate-700 border border-slate-300'
                          : 'bg-orange-50 text-orange-800 border border-orange-200'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                      <span className="truncate">{winner.name}</span>
                      {winner.isMe && (
                        <span className="text-[10px] font-semibold text-emerald-700 shrink-0">
                          ({t(language, 'classLeaderboardYou')})
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-emerald-700 font-semibold">
                      {winner.effectiveWeeklyXp} / {safeGoal} XP
                    </p>
                  </div>
                </div>
                <Sparkles
                  className={`w-4 h-4 shrink-0 ${
                    idx === 0 ? 'text-amber-500' : 'text-emerald-500'
                  }`}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Classmates Total XP Rankings */}
      <div className="divide-y divide-slate-100">
        {sortedByTotalXp.map((stu, idx) => {
          const rank = idx + 1;
          const totalBarPct = Math.max(8, Math.round((stu.xp / topTotalXp) * 100));
          const finisherRank = finisherRankMap.get(stu.id);

          return (
            <div
              key={stu.id}
              className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                stu.isMe ? 'bg-emerald-50/55 -mx-3 sm:-mx-4 px-3 sm:px-4 rounded-xl' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center font-mono tabular-nums text-xs font-bold shrink-0 ${
                    rank === 1
                      ? 'border-amber-300 bg-amber-50 text-amber-700'
                      : rank === 2
                        ? 'border-slate-300 bg-slate-100 text-slate-700'
                        : rank === 3
                          ? 'border-orange-200 bg-orange-50 text-orange-700'
                          : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  {rank <= 3 ? <Medal className="w-4 h-4" /> : rank}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {stu.name}
                    </span>
                    {stu.isMe && (
                      <span className="rounded-md bg-emerald-100 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        {t(language, 'classLeaderboardYou')}
                      </span>
                    )}
                    {finisherRank !== undefined && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>
                          {t(language, 'classLeaderboardFinisherRank')} #{finisherRank}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Relative Total XP Bar */}
                  <div className="flex items-center gap-2.5">
                    <div className="h-2 flex-1 max-w-xs rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          stu.isMe
                            ? 'bg-emerald-600'
                            : rank === 1
                              ? 'bg-amber-500'
                              : 'bg-blue-500'
                        }`}
                        style={{ width: `${totalBarPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 inline-flex items-center gap-1 shrink-0">
                      <Flame className="w-3 h-3 text-amber-500" />
                      {stu.streak} {t(language, 'daysUnit')} · %{stu.avgAccuracy}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 sm:gap-0.5 pl-11 sm:pl-0 shrink-0">
                <span className="font-mono tabular-nums text-sm font-bold text-emerald-700">
                  {stu.xp} {t(language, 'xpLabel')}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {t(language, 'classLeaderboardWeeklyProgress')}: {stu.effectiveWeeklyXp}/{safeGoal}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
