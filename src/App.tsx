import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Compass,
  GraduationCap,
  LogOut,
  MailCheck,
  MessageCircle,
  Play,
  ShieldCheck,
  Smile,
  Timer,
  User as UserIcon,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthScreen } from './components/AuthScreen';
import { CharacterStudioView } from './components/CharacterStudioView';
import { CompanionGuideDrawer } from './components/CompanionGuideDrawer';
import { CuriosityPopupModal } from './components/CuriosityPopupModal';
import { LearningPathView } from './components/LearningPathView';
import { LessonAndQuizModal } from './components/LessonAndQuizModal';
import { OfflineManagerModal } from './components/OfflineManagerModal';
import { ParentPanelView } from './components/ParentPanelView';
import { ProfileModal } from './components/ProfileModal';
import { ProgressAndBadgesView } from './components/ProgressAndBadgesView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TeacherPanelView } from './components/TeacherPanelView';
import { TimerBreakModal } from './components/TimerBreakModal';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { useAuth } from './contexts/AuthContext';
import { BADGES, PATH_NODES } from './data/curriculum';
import { CURIOSITY_POPUPS, type CuriosityPopupQuestion } from './data/curiosityPopups';
import { INITIAL_STATE } from './data/initialState';
import { db } from './firebase';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { t } from './i18n/translations';
import { parseGradeFromClassName } from './utils/schoolDirectory';
import type {
  AccessoryId,
  AppState,
  CompanionBase,
  CostumeId,
  HomeworkAssignment,
  Language,
  NavTab,
  ParentNotification,
  ParentSettings,
  PathNode,
  ShopItem,
  SubjectId,
  ThemeColorId,
  TimerSettings,
} from './types';
import { getCharacterSprite, normalizeCompanionBase } from './utils/characterAssets';
import { deriveCompanionMood } from './utils/companionMood';
import { getTeacherSprite, ROLE_BADGE_STYLES } from './utils/roleDefaults';
import { playBreakBell } from './utils/soundEffects';

const STORAGE_KEY = 'bilgekasif_grade4_v1';

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const safeBase: CompanionBase = normalizeCompanionBase(parsed.character?.base);
    const unlockedIds = Array.from(
      new Set([
        ...(parsed.character?.unlockedIds ?? INITIAL_STATE.character.unlockedIds),
        'base-cat',
        'costume-none',
      ])
    );

    return {
      ...INITIAL_STATE,
      ...parsed,
      character: {
        ...INITIAL_STATE.character,
        ...(parsed.character ?? {}),
        base: safeBase,
        costume: parsed.character?.costume ?? 'none',
        unlockedIds,
      },
      customNodes: Array.isArray(parsed.customNodes) ? parsed.customNodes : [],
      lastCurriculumSyncAt:
        typeof parsed.lastCurriculumSyncAt === 'string'
          ? parsed.lastCurriculumSyncAt
          : INITIAL_STATE.lastCurriculumSyncAt,
      mistakeQuestionIds: Array.isArray(parsed.mistakeQuestionIds)
        ? parsed.mistakeQuestionIds
        : INITIAL_STATE.mistakeQuestionIds,
      solvedCuriosityIds: Array.isArray(parsed.solvedCuriosityIds)
        ? parsed.solvedCuriosityIds
        : [],
      answeredPopupIds: Array.isArray(parsed.answeredPopupIds)
        ? parsed.answeredPopupIds
        : [],
      classGoalTarget:
        typeof parsed.classGoalTarget === 'number'
          ? parsed.classGoalTarget
          : INITIAL_STATE.classGoalTarget,
      weeklyXpGoal:
        typeof parsed.weeklyXpGoal === 'number' && parsed.weeklyXpGoal >= 100
          ? parsed.weeklyXpGoal
          : INITIAL_STATE.weeklyXpGoal,
    };
  } catch {
    return INITIAL_STATE;
  }
}

