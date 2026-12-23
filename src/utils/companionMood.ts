import type { CompanionMood, QuizAttemptLog, WeeklyDayStat } from '../types';

export interface CompanionMoodAnalysis {
  mood: CompanionMood;
  reasonKey: string;
}

export function deriveCompanionMood(params: {
  attemptLogs: QuizAttemptLog[];
  weeklyStats: WeeklyDayStat[];
  mistakeCount: number;
  streak: number;
  weeklyXpGoal: number;
}): CompanionMoodAnalysis {
  const { attemptLogs, weeklyStats, mistakeCount, streak, weeklyXpGoal } = params;

  const sortedLogs = [...attemptLogs].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
  const latest = sortedLogs[0];

  const weeklyTotalXp = weeklyStats.reduce((sum, d) => sum + d.xp, 0);
  const avgWeeklyAccuracy =
    weeklyStats.length > 0
      ? Math.round(weeklyStats.reduce((sum, d) => sum + d.accuracy, 0) / weeklyStats.length)
      : 0;
  const pacePct = weeklyXpGoal > 0 ? (weeklyTotalXp / weeklyXpGoal) * 100 : 0;

  if (latest) {
    if (latest.score < 65) {
      return { mood: 'motivating', reasonKey: 'moodReasonMotivatingScore' };
    }
    if (latest.score >= 85 || (latest.score >= 78 && latest.durationSeconds <= 200)) {
      return { mood: 'happy', reasonKey: 'moodReasonHappyPerformance' };
    }
  }

  if (mistakeCount >= 4 || streak === 0 || (pacePct < 45 && avgWeeklyAccuracy < 75)) {
    return { mood: 'motivating', reasonKey: 'moodReasonMotivatingPace' };
  }

  if (pacePct >= 85 && avgWeeklyAccuracy >= 85 && mistakeCount <= 1) {
    return { mood: 'happy', reasonKey: 'moodReasonHappyPace' };
  }

  return { mood: 'thoughtful', reasonKey: 'moodReasonThoughtfulFocus' };
}
