import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { t } from '../i18n/translations';
import type {
  ClassStudent,
  HomeworkAssignment,
  Language,
  NodeProgress,
  PathNode,
  SubjectId,
} from '../types';
import { useAuth } from '../contexts/AuthContext';
import { getTeacherSprite, TEACHER_CHARACTERS } from '../utils/roleDefaults';
import { LiveTopicGeneratorCard } from './LiveTopicGeneratorCard';
import { TeacherClassManager } from './TeacherClassManager';

interface TeacherPanelViewProps {
  language: Language;
  allNodes: PathNode[];
  classRoster: ClassStudent[];
  homework: HomeworkAssignment[];
  studentName: string;
  xp: number;
  streak: number;
  nodeProgress: Record<string, NodeProgress>;
  isOnline: boolean;
  lastSyncedAt: string;
  onAddHomework: (hw: Omit<HomeworkAssignment, 'id' | 'completedByStudent' | 'createdAt'>) => void;
  onDeleteHomework: (id: string) => void;
  onAddLiveNode: (node: PathNode, alsoAssignHomework?: boolean) => void;
  onSyncTimestamp: (iso: string) => void;
}

export const TeacherPanelView: React.FC<TeacherPanelViewProps> = ({
  language,
  allNodes,
  classRoster,
  homework,
  studentName,
  xp,
  streak,
  nodeProgress,
  isOnline,
  lastSyncedAt,
  onAddHomework,
  onDeleteHomework,
  onAddLiveNode,
  onSyncTimestamp,
}) => {
  const { profile, updateOwnCharacter } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [hwFilter, setHwFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const activeTeacherChar = profile?.teacherCharacter === 'male' ? 'male' : 'female';

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<SubjectId>('math');
  const subjectNodes = allNodes.filter((n) => n.subjectId === subjectId);
  const [nodeId, setNodeId] = useState(subjectNodes[0]?.id ?? 'math-1');
  const [targetStudentId, setTargetStudentId] = useState<'all' | string>('all');
  const [dueDate, setDueDate] = useState('2026-11-30');
  const [minScore, setMinScore] = useState(75);

  const completedNodesCount = Object.values(nodeProgress).filter((p) => p.completed).length;
  const studentScores = Object.values(nodeProgress).map((p) => p.bestScore);
  const liveStudentAvg =
    studentScores.length > 0
      ? Math.round(studentScores.reduce((a, b) => a + b, 0) / studentScores.length)
      : 90;

  const syncedRoster = classRoster.map((s) =>
    s.name === studentName
      ? {
          ...s,
          xp,
          streak,
          completedNodes: completedNodesCount,
          avgAccuracy: liveStudentAvg,
        }
      : s
  );

  const filteredRoster = syncedRoster.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredHomework = homework.filter((hw) => {
    if (hwFilter === 'pending') return !hw.completedByStudent;
    if (hwFilter === 'completed') return hw.completedByStudent;
    return true;
  });

  const classAvg = Math.round(
    syncedRoster.reduce((sum, s) => sum + s.avgAccuracy, 0) / syncedRoster.length
  );

  const handleSubjectChange = (nextSubject: SubjectId) => {
    setSubjectId(nextSubject);
    const first = allNodes.find((n) => n.subjectId === nextSubject);
    if (first) setNodeId(first.id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenNode = allNodes.find((n) => n.id === nodeId);
    const finalTitle = title.trim() || (chosenNode ? chosenNode.title[language] : '4. Sınıf Ödev');
    onAddHomework({
      title: finalTitle,
      subjectId,
      nodeId,
      dueDate,
      targetStudentId,
      minScore,
    });
    setTitle('');
  };

  return (
    <div className="space-y-8">
      {/* Header & KPI Strip */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-blue-200 bg-gradient-to-b from-white to-blue-50 p-1 shrink-0 flex items-end justify-center overflow-hidden shadow-xs">
              <img
                src={getTeacherSprite(activeTeacherChar)}
                alt={profile?.displayName || 'Öğretmen'}
                className="w-full h-full object-contain object-bottom"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">
                  {t(language, 'teacherTitle')}
                </h1>
                {profile?.schoolName && profile?.className && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{profile.schoolName} · {profile.className}</span>
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 mt-1">
                {t(language, 'teacherSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-slate-500">
              {language === 'en'
                ? 'Teacher Avatar'
                : language === 'de'
                  ? 'Lehrer-Figur'
                  : 'Öğretmen Karakteri'}
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
              {TEACHER_CHARACTERS.map((tc) => {
                const active = activeTeacherChar === tc.id;
                return (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => void updateOwnCharacter({ teacherCharacter: tc.id })}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-blue-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <img
                      src={tc.sprite}
                      alt={tc.label[language]}
                      className="w-5 h-5 object-contain object-bottom"
                    />
                    <span>{tc.id === 'female' ? (language === 'en' ? 'Female' : language === 'de' ? 'Lehrerin' : 'Kadın') : (language === 'en' ? 'Male' : language === 'de' ? 'Lehrer' : 'Erkek')}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <p className="text-xs text-slate-500">{t(language, 'classAvgAccuracy')}</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
              %{classAvg}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <p className="text-xs text-slate-500">{t(language, 'activeStudents')}</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {syncedRoster.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <p className="text-xs text-slate-500">{t(language, 'assignedTasks')}</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
              {homework.length}
            </p>
          </div>
        </div>
      </section>

      {/* Scoped Class Management: Students & Parents */}
      <TeacherClassManager language={language} />

      {/* Teacher Live Topic & Question Generator */}
      <LiveTopicGeneratorCard
        language={language}
        selectedSubject={subjectId}
        isOnline={isOnline}
        lastSyncedAt={lastSyncedAt}
        allowAssignHomework={true}
        existingUnitCount={subjectNodes.length}
        onTopicGenerated={(node, alsoAssign) => onAddLiveNode(node, alsoAssign)}
        onSyncTimestamp={onSyncTimestamp}
      />

      {/* Main Split: Assign Homework Form + Homework Tracking Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Plus className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              {t(language, 'createHomeworkTitle')}
            </h2>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="hw-title" className="block text-xs font-semibold text-slate-700">
              {t(language, 'hwTitleLabel')}
            </label>
            <input
              id="hw-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t(language, 'hwTitlePlaceholder')}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="hw-subj" className="block text-xs font-semibold text-slate-700">
                {t(language, 'hwSubjectLabel')}
              </label>
              <select
                id="hw-subj"
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value as SubjectId)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name[language]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="hw-node" className="block text-xs font-semibold text-slate-700">
                {t(language, 'hwNodeLabel')}
              </label>
              <select
                id="hw-node"
                value={nodeId}
                onChange={(e) => setNodeId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {subjectNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.unitNumber}. {n.title[language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="hw-target" className="block text-xs font-semibold text-slate-700">
                {t(language, 'hwTargetLabel')}
              </label>
              <select
                id="hw-target"
                value={targetStudentId}
                onChange={(e) => setTargetStudentId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              >
                <option value="all">{t(language, 'allClass')}</option>
                {syncedRoster.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="hw-due" className="block text-xs font-semibold text-slate-700">
                {t(language, 'hwDueLabel')}
              </label>
              <input
                id="hw-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <label htmlFor="hw-min">{t(language, 'hwMinScoreLabel')}</label>
              <span className="font-mono tabular-nums text-blue-700">%{minScore}</span>
            </div>
            <input
              id="hw-min"
              type="range"
              min={50}
              max={100}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-full h-8 accent-blue-600 cursor-pointer"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            {t(language, 'assignHomeworkBtn')}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                {t(language, 'homeworkTrackingTitle')}
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'pending', 'completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setHwFilter(tab)}
                  className={`min-h-[38px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    hwFilter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'all'
                    ? t(language, 'allFilter')
                    : tab === 'pending'
                      ? t(language, 'inProgressLabel')
                      : t(language, 'completedLabel')}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredHomework.map((hw) => {
              const subj = SUBJECTS.find((s) => s.id === hw.subjectId);
              return (
                <div
                  key={hw.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {subj?.name[language]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {t(language, 'dueLabel')}: {hw.dueDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {t(language, 'minScoreLabel')}: %{hw.minScore}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                      {hw.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {hw.completedByStudent ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {t(language, 'completedLabel')} (%{hw.studentScore ?? hw.minScore})
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <Clock className="w-4 h-4" />
                        <span>{t(language, 'inProgressLabel')}</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteHomework(hw.id)}
                      aria-label="Delete homework"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Class Roster Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-bold text-slate-900">
              {t(language, 'rosterTitle')}
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(language, 'studentCol')}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-4">{t(language, 'studentCol')}</th>
                <th className="py-2.5 px-4 text-right">{t(language, 'completedCol')}</th>
                <th className="py-2.5 px-4 text-right">{t(language, 'accuracyCol')}</th>
                <th className="py-2.5 px-4 text-right">{t(language, 'streakCol')}</th>
                <th className="py-2.5 pl-4">{t(language, 'focusAreaCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRoster.map((stu) => (
                <tr key={stu.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900">{stu.name}</p>
                    <p className="text-xs text-slate-400">{stu.lastActive}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {stu.completedNodes} / {allNodes.length}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    <span
                      className={`font-semibold ${
                        stu.avgAccuracy >= 85
                          ? 'text-emerald-700'
                          : stu.avgAccuracy >= 70
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      %{stu.avgAccuracy}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {stu.streak} {t(language, 'daysUnit')}
                  </td>
                  <td className="py-3 pl-4 text-xs text-slate-600">
                    {stu.weakTopic[language]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