export default function App() {
  const {
    user,
    profile,
    currentRoleDef,
    isAdmin,
    authReady,
    profileLoading,
    needsOnboarding,
    resendVerification,
    refreshProfile,
    updateOwnCharacter,
    logOut,
  } = useAuth();
  const [state, setState] = useState<AppState>(loadInitialState);
  const [verificationSent, setVerificationSent] = useState(false);
  const isOnline = useOnlineStatus();

  const [activeNodeModal, setActiveNodeModal] = useState<{
    node: PathNode;
    mode: 'lesson' | 'quiz';
  } | null>(null);

  const [refreshingNodeId, setRefreshingNodeId] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Timer, Break, Companion Guide & Periodic 3D Pop-Up state
  const [timerModalOpen, setTimerModalOpen] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [guideDrawerOpen, setGuideDrawerOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [activePopupQuestion, setActivePopupQuestion] = useState<CuriosityPopupQuestion | null>(
    null
  );
  const [hasShownInitialPopup, setHasShownInitialPopup] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [isBreakActive, setIsBreakActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(state.timerSettings.studyMinutes * 60);

  const effectiveOffline = !isOnline || state.offlineSimulated;
  const effectiveOnline = !effectiveOffline;

  const isStudentAccount = !isAdmin && profile?.role === 'student';
  const curiosityPopupsEnabled = Boolean(state.curiosityPopupsEnabled ?? true);
  const canShowCuriosityPopups = isStudentAccount && curiosityPopupsEnabled;

  const [libraryNodes, setLibraryNodes] = useState<PathNode[]>([]);

  useEffect(() => {
    if (!authReady || !user || !effectiveOnline) return;
    let active = true;
    async function loadPublishedLibrary() {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'libraryTopics'),
            where('status', '==', 'published'),
            limit(100)
          )
        );
        if (!active) return;
        const userGrade = profile?.role === 'student' ? parseGradeFromClassName(profile.className) : null;
        const list: PathNode[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          const g = Number(d.gradeLevel ?? 4);
          if (userGrade !== null && g !== userGrade) return;
          list.push({
            id: String(d.id ?? docSnap.id),
            subjectId: (d.subjectId as PathNode['subjectId']) ?? 'math',
            gradeLevel: (g === 1 || g === 2 || g === 3 || g === 4 ? g : 4) as PathNode['gradeLevel'],
            unitNumber: Number(d.unitNumber ?? 1),
            type:
              d.type === 'practice' || d.type === 'review' || d.type === 'boss'
                ? d.type
                : 'lesson',
            isLiveTopic: Boolean(d.isLiveTopic),
            title: d.title as PathNode['title'],
            subtitle: d.subtitle as PathNode['subtitle'],
            xpReward: Number(d.xpReward ?? 50),
            gemReward: Number(d.gemReward ?? 10),
            estimatedMinutes: Number(d.estimatedMinutes ?? 5),
            lessonCards: Array.isArray(d.lessonCards) ? (d.lessonCards as PathNode['lessonCards']) : [],
            questions: Array.isArray(d.questions) ? (d.questions as PathNode['questions']) : [],
          });
        });
        setLibraryNodes(list);
      } catch (err) {
        console.warn('Could not load published library topics:', err);
      }
    }
    void loadPublishedLibrary();
    return () => {
      active = false;
    };
  }, [authReady, user, effectiveOnline, profile?.role, profile?.className]);

  // Combine static curriculum nodes with published Admin Library & custom classroom nodes
  const allNodes = useMemo(() => {
    const customMap = new Map<string, PathNode>();
    const newNodes: PathNode[] = [];
    const seenIds = new Set<string>(PATH_NODES.map((n) => n.id));
    for (const ln of libraryNodes) {
      if (seenIds.has(ln.id)) {
        customMap.set(ln.id, ln);
      } else {
        seenIds.add(ln.id);
        newNodes.push(ln);
      }
    }
    for (const cn of state.customNodes) {
      if (PATH_NODES.some((base) => base.id === cn.id)) {
        customMap.set(cn.id, cn);
      } else if (!seenIds.has(cn.id)) {
        seenIds.add(cn.id);
        newNodes.push(cn);
      }
    }
    const mergedBase = PATH_NODES.map((base) => customMap.get(base.id) ?? base);
    return [...mergedBase, ...newNodes];
  }, [state.customNodes, libraryNodes]);

  // Persist to localStorage (offline cache)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Sync authenticated profile identity & chosen student character into workspace state
  useEffect(() => {
    if (!profile) return;
    setState((prev) => {
      const nextName = profile.displayName || prev.studentName;
      const nextClass = profile.className || prev.className;
      const nextBase =
        profile.role === 'student'
          ? normalizeCompanionBase(profile.studentCharacter)
          : prev.character.base;
      const nextUnlocked =
        profile.role === 'student' && !prev.character.unlockedIds.includes(`base-${nextBase}`)
          ? [...prev.character.unlockedIds, `base-${nextBase}`]
          : prev.character.unlockedIds;

      if (
        prev.studentName === nextName &&
        prev.className === nextClass &&
        prev.character.base === nextBase &&
        prev.character.unlockedIds === nextUnlocked
      ) {
        return prev;
      }
      return {
        ...prev,
        studentName: nextName,
        className: nextClass,
        character: {
          ...prev.character,
          base: nextBase,
          unlockedIds: nextUnlocked,
        },
      };
    });
  }, [profile]);

  // Auto-sync queued offline logs when connection returns
  useEffect(() => {
    if (!effectiveOnline) return;
    const hasUnsynced = state.attemptLogs.some((l) => !l.synced);
    if (hasUnsynced) {
      setState((prev) => ({
        ...prev,
        attemptLogs: prev.attemptLogs.map((l) => ({ ...l, synced: true })),
      }));
    }
  }, [effectiveOnline, state.attemptLogs]);

  // Focus / Break Countdown Interval
  useEffect(() => {
    if (!timerRunning && !isBreakActive) return;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (!isBreakActive) {
          playBreakBell(state.timerSettings.notificationMode);
          if (
            state.timerSettings.notificationMode === 'browser_push' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification(t(state.language, 'breakTimeTitle'), {
              body: t(state.language, 'breakTimeDesc'),
            });
          }
          setTimerRunning(false);
          setIsBreakActive(true);

          if (state.parentSettings.breakReminders) {
            const breakNotif: ParentNotification = {
              id: `pn-${Date.now()}`,
              type: 'break_taken',
              title: {
                tr: 'Odak Süresi Tamamlandı · Mola Başladı',
                en: 'Focus Session Finished · Break Started',
                de: 'Lernphase beendet · Pause gestartet',
              },
              message: {
                tr: `${state.studentName} ${state.timerSettings.studyMinutes} dakikalık çalışmanın ardından dinlenme molasına geçti.`,
                en: `${state.studentName} started a ${state.timerSettings.breakMinutes}-minute rest break.`,
                de: `${state.studentName} hat eine ${state.timerSettings.breakMinutes}-minütige Pause begonnen.`,
              },
              timestamp: new Date().toISOString(),
              read: false,
            };
            setState((s) => ({
              ...s,
              parentNotifications: [breakNotif, ...s.parentNotifications],
            }));
          }

          return state.timerSettings.breakMinutes * 60;
        } else {
          playBreakBell(state.timerSettings.notificationMode);
          setIsBreakActive(false);
          return state.timerSettings.studyMinutes * 60;
        }
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [
    timerRunning,
    isBreakActive,
    state.timerSettings,
    state.language,
    state.parentSettings.breakReminders,
    state.studentName,
  ]);

  const pickNextPopupQuestion = (excludeId?: string): CuriosityPopupQuestion => {
    const unanswered = CURIOSITY_POPUPS.filter(
      (q) => !state.answeredPopupIds.includes(q.id) && q.id !== excludeId
    );
    const pool =
      unanswered.length > 0
        ? unanswered
        : CURIOSITY_POPUPS.filter((q) => q.id !== excludeId);
    const idx = Math.floor(Math.random() * pool.length);
    return pool[idx] ?? CURIOSITY_POPUPS[0];
  };

  // Periodic 3D Companion Curiosity Pop-Up (strictly for students with checkbox enabled)
  useEffect(() => {
    if (!canShowCuriosityPopups) return;

    const isBusy =
      Boolean(activeNodeModal) ||
      timerModalOpen ||
      offlineModalOpen ||
      guideDrawerOpen ||
      profileModalOpen ||
      Boolean(activePopupQuestion) ||
      state.activeTab === 'teacher' ||
      state.activeTab === 'parent' ||
      state.activeTab === 'admin';

    if (isBusy) return;

    const delayMs = hasShownInitialPopup ? 95000 : 40000;
    const timer = window.setTimeout(() => {
      setHasShownInitialPopup(true);
      setActivePopupQuestion(pickNextPopupQuestion());
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    canShowCuriosityPopups,
    activeNodeModal,
    timerModalOpen,
    offlineModalOpen,
    guideDrawerOpen,
    profileModalOpen,
    activePopupQuestion,
    hasShownInitialPopup,
    state.activeTab,
    state.answeredPopupIds,
  ]);

  const handleAnswerPopup = (questionId: string, isCorrect: boolean, gemReward: number) => {
    setState((prev) => {
      const nextAnswered = prev.answeredPopupIds.includes(questionId)
        ? prev.answeredPopupIds
        : [...prev.answeredPopupIds, questionId];

      if (!isCorrect) {
        return {
          ...prev,
          answeredPopupIds: nextAnswered,
        };
      }

      const nextWeekly = prev.weeklyStats.map((w, idx) =>
        idx === prev.weeklyStats.length - 1 ? { ...w, xp: w.xp + 10 } : w
      );
      const nextWeeklySum = nextWeekly.reduce((sum, w) => sum + w.xp, 0);
      const reachedAt =
        nextWeeklySum >= prev.weeklyXpGoal
          ? (prev.weeklyGoalReachedAt ?? new Date().toISOString())
          : prev.weeklyGoalReachedAt;

      return {
        ...prev,
        gems: prev.gems + gemReward,
        xp: prev.xp + 10,
        weeklyStats: nextWeekly,
        weeklyGoalReachedAt: reachedAt,
        answeredPopupIds: nextAnswered,
      };
    });
  };

  const showToast = (kind: 'ok' | 'err', text: string) => {
    setStatusToast({ kind, text });
    window.setTimeout(() => {
      setStatusToast((cur) => (cur?.text === text ? null : cur));
    }, 3500);
  };

  const unsyncedCount = state.attemptLogs.filter((l) => !l.synced).length;
  const unreadParentNotifs = state.parentNotifications.filter((n) => !n.read).length;

  const handleCompleteQuiz = ({
    node,
    score,
    maxCombo,
    durationSeconds,
    correctQuestionIds,
    missedQuestionIds,
  }: {
    node: PathNode;
    score: number;
    maxCombo: number;
    durationSeconds: number;
    correctQuestionIds: string[];
    missedQuestionIds: string[];
  }) => {
    const isMistakeBoxQuiz = node.id === 'mistake-review-box';
    const stars = score >= 90 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0;
    const comboBonusXp = maxCombo >= 3 ? maxCombo * 5 : 0;
    const xpEarned = Math.round(node.xpReward * (score / 100)) + comboBonusXp;
    const gemsEarned = stars >= 2 ? node.gemReward : Math.max(4, Math.floor(node.gemReward / 2));

    setState((prev) => {
      const existing = prev.nodeProgress[node.id];
      const nextNodeProgress = isMistakeBoxQuiz
        ? prev.nodeProgress
        : {
            ...prev.nodeProgress,
            [node.id]: {
              completed: score >= 50 || Boolean(existing?.completed),
              stars: Math.max(stars, existing?.stars ?? 0),
              bestScore: Math.max(score, existing?.bestScore ?? 0),
              attempts: (existing?.attempts ?? 0) + 1,
              lastAttemptAt: new Date().toISOString(),
            },
          };

      const nextMistakes = Array.from(
        new Set([
          ...prev.mistakeQuestionIds.filter((id) => !correctQuestionIds.includes(id)),
          ...missedQuestionIds,
        ])
      );

      const completedNodeIds = Object.keys(nextNodeProgress).filter(
        (id) => nextNodeProgress[id]?.completed
      );
      const completedMathCount = completedNodeIds.filter((id) => id.includes('math')).length;
      const distinctSubjects = new Set(
        completedNodeIds
          .map((id) => allNodes.find((n) => n.id === id)?.subjectId)
          .filter(Boolean)
      );

      const newlyUnlocked: string[] = [];
      const checkBadge = (id: string, condition: boolean) => {
        if (condition && !prev.unlockedBadges.includes(id)) {
          newlyUnlocked.push(id);
        }
      };

      checkBadge('first_step', completedNodeIds.length >= 1);
      checkBadge('perfect_score', score === 100);
      checkBadge('streak_master', prev.streak >= 5);
      checkBadge('combo_hero', maxCombo >= 4);
      checkBadge('math_ace', completedMathCount >= 2);
      checkBadge('multi_subject', distinctSubjects.size >= 3);

      const badgeXpBonus = newlyUnlocked.reduce((sum, bId) => {
        const def = BADGES.find((b) => b.id === bId);
        return sum + (def?.xpBonus ?? 0);
      }, 0);

      let completedHwTitle: string | null = null;
      const nextHomework = prev.homework.map((hw) => {
        if (hw.nodeId === node.id && !hw.completedByStudent && score >= hw.minScore) {
          completedHwTitle = hw.title;
          return { ...hw, completedByStudent: true, studentScore: score };
        }
        return hw;
      });

      const newNotifs: ParentNotification[] = [];
      if (prev.parentSettings.instantQuizAlerts) {
        newNotifs.push({
          id: `pn-quiz-${Date.now()}`,
          type: score < 70 && prev.parentSettings.lowScoreAlerts ? 'low_score' : 'quiz_complete',
          title:
            score < 70 && prev.parentSettings.lowScoreAlerts
              ? {
                  tr: `Destek Önerisi: ${node.title.tr}`,
                  en: `Review Suggested: ${node.title.en}`,
                  de: `Wiederholung empfohlen: ${node.title.de}`,
                }
              : {
                  tr: `Test Tamamlandı: ${node.title.tr}`,
                  en: `Quiz Completed: ${node.title.en}`,
                  de: `Test abgeschlossen: ${node.title.de}`,
                },
          message: {
            tr: `${prev.studentName}, "${node.title.tr}" testinden %${score} başarı (${stars} yıldız) elde etti.`,
            en: `${prev.studentName} scored ${score}% (${stars} stars) on "${node.title.en}".`,
            de: `${prev.studentName} erreichte ${score} % (${stars} Sterne) in "${node.title.de}".`,
          },
          timestamp: new Date().toISOString(),
          read: false,
          score,
        });
      }

      if (completedHwTitle) {
        newNotifs.push({
          id: `pn-hw-${Date.now() + 1}`,
          type: 'homework_done',
          title: {
            tr: 'Öğretmen Ödevi Tamamlandı',
            en: 'Teacher Assignment Completed',
            de: 'Hausaufgabe erledigt',
          },
          message: {
            tr: `"${completedHwTitle}" ödevi %${score} ile başarıyla teslim edildi.`,
            en: `"${completedHwTitle}" was submitted with ${score}%.`,
            de: `"${completedHwTitle}" wurde mit ${score} % eingereicht.`,
          },
          timestamp: new Date().toISOString(),
          read: false,
          score,
        });
      }

      if (
        prev.parentSettings.browserPushEnabled &&
        newNotifs.length > 0 &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification(newNotifs[0].title[prev.language], {
          body: newNotifs[0].message[prev.language],
        });
      }

      const nextWeekly = prev.weeklyStats.map((w, idx) =>
        idx === prev.weeklyStats.length - 1
          ? {
              ...w,
              xp: w.xp + xpEarned + badgeXpBonus,
              minutes: w.minutes + Math.max(2, Math.round(durationSeconds / 60)),
              accuracy: Math.round((w.accuracy + score) / 2),
            }
          : w
      );
      const nextWeeklySum = nextWeekly.reduce((sum, w) => sum + w.xp, 0);
      const reachedAt =
        nextWeeklySum >= prev.weeklyXpGoal
          ? (prev.weeklyGoalReachedAt ?? new Date().toISOString())
          : prev.weeklyGoalReachedAt;

      return {
        ...prev,
        xp: prev.xp + xpEarned + badgeXpBonus,
        gems: prev.gems + gemsEarned,
        comboBest: Math.max(prev.comboBest, maxCombo),
        nodeProgress: nextNodeProgress,
        mistakeQuestionIds: nextMistakes,
        unlockedBadges: [...prev.unlockedBadges, ...newlyUnlocked],
        homework: nextHomework,
        parentNotifications: [...newNotifs, ...prev.parentNotifications],
        weeklyStats: nextWeekly,
        weeklyGoalReachedAt: reachedAt,
        attemptLogs: [
          {
            id: `log-${Date.now()}`,
            nodeId: node.id,
            subjectId: node.subjectId,
            score,
            xpEarned: xpEarned + badgeXpBonus,
            gemsEarned,
            durationSeconds,
            timestamp: new Date().toISOString(),
            synced: !effectiveOffline,
          },
          ...prev.attemptLogs,
        ],
      };
    });

    return { xpEarned, gemsEarned };
  };

  const handleAddLiveNode = (node: PathNode, alsoAssignHomework = false) => {
    setState((prev) => {
      const due = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      const nextHw: HomeworkAssignment[] = alsoAssignHomework
        ? [
            {
              id: `hw-live-${Date.now()}`,
              title: node.title[prev.language],
              subjectId: node.subjectId,
              nodeId: node.id,
              dueDate: due,
              targetStudentId: 'all',
              minScore: 75,
              completedByStudent: false,
              createdAt: new Date().toISOString(),
            },
            ...prev.homework,
          ]
        : prev.homework;

      return {
        ...prev,
        selectedSubject: node.subjectId,
        customNodes: [...prev.customNodes, node],
        homework: nextHw,
        offlinePackCachedAt: new Date().toISOString(),
      };
    });
    showToast('ok', `${node.title[state.language]} ✓`);
  };

  const handleRefreshNodeQuestions = async (node: PathNode) => {
    if (!effectiveOnline || refreshingNodeId) return;
    setRefreshingNodeId(node.id);
    try {
      const res = await fetch('/api/topics/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: node.subjectId,
          topicTitle: node.title[state.language],
          questionCount: Math.max(3, Math.min(6, node.questions.length)),
          unitNumber: node.unitNumber,
        }),
      });
      const data = (await res.json()) as {
        node?: PathNode;
        syncedAt?: string;
        error?: string;
      };
      if (!res.ok || !data.node) {
        showToast('err', data.error || 'Sorular yenilenemedi.');
        return;
      }

      const updatedNode: PathNode = {
        ...node,
        isLiveTopic: node.isLiveTopic,
        updatedAt: data.syncedAt ?? new Date().toISOString(),
        lessonCards: data.node.lessonCards.length > 0 ? data.node.lessonCards : node.lessonCards,
        questions: data.node.questions,
      };

      setState((prev) => {
        const existsInCustom = prev.customNodes.some((c) => c.id === node.id);
        const nextCustom = existsInCustom
          ? prev.customNodes.map((c) => (c.id === node.id ? updatedNode : c))
          : [...prev.customNodes, updatedNode];
        return {
          ...prev,
          customNodes: nextCustom,
          lastCurriculumSyncAt: data.syncedAt ?? prev.lastCurriculumSyncAt,
          offlinePackCachedAt: new Date().toISOString(),
        };
      });
      showToast('ok', `${node.title[state.language]} — ${t(state.language, 'refreshQuestionsBtn')} ✓`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Bağlantı hatası');
    } finally {
      setRefreshingNodeId(null);
    }
  };

  const handleQuickQuiz = () => {
    const subjectNodes = allNodes.filter((n) => n.subjectId === state.selectedSubject);
    const nextNode =
      subjectNodes.find((n) => !state.nodeProgress[n.id]?.completed) ?? subjectNodes[0];
    if (nextNode) {
      setActiveNodeModal({ node: nextNode, mode: 'quiz' });
    }
  };

  const handleStartMistakeReview = () => {
    const allQuestions = allNodes.flatMap((n) => n.questions);
    const mistakeQuestions = state.mistakeQuestionIds
      .map((qId) => allQuestions.find((q) => q.id === qId))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));

    if (mistakeQuestions.length === 0) return;

    const mistakeNode: PathNode = {
      id: 'mistake-review-box',
      subjectId: state.selectedSubject,
      unitNumber: 0,
      type: 'review',
      title: {
        tr: 'Güçlendirme Kutusu Tekrarı',
        en: 'Smart Review Practice',
        de: 'Fehler-Trainingsrunde',
      },
      subtitle: {
        tr: 'Hatalı sorularını tekrar çöz',
        en: 'Master your missed questions',
        de: 'Offene Fragen meistern',
      },
      xpReward: mistakeQuestions.length * 20,
      gemReward: mistakeQuestions.length * 5,
      estimatedMinutes: Math.max(3, mistakeQuestions.length * 2),
      lessonCards: [],
      questions: mistakeQuestions,
    };

    setActiveNodeModal({ node: mistakeNode, mode: 'quiz' });
  };

  const handleSolveCuriosity = (wonderId: string) => {
    setState((prev) => {
      if (prev.solvedCuriosityIds.includes(wonderId)) return prev;
      return {
        ...prev,
        xp: prev.xp + 10,
        solvedCuriosityIds: [...prev.solvedCuriosityIds, wonderId],
      };
    });
  };

  const classTotalXp = useMemo(
    () =>
      state.classRoster.reduce(
        (sum, stu) => sum + (stu.name === state.studentName ? state.xp : stu.xp),
        0
      ),
    [state.classRoster, state.studentName, state.xp]
  );

  const moodAnalysis = useMemo(
    () =>
      deriveCompanionMood({
        attemptLogs: state.attemptLogs,
        weeklyStats: state.weeklyStats,
        mistakeCount: state.mistakeQuestionIds.length,
        streak: state.streak,
        weeklyXpGoal: state.weeklyXpGoal,
      }),
    [
      state.attemptLogs,
      state.weeklyStats,
      state.mistakeQuestionIds.length,
      state.streak,
      state.weeklyXpGoal,
    ]
  );

  const handlePurchaseOrEquip = (item: ShopItem) => {
    setState((prev) => {
      const alreadyUnlocked = prev.character.unlockedIds.includes(item.id) || item.cost === 0;
      if (!alreadyUnlocked && prev.gems < item.cost) return prev;

      const nextGems = alreadyUnlocked ? prev.gems : prev.gems - item.cost;
      const nextUnlocked = alreadyUnlocked
        ? prev.character.unlockedIds
        : [...prev.character.unlockedIds, item.id];

      const nextBase = item.category === 'base' ? (item.value as CompanionBase) : prev.character.base;

      if (item.category === 'base' && profile?.role === 'student') {
        void updateOwnCharacter({ studentCharacter: nextBase });
      }

      return {
        ...prev,
        gems: nextGems,
        character: {
          ...prev.character,
          unlockedIds: nextUnlocked,
          base: nextBase,
          costume:
            item.category === 'costume' ? (item.value as CostumeId) : prev.character.costume,
          accessory:
            item.category === 'accessory'
              ? (item.value as AccessoryId)
              : prev.character.accessory,
          theme: item.category === 'theme' ? (item.value as ThemeColorId) : prev.character.theme,
        },
      };
    });
  };

  const handleAddHomework = (
    hw: Omit<HomeworkAssignment, 'id' | 'completedByStudent' | 'createdAt'>
  ) => {
    setState((prev) => ({
      ...prev,
      homework: [
        {
          ...hw,
          id: `hw-${Date.now()}`,
          completedByStudent: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.homework,
      ],
    }));
  };

  const handleUpdateTimerSettings = (next: TimerSettings) => {
    setState((prev) => ({ ...prev, timerSettings: next }));
    if (!timerRunning && !isBreakActive) {
      setSecondsLeft(next.studyMinutes * 60);
    }
  };

  const allNavItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }[] = [
    { id: 'learn', label: t(state.language, 'navLearn'), icon: Compass },
    { id: 'progress', label: t(state.language, 'navProgress'), icon: Award },
    { id: 'character', label: t(state.language, 'navCharacter'), icon: Smile },
    { id: 'teacher', label: t(state.language, 'navTeacher'), icon: GraduationCap },
    {
      id: 'parent',
      label: t(state.language, 'navParent'),
      icon: Bell,
      badgeCount: unreadParentNotifs,
    },
    {
      id: 'admin',
      label:
        state.language === 'en'
          ? 'Admin'
          : state.language === 'de'
            ? 'Verwaltung'
            : 'Yönetim',
      icon: ShieldCheck,
    },
  ];

  const allowedSet = new Set<NavTab>(currentRoleDef.allowedTabs);
  const navItems = allNavItems.filter((item) => {
    if (item.id === 'admin') return isAdmin;
    return allowedSet.has(item.id);
  });

  useEffect(() => {
    if (!authReady || !profile) return;
    if (navItems.length > 0 && !navItems.some((item) => item.id === state.activeTab)) {
      setState((s) => ({ ...s, activeTab: navItems[0].id }));
    }
  }, [authReady, profile, state.activeTab, currentRoleDef.id, currentRoleDef.allowedTabs, isAdmin]);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">BilgeKaşif yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        language={state.language}
        onChangeLanguage={(lang) => setState((s) => ({ ...s, language: lang }))}
      />
    );
  }

  if (needsOnboarding || !profile) {
    return (
      <AuthScreen
        language={state.language}
        onChangeLanguage={(lang) => setState((s) => ({ ...s, language: lang }))}
        onboardingMode
      />
    );
  }

  if (profile.status === 'disabled') {
    return (
      <AuthScreen
        language={state.language}
        onChangeLanguage={(lang) => setState((s) => ({ ...s, language: lang }))}
        disabledAccount
      />
    );
  }

  const roleBadgeStyle = ROLE_BADGE_STYLES[currentRoleDef.badgeColor];
  const userAvatarSrc =
    profile.role === 'teacher'
      ? getTeacherSprite(profile.teacherCharacter)
      : getCharacterSprite(profile.studentCharacter, 'front');
  const bottomGridCols =
    navItems.length <= 2
      ? 'grid-cols-2'
      : navItems.length === 3
        ? 'grid-cols-3'
        : navItems.length === 4
          ? 'grid-cols-4'
          : navItems.length === 5
            ? 'grid-cols-5'
            : 'grid-cols-6';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strictly Compliant 3-Zone Top Bar Contract (compact 56px on tablet/mobile) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setState((s) => ({ ...s, activeTab: 'learn' }))}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(state.language, 'brand')}
          </button>

          {/* Zone 2: 5 concise single-line text nav links (Desktop & Landscape Tablet >=1024px) */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => {
              const active = state.activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setState((s) => ({ ...s, activeTab: item.id }))}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-emerald-700 border-emerald-600 font-semibold'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badgeCount ? (
                    <span className="ml-1.5 font-mono tabular-nums text-xs font-bold text-blue-600">
                      ({item.badgeCount})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleQuickQuiz}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 min-h-[40px] lg:min-h-[42px] text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t(state.language, 'quickQuiz')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Utility Strip (below header) */}
      <div className="border-b border-slate-200 bg-white/70 no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <img
              src={userAvatarSrc}
              alt={profile.displayName}
              className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 object-contain object-bottom shrink-0"
            />
            <span className="font-semibold text-slate-800">{profile.displayName}</span>
            <span
              className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${roleBadgeStyle.bg} ${roleBadgeStyle.text} ${roleBadgeStyle.border}`}
            >
              {currentRoleDef.label[state.language]}
            </span>
            {(profile.schoolName || profile.className) && (
              <span className="text-[11px] font-medium text-slate-500">
                {[profile.schoolName, profile.className].filter(Boolean).join(' · ')}
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-semibold text-emerald-700">
              {state.xp} {t(state.language, 'xpLabel')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-semibold text-amber-700">
              {state.gems} {t(state.language, 'gemsLabel')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {state.streak} {t(state.language, 'daysUnit')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerModalOpen(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 min-h-[40px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                timerRunning
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span>{t(state.language, 'focusTimer')}</span>
              {timerRunning && (
                <span className="font-mono tabular-nums font-semibold">
                  {formatClock(secondsLeft)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setOfflineModalOpen(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 min-h-[40px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                effectiveOffline
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {effectiveOffline ? (
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <span>
                {effectiveOffline
                  ? t(state.language, 'offlineStatus')
                  : t(state.language, 'onlineStatus')}
              </span>
              {unsyncedCount > 0 && (
                <span className="font-mono tabular-nums text-[11px] font-bold text-amber-700">
                  ({unsyncedCount})
                </span>
              )}
            </button>

            <PWAInstallButton language={state.language} />

            <div
              className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-xl border border-slate-200"
              role="group"
              aria-label="Language"
            >
              {(['tr', 'en', 'de'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setState((s) => ({ ...s, language: lang }))}
                  className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-mono font-semibold uppercase transition-colors cursor-pointer ${
                    state.language === lang
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 min-h-[40px] text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>
                {state.language === 'en'
                  ? 'Profile'
                  : state.language === 'de'
                    ? 'Profil'
                    : 'Profil'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void logOut()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 min-h-[40px] text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>
                {state.language === 'en'
                  ? 'Sign Out'
                  : state.language === 'de'
                    ? 'Abmelden'
                    : 'Çıkış'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Viewport (extra bottom clearance for phone/tablet bottom bar & floating CTA) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-5 sm:pt-6 pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:py-8">
        {user.email && !user.emailVerified && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MailCheck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {verificationSent
                  ? 'Doğrulama bağlantısı e-posta adresinize gönderildi.'
                  : 'E-posta adresiniz henüz doğrulanmadı. Tüm güvenlik yetkileri için gelen kutunuzu doğrulayın.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resendVerification();
                    setVerificationSent(true);
                  } catch {
                    // ignore rate limit
                  }
                }}
                className="rounded-lg border border-amber-300 bg-white px-2.5 min-h-[32px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Tekrar Gönder
              </button>
              <button
                type="button"
                onClick={() => void refreshProfile()}
                className="rounded-lg bg-amber-600 px-2.5 min-h-[32px] font-semibold text-white hover:bg-amber-700 cursor-pointer"
              >
                Doğruladım
              </button>
            </div>
          </div>
        )}

        {statusToast && (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 text-xs font-semibold ${
              statusToast.kind === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            {statusToast.text}
          </div>
        )}

        {state.activeTab === 'learn' && (
          <LearningPathView
            language={state.language}
            selectedSubject={state.selectedSubject}
            onSelectSubject={(subj: SubjectId) =>
              setState((s) => ({ ...s, selectedSubject: subj }))
            }
            allNodes={allNodes}
            nodeProgress={state.nodeProgress}
            character={state.character}
            companionMood={moodAnalysis.mood}
            companionMoodReasonKey={moodAnalysis.reasonKey}
            studentName={state.studentName}
            xp={state.xp}
            gems={state.gems}
            streak={state.streak}
            homework={state.homework}
            parentEncouragement={state.parentEncouragement}
            isOnline={effectiveOnline}
            lastSyncedAt={state.lastCurriculumSyncAt}
            refreshingNodeId={refreshingNodeId}
            mistakeCount={state.mistakeQuestionIds.length}
            solvedCuriosityIds={state.solvedCuriosityIds}
            classTotalXp={classTotalXp}
            classGoalTarget={state.classGoalTarget}
            onDismissEncouragement={() =>
              setState((s) => ({ ...s, parentEncouragement: null }))
            }
            onOpenNode={(node, mode) => setActiveNodeModal({ node, mode })}
            onStartMistakeReview={handleStartMistakeReview}
            onSolveCuriosity={handleSolveCuriosity}
            onAddLiveNode={(node) => handleAddLiveNode(node, false)}
            onRefreshNodeQuestions={(node) => void handleRefreshNodeQuestions(node)}
            onSyncTimestamp={(iso) =>
              setState((s) => ({ ...s, lastCurriculumSyncAt: iso }))
            }
            onOpenGuide={() => setGuideDrawerOpen(true)}
            onSummonPopup={
              canShowCuriosityPopups
                ? () => {
                    setHasShownInitialPopup(true);
                    setActivePopupQuestion(pickNextPopupQuestion());
                  }
                : undefined
            }
          />
        )}

        {state.activeTab === 'progress' && (
          <ProgressAndBadgesView
            language={state.language}
            xp={state.xp}
            streak={state.streak}
            allNodes={allNodes}
            nodeProgress={state.nodeProgress}
            unlockedBadges={state.unlockedBadges}
            weeklyStats={state.weeklyStats}
            weeklyXpGoal={state.weeklyXpGoal}
            weeklyGoalReachedAt={state.weeklyGoalReachedAt}
            onChangeWeeklyGoal={(goal) =>
              setState((s) => {
                const currentWeeklyXp = s.weeklyStats.reduce((sum, w) => sum + w.xp, 0);
                return {
                  ...s,
                  weeklyXpGoal: goal,
                  weeklyGoalReachedAt:
                    currentWeeklyXp >= goal
                      ? (s.weeklyGoalReachedAt ?? new Date().toISOString())
                      : null,
                };
              })
            }
            classRoster={state.classRoster}
            studentName={state.studentName}
          />
        )}

        {state.activeTab === 'character' && (
          <CharacterStudioView
            language={state.language}
            character={state.character}
            companionMood={moodAnalysis.mood}
            companionMoodReasonKey={moodAnalysis.reasonKey}
            xp={state.xp}
            gems={state.gems}
            showCuriosityToggle={isStudentAccount}
            curiosityPopupsEnabled={curiosityPopupsEnabled}
            onToggleCuriosityPopups={(enabled) => {
              if (!enabled) setActivePopupQuestion(null);
              setState((s) => ({ ...s, curiosityPopupsEnabled: enabled }));
            }}
            onUpdateNickname={(nickname) =>
              setState((s) => ({
                ...s,
                character: { ...s.character, nickname },
              }))
            }
            onPurchaseOrEquip={handlePurchaseOrEquip}
            onOpenGuide={() => setGuideDrawerOpen(true)}
          />
        )}

        {state.activeTab === 'teacher' && (
          <TeacherPanelView
            language={state.language}
            allNodes={allNodes}
            classRoster={state.classRoster}
            homework={state.homework}
            studentName={state.studentName}
            xp={state.xp}
            streak={state.streak}
            nodeProgress={state.nodeProgress}
            isOnline={effectiveOnline}
            lastSyncedAt={state.lastCurriculumSyncAt}
            onAddHomework={handleAddHomework}
            onDeleteHomework={(id) =>
              setState((s) => ({
                ...s,
                homework: s.homework.filter((hw) => hw.id !== id),
              }))
            }
            onAddLiveNode={handleAddLiveNode}
            onSyncTimestamp={(iso) =>
              setState((s) => ({ ...s, lastCurriculumSyncAt: iso }))
            }
          />
        )}

        {state.activeTab === 'parent' && (
          <ParentPanelView
            language={state.language}
            studentName={state.studentName}
            xp={state.xp}
            streak={state.streak}
            allNodes={allNodes}
            nodeProgress={state.nodeProgress}
            weeklyStats={state.weeklyStats}
            notifications={state.parentNotifications}
            settings={state.parentSettings}
            onMarkAllRead={() =>
              setState((s) => ({
                ...s,
                parentNotifications: s.parentNotifications.map((n) => ({
                  ...n,
                  read: true,
                })),
              }))
            }
            onUpdateSettings={(next: ParentSettings) =>
              setState((s) => ({ ...s, parentSettings: next }))
            }
            onSendEncouragement={(message, bonusStars) =>
              setState((s) => ({
                ...s,
                gems: s.gems + bonusStars,
                parentEncouragement: {
                  message,
                  bonusStars,
                  from: s.language === 'tr' ? 'Velin' : s.language === 'de' ? 'Eltern' : 'Parent',
                },
              }))
            }
          />
        )}

        {state.activeTab === 'admin' && isAdmin && (
          <AdminPanelView language={state.language} />
        )}
      </main>

      {/* Phone & Tablet Ergonomic Touch Bottom Navigation (< 1024px, safe-area aware) */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-[60px] pb-[env(safe-area-inset-bottom)] bg-white/95 backdrop-blur-md border-t border-slate-200 grid ${bottomGridCols} items-center no-print`}
        aria-label="Mobile and Tablet Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = state.activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setState((s) => ({ ...s, activeTab: item.id }))}
              className={`min-h-[56px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 transition-colors cursor-pointer ${
                active ? 'text-emerald-700 font-semibold' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badgeCount ? (
                  <span className="absolute -top-1 -right-2 font-mono tabular-nums text-[9px] font-bold text-blue-600">
                    {item.badgeCount}
                  </span>
                ) : null}
              </div>
              <span className="text-[10px] leading-tight truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Quiet Offline Banner (stacked above floating companion CTA on phone/tablet) */}
      {effectiveOffline && (
        <div className="fixed bottom-[calc(8rem+env(safe-area-inset-bottom))] lg:bottom-4 left-3 sm:left-4 z-40 max-w-[calc(100vw-1.5rem)] rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 shadow-md flex items-center gap-2 no-print">
          <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="truncate">
            {t(state.language, 'offlineModeActive')} · {t(state.language, 'offlineReady')}
          </span>
        </div>
      )}

      {/* Interactive Lesson & Quiz Modal */}
      {activeNodeModal && (
        <LessonAndQuizModal
          language={state.language}
          node={activeNodeModal.node}
          initialMode={activeNodeModal.mode}
          timerSettings={state.timerSettings}
          character={state.character}
          xp={state.xp}
          initialMood={moodAnalysis.mood}
          onClose={() => setActiveNodeModal(null)}
          onCompleteQuiz={handleCompleteQuiz}
          onRequestBreak={() => {
            setTimerRunning(false);
            setIsBreakActive(true);
            setSecondsLeft(state.timerSettings.breakMinutes * 60);
          }}
        />
      )}

      {/* Study Timer & Break Notification Modal */}
      <TimerBreakModal
        language={state.language}
        isOpen={timerModalOpen}
        isBreakActive={isBreakActive}
        timerRunning={timerRunning}
        secondsLeft={secondsLeft}
        settings={state.timerSettings}
        onClose={() => setTimerModalOpen(false)}
        onUpdateSettings={handleUpdateTimerSettings}
        onStartStudy={() => {
          setIsBreakActive(false);
          setSecondsLeft(state.timerSettings.studyMinutes * 60);
          setTimerRunning(true);
        }}
        onTogglePause={() => setTimerRunning((r) => !r)}
        onReset={() => {
          setTimerRunning(false);
          setIsBreakActive(false);
          setSecondsLeft(state.timerSettings.studyMinutes * 60);
        }}
        onFinishBreak={() => {
          setIsBreakActive(false);
          setTimerRunning(false);
          setSecondsLeft(state.timerSettings.studyMinutes * 60);
        }}
      />

      {/* Offline Study Mode & Cache Manager Modal */}
      <OfflineManagerModal
        language={state.language}
        isOpen={offlineModalOpen}
        isOnline={isOnline}
        offlineSimulated={state.offlineSimulated}
        cachedAt={state.offlinePackCachedAt}
        unsyncedCount={unsyncedCount}
        onClose={() => setOfflineModalOpen(false)}
        onToggleSimulatedOffline={() =>
          setState((s) => ({ ...s, offlineSimulated: !s.offlineSimulated }))
        }
        onRefreshPack={() =>
          setState((s) => ({ ...s, offlinePackCachedAt: new Date().toISOString() }))
        }
        onSyncNow={() =>
          setState((s) => ({
            ...s,
            attemptLogs: s.attemptLogs.map((l) => ({ ...l, synced: true })),
          }))
        }
      />

      {/* Floating Companion AI Guide Trigger Button */}
      <button
        type="button"
        onClick={() => setGuideDrawerOpen(true)}
        className="fixed bottom-[calc(4.35rem+env(safe-area-inset-bottom))] lg:bottom-6 right-3 sm:right-6 z-40 inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-3.5 sm:px-4 min-h-[46px] sm:min-h-[48px] text-xs font-semibold text-white shadow-lg hover:bg-blue-700 active:scale-[0.98] transition-all cursor-pointer no-print"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span className="truncate max-w-[165px] sm:max-w-none">
          {state.character.nickname} · {t(state.language, 'talkToGuide')}
        </span>
      </button>

      {/* AI Companion Tutor & Guide Drawer */}
      <CompanionGuideDrawer
        isOpen={guideDrawerOpen}
        onClose={() => setGuideDrawerOpen(false)}
        language={state.language}
        character={state.character}
        companionMood={moodAnalysis.mood}
        studentName={state.studentName}
        xp={state.xp}
        streak={state.streak}
        selectedSubject={state.selectedSubject}
        mistakeCount={state.mistakeQuestionIds.length}
        pendingHomeworkCount={state.homework.filter((h) => !h.completedByStudent).length}
        isOnline={effectiveOnline}
      />

      {/* Periodic 3D Companion Curiosity Pop-Up Modal (strictly students with checkbox enabled) */}
      {canShowCuriosityPopups && activePopupQuestion && (
        <CuriosityPopupModal
          language={state.language}
          character={state.character}
          xp={state.xp}
          notificationMode={state.timerSettings.notificationMode}
          question={activePopupQuestion}
          onAnswer={handleAnswerPopup}
          onNextQuestion={() =>
            setActivePopupQuestion((cur) => pickNextPopupQuestion(cur?.id))
          }
          onClose={() => setActivePopupQuestion(null)}
        />
      )}

      {/* User Profile Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        language={state.language}
        xp={state.xp}
        streak={state.streak}
        gems={state.gems}
      />
    </div>
  );
}
