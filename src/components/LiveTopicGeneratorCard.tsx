import React, { useEffect, useState } from 'react';
import { BookPlus, Loader2, RefreshCw, Sparkles, WifiOff } from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { t } from '../i18n/translations';
import type { Language, LocalizedText, PathNode, SubjectId } from '../types';

interface SuggestedTopic {
  id: string;
  subjectId: SubjectId;
  topic: LocalizedText;
}

interface LiveTopicGeneratorCardProps {
  language: Language;
  selectedSubject: SubjectId;
  isOnline: boolean;
  lastSyncedAt: string;
  allowAssignHomework?: boolean;
  existingUnitCount: number;
  onTopicGenerated: (node: PathNode, alsoAssignHomework?: boolean) => void;
  onSyncTimestamp: (iso: string) => void;
}

export const LiveTopicGeneratorCard: React.FC<LiveTopicGeneratorCardProps> = ({
  language,
  selectedSubject,
  isOnline,
  lastSyncedAt,
  allowAssignHomework = false,
  existingUnitCount,
  onTopicGenerated,
  onSyncTimestamp,
}) => {
  const [subjectId, setSubjectId] = useState<SubjectId>(selectedSubject);
  const [topicTitle, setTopicTitle] = useState('');
  const [questionCount, setQuestionCount] = useState(4);
  const [assignAsHw, setAssignAsHw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [suggestedTopics, setSuggestedTopics] = useState<SuggestedTopic[]>([]);

  useEffect(() => {
    setSubjectId(selectedSubject);
  }, [selectedSubject]);

  const fetchSuggestions = async () => {
    if (!isOnline) return;
    setSyncing(true);
    try {
      const res = await fetch('/api/curriculum/sync');
      if (res.ok) {
        const data = (await res.json()) as {
          syncedAt: string;
          suggestedTopics: SuggestedTopic[];
        };
        setSuggestedTopics(data.suggestedTopics || []);
        if (data.syncedAt) onSyncTimestamp(data.syncedAt);
      }
    } catch {
      // Keep UI quiet if offline
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    void fetchSuggestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnline || !topicTitle.trim() || loading) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/topics/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId,
          topicTitle: topicTitle.trim(),
          questionCount,
          unitNumber: existingUnitCount + 1,
        }),
      });
      const data = (await res.json()) as {
        node?: PathNode;
        syncedAt?: string;
        error?: string;
      };
      if (!res.ok || !data.node) {
        setErrorMsg(data.error || 'Soru üretimi sırasında bir hata oluştu.');
        return;
      }
      if (data.syncedAt) onSyncTimestamp(data.syncedAt);
      onTopicGenerated(data.node, allowAssignHomework ? assignAsHw : false);
      setTopicTitle('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bağlantı hatası');
    } finally {
      setLoading(false);
    }
  };

  const subjectSuggestions = suggestedTopics.filter((s) => s.subjectId === subjectId);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <BookPlus className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {t(language, 'liveTopicBoxTitle')}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              {t(language, 'liveTopicBoxDesc')}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!isOnline || syncing}
          onClick={() => void fetchSuggestions()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 min-h-[44px] text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{t(language, 'syncCurriculumBtn')}</span>
        </button>
      </div>

      {!isOnline && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-center gap-2.5 text-xs font-medium text-amber-900">
          <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{t(language, 'offlineGenerateWarning')}</span>
        </div>
      )}

      <form onSubmit={handleGenerate} className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <select
              aria-label={t(language, 'hwSubjectLabel')}
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value as SubjectId)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:outline-none focus:border-blue-600"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name[language]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6">
            <input
              type="text"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder={t(language, 'liveTopicInputPlaceholder')}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label={t(language, 'questionCountLabel')}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono font-semibold text-slate-800 focus:outline-none focus:border-blue-600"
            >
              <option value={3}>3 {t(language, 'questionCountLabel')}</option>
              <option value={4}>4 {t(language, 'questionCountLabel')}</option>
              <option value={5}>5 {t(language, 'questionCountLabel')}</option>
              <option value={6}>6 {t(language, 'questionCountLabel')}</option>
            </select>
          </div>
        </div>

        {/* Suggested classroom topics */}
        {subjectSuggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">
              {t(language, 'suggestedTopicsLabel')}:
            </span>
            {subjectSuggestions.map((sug) => (
              <button
                key={sug.id}
                type="button"
                onClick={() => setTopicTitle(sug.topic[language])}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 transition-colors cursor-pointer"
              >
                {sug.topic[language]}
              </button>
            ))}
          </div>
        )}

        {allowAssignHomework && (
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={assignAsHw}
              onChange={(e) => setAssignAsHw(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span>{t(language, 'assignGeneratedHw')}</span>
          </label>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {t(language, 'lastSyncedLabel')}:{' '}
            {new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>

          <button
            type="submit"
            disabled={!isOnline || !topicTitle.trim() || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 min-h-[44px] text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t(language, 'liveTopicGenerating')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t(language, 'liveTopicGenerateBtn')}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
