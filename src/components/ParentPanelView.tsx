import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCheck,
  Download,
  Heart,
  Link2,
  Printer,
  RefreshCw,
  Send,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SUBJECTS } from '../data/curriculum';
import { t } from '../i18n/translations';
import type {
  Language,
  NodeProgress,
  ParentNotification,
  ParentSettings,
  PathNode,
  WeeklyDayStat,
} from '../types';
import { getCharacterSprite } from '../utils/characterAssets';
import { normalizeClassName, STANDARD_CLASS_OPTIONS } from '../utils/schoolDirectory';

interface ParentPanelViewProps {
  language: Language;
  studentName: string;
  xp: number;
  streak: number;
  allNodes: PathNode[];
  nodeProgress: Record<string, NodeProgress>;
  weeklyStats: WeeklyDayStat[];
  notifications: ParentNotification[];
  settings: ParentSettings;
  onMarkAllRead: () => void;
  onUpdateSettings: (next: ParentSettings) => void;
  onSendEncouragement: (message: string, bonusStars: number) => void;
}

export const ParentPanelView: React.FC<ParentPanelViewProps> = ({
  language,
  studentName,
  xp,
  streak,
  allNodes,
  nodeProgress,
  weeklyStats,
  notifications,
  settings,
  onMarkAllRead,
  onUpdateSettings,
  onSendEncouragement,
}) => {
  const {
    profile,
    schools,
    matchedStudents,
    syncParentStudentMatches,
    updateOwnCharacter,
  } = useAuth();
  const [note, setNote] = useState('');
  const [bonusGems, setBonusGems] = useState(5);
  const [sentToast, setSentToast] = useState(false);
  const [matchingBusy, setMatchingBusy] = useState(false);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);

  const [setupSchoolId, setSetupSchoolId] = useState(schools[0]?.id ?? '');
  const [setupClassName, setSetupClassName] = useState(schools[0]?.classes[0] ?? '4-A');
  const [setupFirst, setSetupFirst] = useState(profile?.firstName ?? '');
  const [setupLast, setSetupLast] = useState(profile?.lastName ?? '');
  const [savingSetup, setSavingSetup] = useState(false);

  const tx = (tr: string, en: string, de: string) =>
    language === 'en' ? en : language === 'de' ? de : tr;

  useEffect(() => {
    if (schools.length > 0 && !setupSchoolId) {
      setSetupSchoolId(schools[0].id);
      setSetupClassName(schools[0].classes[0] ?? '4-A');
    }
  }, [schools, setupSchoolId]);

  const selectedSchoolObj = schools.find((s) => s.id === setupSchoolId);

  const handleRematch = async () => {
    setMatchingBusy(true);
    setMatchFeedback(null);
    try {
      const results = await syncParentStudentMatches();
      if (results.length > 0) {
        setMatchFeedback(
          tx(
            `${results.length} öğrenci soyadı ile eşleştirildi.`,
            `Matched ${results.length} student(s) by surname.`,
            `${results.length} Schüler über Nachnamen verknüpft.`
          )
        );
      } else {
        setMatchFeedback(
          tx(
            'Aynı okul, sınıf ve soyadına sahip kayıtlı öğrenci henüz bulunamadı.',
            'No matching student found yet in the selected school and class.',
            'Noch kein passender Schüler gefunden.'
          )
        );
      }
    } finally {
      setMatchingBusy(false);
    }
  };

  const handleParentSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchoolObj) return;
    setSavingSetup(true);
    setMatchFeedback(null);
    try {
      await updateOwnCharacter({
        firstName: setupFirst.trim() || profile?.firstName,
        lastName: setupLast.trim() || profile?.lastName,
        schoolId: selectedSchoolObj.id,
        schoolName: selectedSchoolObj.name,
        className: normalizeClassName(setupClassName),
      });
      setMatchFeedback(
        tx(
          'Okul ve sınıf bilginiz kaydedildi. Yeniden eşleştirmek için butona tıklayabilirsiniz.',
          'School and class saved. You can now click to match students by surname.',
          'Schule und Klasse gespeichert.'
        )
      );
    } finally {
      setSavingSetup(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const totalMinutes = weeklyStats.reduce((s, d) => s + d.minutes, 0);
  const completedCount = Object.values(nodeProgress).filter((p) => p.completed).length;

  const subjectReport = SUBJECTS.map((subj) => {
    const nodes = allNodes.filter((n) => n.subjectId === subj.id);
    const done = nodes.filter((n) => nodeProgress[n.id]?.completed);
    const avgScore =
      done.length > 0
        ? Math.round(
            done.reduce((s, n) => s + (nodeProgress[n.id]?.bestScore ?? 0), 0) / done.length
          )
        : 0;
    return {
      subject: subj,
      completed: done.length,
      total: nodes.length,
      avgScore,
    };
  });

  const strengths = subjectReport.filter((r) => r.completed > 0 && r.avgScore >= 80);
  const needsSupport = subjectReport.filter((r) => r.completed === 0 || r.avgScore < 80);

  const handleRequestPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateSettings({ ...settings, browserPushEnabled: true });
        new Notification(t(language, 'brand'), {
          body: t(language, 'prefBrowser'),
        });
      }
    } catch {
      // Ignore blocked notification permission prompts in embedded iframes
    }
  };

  const handleExportReport = () => {
    const payload = {
      student: studentName,
      generatedAt: new Date().toISOString(),
      xp,
      streakDays: streak,
      weeklyStudyMinutes: totalMinutes,
      completedUnits: completedCount,
      subjects: subjectReport.map((r) => ({
        subject: r.subject.name[language],
        completedUnits: r.completed,
        totalUnits: r.total,
        averageScore: r.avgScore,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${studentName.toLowerCase().replace(/\s+/g, '-')}-gelisim-raporu.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    onSendEncouragement(note.trim(), bonusGems);
    setNote('');
    setSentToast(true);
    window.setTimeout(() => setSentToast(false), 2500);
  };

  return (
    <div className="space-y-8">
      {/* Header & Action Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t(language, 'parentTitle')}</h1>
            <p className="text-sm text-slate-600 mt-1">{t(language, 'parentSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t(language, 'printReport')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{t(language, 'exportReport')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Matched Student(s) by School, Class & Surname */}
      {profile?.role === 'parent' && (
        <section className="rounded-2xl border border-amber-200 bg-white p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-100">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <Link2 className="w-5 h-5 text-amber-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {tx('Eşleşen Öğrenci(ler)', 'Matched Student(s)', 'Verknüpfte Schüler')}
                </h2>
                {profile.schoolName && profile.className && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                    <Building2 className="w-3 h-3" />
                    <span>{profile.schoolName} · {profile.className}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                {tx(
                  `Veli Soyadı: "${profile.lastName}" — aynı okul ve sınıftaki aynı soyadlı öğrenciler otomatik eşleşir.`,
                  `Parent Surname: "${profile.lastName}" — automatically paired with students sharing the same school, class, and surname.`,
                  `Nachname: "${profile.lastName}" — automatische Verknüpfung in derselben Klasse.`
                )}
              </p>
            </div>

            {profile.schoolId && profile.className && (
              <button
                type="button"
                disabled={matchingBusy}
                onClick={() => void handleRematch()}
                className="min-h-[40px] px-3.5 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${matchingBusy ? 'animate-spin' : ''}`} />
                <span>{tx('Soyadı ile Yeniden Eşleştir', 'Re-match by Surname', 'Neu abgleichen')}</span>
              </button>
            )}
          </div>

          {matchFeedback && (
            <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              {matchFeedback}
            </p>
          )}

          {(!profile.schoolId || !profile.className) && schools.length > 0 ? (
            <form onSubmit={handleParentSetup} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {tx('Adı', 'First Name', 'Vorname')}
                </label>
                <input
                  type="text"
                  required
                  value={setupFirst}
                  onChange={(e) => setSetupFirst(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {tx('Soyadı', 'Last Name', 'Nachname')}
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(profile.lastNameNormalized)}
                  value={setupLast}
                  onChange={(e) => setSetupLast(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm disabled:bg-slate-50"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {tx('Kayıtlı Okul', 'School', 'Schule')}
                </label>
                <select
                  value={setupSchoolId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSetupSchoolId(nextId);
                    const found = schools.find((s) => s.id === nextId);
                    if (found?.classes[0]) setSetupClassName(found.classes[0]);
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-2">
                <div className="space-y-1 flex-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    {tx('Sınıf', 'Class', 'Klasse')}
                  </label>
                  <select
                    value={setupClassName}
                    onChange={(e) => setSetupClassName(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    {(selectedSchoolObj?.classes.length
                      ? selectedSchoolObj.classes
                      : STANDARD_CLASS_OPTIONS
                    ).map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={savingSetup}
                  className="min-h-[42px] px-4 rounded-xl bg-amber-600 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  {tx('Kaydet', 'Save', 'Speichern')}
                </button>
              </div>
            </form>
          ) : matchedStudents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {matchedStudents.map((stu) => (
                <div
                  key={stu.uid}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 flex items-center gap-3"
                >
                  <div className="w-12 h-12 rounded-xl border border-emerald-200 bg-white p-0.5 shrink-0 flex items-end justify-center overflow-hidden">
                    <img
                      src={getCharacterSprite(stu.studentCharacter, 'front')}
                      alt={stu.displayName}
                      className="w-full h-full object-contain object-bottom"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {stu.firstName} {stu.lastName}
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {stu.schoolName} · {stu.className}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              {tx(
                'Henüz aynı okul, sınıf ve soyadında kayıtlı öğrenci eşleşmedi. Öğrenciniz kayıt olduğunda "Soyadı ile Yeniden Eşleştir" butonuna tıklayabilir veya sınıf öğretmeninizden eşleştirme yapmasını isteyebilirsiniz.',
                'No matching student found yet. Once your child registers, click "Re-match by Surname" or ask your teacher to link them.',
                'Noch kein passender Schüler gefunden. Klicke auf "Neu abgleichen", sobald dein Kind registriert ist.'
              )}
            </p>
          )}
        </section>
      )}

      {/* Instant Notifications & Preferences */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                {t(language, 'instantNotifications')}
              </h2>
              {unreadCount > 0 && (
                <span className="font-mono tabular-nums text-xs font-bold text-blue-700">
                  ({unreadCount})
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                <span>{t(language, 'markAllRead')}</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className={`py-3.5 ${!notif.read ? 'bg-blue-50/40 -mx-3 px-3 rounded-xl' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">{notif.title[language]}</span>
                  <span className="font-mono tabular-nums">
                    {new Date(notif.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{notif.message[language]}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Notification Channel Toggles & Encouragement Sender */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
              {t(language, 'notificationPrefs')}
            </h2>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-slate-700">{t(language, 'prefQuiz')}</span>
              <input
                type="checkbox"
                checked={settings.instantQuizAlerts}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, instantQuizAlerts: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-600"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-slate-700">{t(language, 'prefLowScore')}</span>
              <input
                type="checkbox"
                checked={settings.lowScoreAlerts}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, lowScoreAlerts: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-600"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-slate-700">{t(language, 'prefBreak')}</span>
              <input
                type="checkbox"
                checked={settings.breakReminders}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, breakReminders: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-600"
              />
            </label>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-sm text-slate-700">{t(language, 'prefBrowser')}</span>
              <button
                type="button"
                onClick={() => void handleRequestPush()}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.browserPushEnabled
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {settings.browserPushEnabled
                  ? t(language, 'pushGranted')
                  : t(language, 'enablePush')}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSendNote}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 no-print"
          >
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-500" />
              <h2 className="text-base font-bold text-slate-900">
                {t(language, 'sendEncouragementTitle')}
              </h2>
            </div>

            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t(language, 'encouragementPlaceholder')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
            />

            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-semibold text-slate-600">
                {t(language, 'bonusStarsLabel')}
              </label>
              <select
                value={bonusGems}
                onChange={(e) => setBonusGems(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono font-semibold text-slate-800"
              >
                <option value={5}>+5</option>
                <option value={10}>+10</option>
                <option value={15}>+15</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{t(language, 'sendEncouragementBtn')}</span>
            </button>

            {sentToast && (
              <p className="text-xs font-semibold text-emerald-700 text-center">
                ✓ {t(language, 'parentNoteTitle')}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Detailed Developmental Report */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">
            {t(language, 'detailedReport')} · {studentName}
          </h2>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            {completedCount} / {allNodes.length} {t(language, 'completedLabel')} · {totalMinutes}{' '}
            {t(language, 'minutesShort')}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strengths */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800">
              <TrendingUp className="w-5 h-5" />
              <h3 className="text-sm font-bold">{t(language, 'strengthsTitle')}</h3>
            </div>
            {strengths.length === 0 ? (
              <p className="text-xs text-slate-600">—</p>
            ) : (
              <ul className="space-y-2 text-sm text-slate-800">
                {strengths.map((s) => (
                  <li key={s.subject.id} className="flex items-center justify-between">
                    <span>{s.subject.name[language]}</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      %{s.avgScore} ({s.completed}/{s.total})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Areas Needing Support */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-bold">{t(language, 'needsSupportTitle')}</h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-800">
              {needsSupport.map((s) => (
                <li key={s.subject.id} className="flex items-center justify-between">
                  <span>{s.subject.name[language]}</span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-amber-800">
                    {s.completed}/{s.total} · {s.avgScore > 0 ? `%${s.avgScore}` : t(language, 'inProgressLabel')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
