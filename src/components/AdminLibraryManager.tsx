import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { PATH_NODES, SUBJECTS } from '../data/curriculum';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  GradeLevel,
  Language,
  LessonCard,
  LibraryTopicRecord,
  LocalizedText,
  PathNode,
  QuizQuestion,
  SubjectId,
} from '../types';
import { PRIMARY_GRADES } from '../utils/schoolDirectory';

interface AdminLibraryManagerProps {
  language: Language;
  onLibraryChanged?: () => void;
}

function makeLoc(tr: string, en?: string, de?: string): LocalizedText {
  const cleanTr = tr.trim() || '—';
  return {
    tr: cleanTr,
    en: (en ?? '').trim() || cleanTr,
    de: (de ?? '').trim() || cleanTr,
  };
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || `lib-${Date.now()}`;
}

export const AdminLibraryManager: React.FC<AdminLibraryManagerProps> = ({
  language,
  onLibraryChanged,
}) => {
  const { user } = useAuth();
  const [topics, setTopics] = useState<LibraryTopicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [searchText, setSearchText] = useState('');

  // Create panels ('none' | 'manual' | 'ai')
  const [creatorMode, setCreatorMode] = useState<'none' | 'manual' | 'ai'>('none');

  // Manual topic form
  const [mGrade, setMGrade] = useState<GradeLevel>(4);
  const [mSubject, setMSubject] = useState<SubjectId>('math');
  const [mTitleTr, setMTitleTr] = useState('');
  const [mSubtitleTr, setMSubtitleTr] = useState('');
  const [mUnitNumber, setMUnitNumber] = useState(1);
  const [mStatus, setMStatus] = useState<'published' | 'draft'>('published');
  const [mCardTitle, setMCardTitle] = useState('');
  const [mCardSummary, setMCardSummary] = useState('');
  const [mCardExample, setMCardExample] = useState('');
  const [mCardTip, setMCardTip] = useState('');

  // AI topic generator form
  const [aiGrade, setAiGrade] = useState<GradeLevel>(4);
  const [aiSubject, setAiSubject] = useState<SubjectId>('math');
  const [aiTopicTitle, setAiTopicTitle] = useState('');
  const [aiQCount, setAiQCount] = useState(4);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Expanded topic editor
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Inside expanded topic: manual new question form
  const [qPrompt, setQPrompt] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState('');

  // Inside expanded topic: manual new card form
  const [showNewCardForm, setShowNewCardForm] = useState(false);
  const [ncTitle, setNcTitle] = useState('');
  const [ncSummary, setNcSummary] = useState('');
  const [ncExample, setNcExample] = useState('');
  const [ncTip, setNcTip] = useState('');

  // Inside expanded topic: AI append questions form
  const [appendCount, setAppendCount] = useState(3);
  const [appendHint, setAppendHint] = useState('');
  const [appendingAi, setAppendingAi] = useState(false);

  const tx = useCallback(
    (tr: string, en: string, de: string) =>
      language === 'en' ? en : language === 'de' ? de : tr,
    [language]
  );

  const fetchTopics = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'libraryTopics'), limit(150)));
      const list: LibraryTopicRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const g = Number(d.gradeLevel);
        const safeGrade: GradeLevel = g === 1 || g === 2 || g === 3 || g === 4 ? g : 4;
        const safeSubject = (
          SUBJECTS.some((s) => s.id === d.subjectId) ? d.subjectId : 'math'
        ) as SubjectId;
        list.push({
          id: String(d.id ?? docSnap.id),
          gradeLevel: safeGrade,
          subjectId: safeSubject,
          unitNumber: Number(d.unitNumber ?? 1),
          type:
            d.type === 'practice' || d.type === 'review' || d.type === 'boss'
              ? d.type
              : 'lesson',
          source: d.source === 'ai' || d.source === 'builtin' ? d.source : 'manual',
          status: d.status === 'draft' ? 'draft' : 'published',
          isLiveTopic: Boolean(d.isLiveTopic),
          title: (d.title as LocalizedText) ?? makeLoc('Konu'),
          subtitle: (d.subtitle as LocalizedText) ?? makeLoc('—'),
          xpReward: Number(d.xpReward ?? 50),
          gemReward: Number(d.gemReward ?? 10),
          estimatedMinutes: Number(d.estimatedMinutes ?? 5),
          lessonCards: Array.isArray(d.lessonCards) ? (d.lessonCards as LessonCard[]) : [],
          questions: Array.isArray(d.questions) ? (d.questions as QuizQuestion[]) : [],
          createdBy: String(d.createdBy ?? ''),
        });
      });
      list.sort(
        (a, b) =>
          a.gradeLevel - b.gradeLevel ||
          a.subjectId.localeCompare(b.subjectId) ||
          a.unitNumber - b.unitNumber
      );
      setTopics(list);
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Kütüphane konuları yüklenemedi.', 'Could not load library topics.', 'Bibliothek konnte nicht geladen werden.'),
      });
      try {
        handleFirestoreError(error, OperationType.LIST, 'libraryTopics');
      } catch {
        // logged
      }
    } finally {
      setLoading(false);
    }
  }, [tx]);

  useEffect(() => {
    void fetchTopics();
  }, [fetchTopics]);

  const persistTopic = async (record: LibraryTopicRecord, isNew: boolean) => {
    if (!user) return;
    const safeId = sanitizeId(record.id);
    const payload = {
      id: safeId,
      gradeLevel: record.gradeLevel,
      subjectId: record.subjectId,
      unitNumber: Math.max(1, Math.min(200, Math.round(record.unitNumber))),
      type: record.type,
      source: record.source,
      status: record.status,
      isLiveTopic: Boolean(record.isLiveTopic),
      title: makeLoc(record.title.tr.slice(0, 160), record.title.en.slice(0, 160), record.title.de.slice(0, 160)),
      subtitle: makeLoc(record.subtitle.tr.slice(0, 300), record.subtitle.en.slice(0, 300), record.subtitle.de.slice(0, 300)),
      xpReward: Math.max(0, Math.min(500, Math.round(record.xpReward))),
      gemReward: Math.max(0, Math.min(200, Math.round(record.gemReward))),
      estimatedMinutes: Math.max(1, Math.min(60, Math.round(record.estimatedMinutes))),
      lessonCards: record.lessonCards.slice(0, 10),
      questions: record.questions.slice(0, 50),
      createdBy: isNew ? user.uid : record.createdBy || user.uid,
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
    };

    if (isNew) {
      await setDoc(doc(db, 'libraryTopics', safeId), payload);
    } else {
      await setDoc(doc(db, 'libraryTopics', safeId), payload, { merge: true });
    }
    onLibraryChanged?.();
  };

  const handleCreateManualTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (mTitleTr.trim().length < 2) {
      setFeedback({
        kind: 'err',
        text: tx('Konu başlığı en az 2 karakter olmalıdır.', 'Topic title must be at least 2 characters.', 'Titel zu kurz.'),
      });
      return;
    }

    const nowId = Date.now();
    const cards: LessonCard[] =
      mCardTitle.trim() || mCardSummary.trim()
        ? [
            {
              id: `card-${nowId}`,
              title: makeLoc(mCardTitle.trim() || mTitleTr.trim()),
              summary: makeLoc(mCardSummary.trim() || mSubtitleTr.trim() || 'Özet'),
              example: makeLoc(mCardExample.trim() || '—'),
              tip: makeLoc(mCardTip.trim() || '—'),
            },
          ]
        : [];

    const record: LibraryTopicRecord = {
      id: `lib-g${mGrade}-${mSubject}-${nowId}`,
      gradeLevel: mGrade,
      subjectId: mSubject,
      unitNumber: mUnitNumber,
      type: 'lesson',
      source: 'manual',
      status: mStatus,
      isLiveTopic: true,
      title: makeLoc(mTitleTr.trim()),
      subtitle: makeLoc(mSubtitleTr.trim() || `${mGrade}. Sınıf konu anlatımı ve soruları`),
      xpReward: 60,
      gemReward: 15,
      estimatedMinutes: 6,
      lessonCards: cards,
      questions: [],
      createdBy: user.uid,
    };

    setBusyId('create-manual');
    setFeedback(null);
    try {
      await persistTopic(record, true);
      setMTitleTr('');
      setMSubtitleTr('');
      setMCardTitle('');
      setMCardSummary('');
      setMCardExample('');
      setMCardTip('');
      setCreatorMode('none');
      await fetchTopics();
      setExpandedId(record.id);
      setFeedback({
        kind: 'ok',
        text: tx(
          `"${record.title.tr}" konusu kütüphaneye eklendi. Şimdi aşağıdan soru ekleyebilir veya AI ile soru üretebilirsiniz.`,
          `"${record.title.en}" added. You can now add questions manually or via AI.`,
          `"${record.title.de}" hinzugefügt.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Konu kaydedilemedi.', 'Could not save topic.', 'Speichern fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.CREATE, `libraryTopics/${record.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerateAiTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || aiTopicTitle.trim().length < 2) return;
    setAiGenerating(true);
    setFeedback(null);
    try {
      const sameGroupCount = topics.filter(
        (t) => t.gradeLevel === aiGrade && t.subjectId === aiSubject
      ).length;
      const res = await fetch('/api/library/generate-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeLevel: aiGrade,
          subjectId: aiSubject,
          topicTitle: aiTopicTitle.trim(),
          questionCount: aiQCount,
          unitNumber: sameGroupCount + 1,
        }),
      });
      const rawText = await res.text();
      let data: { topic?: LibraryTopicRecord; error?: string } = {};
      try {
        data = JSON.parse(rawText) as { topic?: LibraryTopicRecord; error?: string };
      } catch {
        setFeedback({
          kind: 'err',
          text:
            res.status === 504 || res.status === 502 || res.status === 503
              ? tx(
                  'Sunucu yanıt süresi aşıldı. Daha az soru sayısı (ör. 4–5) ile tekrar deneyin.',
                  'Request timed out. Please try again with fewer questions (e.g. 4–5).',
                  'Zeitüberschreitung. Bitte mit weniger Fragen erneut versuchen.'
                )
              : tx(
                  'Sunucudan geçerli JSON yanıtı alınamadı. Lütfen birkaç saniye sonra tekrar deneyin.',
                  'Did not receive a valid JSON response from the server. Please retry.',
                  'Ungültige Serverantwort. Bitte erneut versuchen.'
                ),
        });
        return;
      }
      if (!res.ok || !data.topic) {
        setFeedback({
          kind: 'err',
          text: data.error || tx('AI konu üretemedi.', 'AI failed to generate topic.', 'KI-Generierung fehlgeschlagen.'),
        });
        return;
      }

      const fullRecord: LibraryTopicRecord = {
        ...data.topic,
        gradeLevel: aiGrade,
        subjectId: aiSubject,
        source: 'ai',
        status: 'published',
        isLiveTopic: true,
        createdBy: user.uid,
      };
      await persistTopic(fullRecord, true);
      setAiTopicTitle('');
      setCreatorMode('none');
      await fetchTopics();
      setExpandedId(fullRecord.id);
      setFeedback({
        kind: 'ok',
        text: tx(
          `AI ile "${fullRecord.title.tr}" (${fullRecord.gradeLevel}. Sınıf · ${fullRecord.questions.length} soru) oluşturuldu ve kaydedildi.`,
          `AI generated "${fullRecord.title.en}" (${fullRecord.questions.length} questions) and saved to library.`,
          `KI-Thema "${fullRecord.title.de}" erstellt und gespeichert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: error instanceof Error ? error.message : tx('Bağlantı hatası.', 'Connection error.', 'Verbindungsfehler.'),
      });
    } finally {
      setAiGenerating(false);
    }
  };

  const handleImportBuiltinTopic = async (node: PathNode) => {
    if (!user) return;
    const importId = sanitizeId(`builtin-${node.id}`);
    setBusyId(node.id);
    setFeedback(null);
    try {
      const record: LibraryTopicRecord = {
        ...node,
        id: importId,
        gradeLevel: 4,
        source: 'builtin',
        status: 'published',
        isLiveTopic: false,
        createdBy: user.uid,
      };
      await persistTopic(record, true);
      await fetchTopics();
      setExpandedId(importId);
      setFeedback({
        kind: 'ok',
        text: tx(
          `"${node.title.tr}" kütüphaneye kopyalandı. Artık düzenleyebilir ve yeni soru ekleyebilirsiniz.`,
          `"${node.title.en}" copied to library for editing.`,
          `"${node.title.de}" in die Bibliothek kopiert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Kopyalama başarısız oldu.', 'Copy failed.', 'Kopieren fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.CREATE, `libraryTopics/${importId}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (topic: LibraryTopicRecord) => {
    setBusyId(topic.id);
    setFeedback(null);
    const nextStatus: LibraryTopicRecord['status'] =
      topic.status === 'published' ? 'draft' : 'published';
    try {
      await persistTopic({ ...topic, status: nextStatus }, false);
      setTopics((prev) =>
        prev.map((t) => (t.id === topic.id ? { ...t, status: nextStatus } : t))
      );
      setFeedback({
        kind: 'ok',
        text: tx(
          `"${topic.title.tr}" durumu: ${nextStatus === 'published' ? 'Yayında' : 'Taslak'}.`,
          `"${topic.title.en}" is now ${nextStatus}.`,
          `Status geändert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Durum güncellenemedi.', 'Status update failed.', 'Fehler.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `libraryTopics/${topic.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTopic = async (topic: LibraryTopicRecord) => {
    setBusyId(topic.id);
    setFeedback(null);
    try {
      await deleteDoc(doc(db, 'libraryTopics', topic.id));
      setConfirmDeleteId(null);
      if (expandedId === topic.id) setExpandedId(null);
      setTopics((prev) => prev.filter((t) => t.id !== topic.id));
      onLibraryChanged?.();
      setFeedback({
        kind: 'ok',
        text: tx(`"${topic.title.tr}" silindi.`, `"${topic.title.en}" deleted.`, `Gelöscht.`),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Konu silinemedi.', 'Delete failed.', 'Löschen fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.DELETE, `libraryTopics/${topic.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAddManualQuestion = async (topic: LibraryTopicRecord) => {
    const opts = [qOpt0.trim(), qOpt1.trim(), qOpt2.trim(), qOpt3.trim()];
    if (!qPrompt.trim() || opts.some((o) => !o)) {
      setFeedback({
        kind: 'err',
        text: tx('Soru metni ve 4 şık eksiksiz doldurulmalıdır.', 'Enter question prompt and all 4 options.', 'Bitte Frage und 4 Antworten ausfüllen.'),
      });
      return;
    }
    const newQ: QuizQuestion = {
      id: `q-${Date.now()}`,
      prompt: makeLoc(qPrompt),
      options: [makeLoc(opts[0]), makeLoc(opts[1]), makeLoc(opts[2]), makeLoc(opts[3])],
      correctIndex: qCorrect,
      explanation: makeLoc(qExplanation || 'Doğru cevabı buldun, tebrikler!'),
    };
    const nextTopic: LibraryTopicRecord = {
      ...topic,
      questions: [...topic.questions, newQ],
    };
    setBusyId(topic.id);
    setFeedback(null);
    try {
      await persistTopic(nextTopic, false);
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? nextTopic : t)));
      setQPrompt('');
      setQOpt0('');
      setQOpt1('');
      setQOpt2('');
      setQOpt3('');
      setQCorrect(0);
      setQExplanation('');
      setFeedback({
        kind: 'ok',
        text: tx('Yeni soru konuya eklendi.', 'Question added to topic.', 'Frage hinzugefügt.'),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Soru eklenemedi.', 'Failed to add question.', 'Fehler.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `libraryTopics/${topic.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAppendAiQuestions = async (topic: LibraryTopicRecord) => {
    setAppendingAi(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/library/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeLevel: topic.gradeLevel,
          subjectId: topic.subjectId,
          topicTitle: topic.title.tr,
          questionCount: appendCount,
          focusHint: appendHint.trim(),
        }),
      });
      const rawText = await res.text();
      let data: { questions?: QuizQuestion[]; error?: string } = {};
      try {
        data = JSON.parse(rawText) as { questions?: QuizQuestion[]; error?: string };
      } catch {
        setFeedback({
          kind: 'err',
          text:
            res.status === 504 || res.status === 502 || res.status === 503
              ? tx(
                  'Sunucu yanıt süresi aşıldı. Daha az soru sayısı ile tekrar deneyin.',
                  'Request timed out. Please try again with fewer questions.',
                  'Zeitüberschreitung. Bitte erneut versuchen.'
                )
              : tx(
                  'Sunucudan geçerli JSON yanıtı alınamadı. Lütfen tekrar deneyin.',
                  'Invalid server response. Please retry.',
                  'Ungültige Serverantwort.'
                ),
        });
        return;
      }
      if (!res.ok || !data.questions?.length) {
        setFeedback({
          kind: 'err',
          text: data.error || tx('AI soru üretemedi.', 'AI could not generate questions.', 'KI-Fehler.'),
        });
        return;
      }

      const nextTopic: LibraryTopicRecord = {
        ...topic,
        questions: [...topic.questions, ...data.questions],
      };
      await persistTopic(nextTopic, false);
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? nextTopic : t)));
      setAppendHint('');
      setFeedback({
        kind: 'ok',
        text: tx(
          `AI ile ${data.questions.length} yeni soru üretilip "${topic.title.tr}" konusuna eklendi.`,
          `AI added ${data.questions.length} new question(s) to "${topic.title.en}".`,
          `${data.questions.length} KI-Fragen hinzugefügt.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: error instanceof Error ? error.message : tx('Bağlantı hatası.', 'Connection error.', 'Fehler.'),
      });
    } finally {
      setAppendingAi(false);
    }
  };

  const handleDeleteQuestion = async (topic: LibraryTopicRecord, questionId: string) => {
    const nextTopic: LibraryTopicRecord = {
      ...topic,
      questions: topic.questions.filter((q) => q.id !== questionId),
    };
    setBusyId(topic.id);
    try {
      await persistTopic(nextTopic, false);
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? nextTopic : t)));
      setFeedback({
        kind: 'ok',
        text: tx('Soru silindi.', 'Question deleted.', 'Frage gelöscht.'),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Soru silinemedi.', 'Could not delete question.', 'Fehler.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `libraryTopics/${topic.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAddLessonCard = async (topic: LibraryTopicRecord) => {
    if (!ncTitle.trim() || !ncSummary.trim()) {
      setFeedback({
        kind: 'err',
        text: tx('Kart başlığı ve özet zorunludur.', 'Card title and summary required.', 'Titel und Zusammenfassung nötig.'),
      });
      return;
    }
    const nextCard: LessonCard = {
      id: `card-${Date.now()}`,
      title: makeLoc(ncTitle),
      summary: makeLoc(ncSummary),
      example: makeLoc(ncExample || '—'),
      tip: makeLoc(ncTip || '—'),
    };
    const nextTopic: LibraryTopicRecord = {
      ...topic,
      lessonCards: [...topic.lessonCards, nextCard],
    };
    setBusyId(topic.id);
    try {
      await persistTopic(nextTopic, false);
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? nextTopic : t)));
      setNcTitle('');
      setNcSummary('');
      setNcExample('');
      setNcTip('');
      setShowNewCardForm(false);
      setFeedback({
        kind: 'ok',
        text: tx('Ders kartı eklendi.', 'Lesson card added.', 'Lernkarte hinzugefügt.'),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Kart eklenemedi.', 'Could not add card.', 'Fehler.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `libraryTopics/${topic.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCard = async (topic: LibraryTopicRecord, cardId: string) => {
    const nextTopic: LibraryTopicRecord = {
      ...topic,
      lessonCards: topic.lessonCards.filter((c) => c.id !== cardId),
    };
    setBusyId(topic.id);
    try {
      await persistTopic(nextTopic, false);
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? nextTopic : t)));
    } finally {
      setBusyId(null);
    }
  };

  const filteredTopics = useMemo(() => {
    const q = searchText.trim().toLocaleLowerCase('tr-TR');
    return topics.filter((t) => {
      if (gradeFilter !== 'all' && t.gradeLevel !== gradeFilter) return false;
      if (subjectFilter !== 'all' && t.subjectId !== subjectFilter) return false;
      if (!q) return true;
      return (
        t.title.tr.toLocaleLowerCase('tr-TR').includes(q) ||
        t.subtitle.tr.toLocaleLowerCase('tr-TR').includes(q) ||
        t.title.en.toLowerCase().includes(q)
      );
    });
  }, [topics, gradeFilter, subjectFilter, searchText]);

  const importedBuiltinIds = useMemo(() => new Set(topics.map((t) => t.id)), [topics]);

  const filteredBuiltins = useMemo(() => {
    if (gradeFilter !== 'all' && gradeFilter !== 4) return [];
    const q = searchText.trim().toLocaleLowerCase('tr-TR');
    return PATH_NODES.filter((node) => {
      if (importedBuiltinIds.has(sanitizeId(`builtin-${node.id}`))) return false;
      if (subjectFilter !== 'all' && node.subjectId !== subjectFilter) return false;
      if (!q) return true;
      return (
        node.title.tr.toLocaleLowerCase('tr-TR').includes(q) ||
        node.subtitle.tr.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [gradeFilter, subjectFilter, searchText, importedBuiltinIds]);

  const totalQuestions = useMemo(
    () => topics.reduce((sum, t) => sum + t.questions.length, 0),
    [topics]
  );

  return (
    <div className="space-y-5">
      {/* Header Bar & Quick Actions */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">
                {tx('Ders, Konu & Soru Kütüphanesi', 'Curriculum Topic & Question Library', 'Lernbibliothek')}
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              {tx(
                `1–4. sınıflar için konuları ve soruları yönetin, manuel veya AI ile yeni içerik oluşturun. (${topics.length} kütüphane konusu · ${totalQuestions} soru)`,
                `Manage topics and questions for Grades 1–4 manually or with AI. (${topics.length} topics · ${totalQuestions} questions)`,
                `Verwalte Themen und Fragen für Klasse 1–4 manuell oder per KI.`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCreatorMode(creatorMode === 'manual' ? 'none' : 'manual')}
              className={`min-h-[42px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                creatorMode === 'manual'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{tx('Yeni Konu Ekle', 'Add Topic', 'Neues Thema')}</span>
            </button>

            <button
              type="button"
              onClick={() => setCreatorMode(creatorMode === 'ai' ? 'none' : 'ai')}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                creatorMode === 'ai'
                  ? 'bg-violet-700 text-white'
                  : 'bg-violet-600 text-white hover:bg-violet-700'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{tx('AI ile Konu & Soru Üret', 'Generate with AI', 'Mit KI erstellen')}</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchTopics()}
              className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
              title={tx('Yenile', 'Refresh', 'Aktualisieren')}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Grade 1-4 Tabs + Subject & Search */}
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', ...PRIMARY_GRADES] as const).map((g) => {
              const active = gradeFilter === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {g === 'all' ? tx('Tüm Sınıflar', 'All Grades', 'Alle') : tx(`${g}. Sınıf`, `Grade ${g}`, `${g}. Klasse`)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              aria-label={tx('Ders filtresi', 'Filter by subject', 'Fach filtern')}
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as 'all' | SubjectId)}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600"
            >
              <option value="all">{tx('Tüm Dersler', 'All Subjects', 'Alle Fächer')}</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name[language]}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={tx('Konu ara...', 'Search topic...', 'Thema suchen...')}
                className="min-h-[40px] w-full sm:w-52 rounded-xl border border-slate-200 pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            feedback.kind === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Manual Topic Creator */}
      {creatorMode === 'manual' && (
        <form
          onSubmit={handleCreateManualTopic}
          className="rounded-2xl border border-slate-300 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">
              {tx('Manuel Yeni Konu Oluştur', 'Create Topic Manually', 'Manuelles Thema erstellen')}
            </h3>
            <button
              type="button"
              onClick={() => setCreatorMode('none')}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Sınıf', 'Grade', 'Klasse')}</label>
              <select
                value={mGrade}
                onChange={(e) => setMGrade(Number(e.target.value) as GradeLevel)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {PRIMARY_GRADES.map((g) => (
                  <option key={g} value={g}>{g}. Sınıf</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Ders', 'Subject', 'Fach')}</label>
              <select
                value={mSubject}
                onChange={(e) => setMSubject(e.target.value as SubjectId)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.name[language]}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Ünite No', 'Unit #', 'Einheit')}</label>
              <input
                type="number"
                min={1}
                max={200}
                value={mUnitNumber}
                onChange={(e) => setMUnitNumber(Number(e.target.value))}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Durum', 'Status', 'Status')}</label>
              <select
                value={mStatus}
                onChange={(e) => setMStatus(e.target.value as 'published' | 'draft')}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="published">{tx('Yayında', 'Published', 'Veröffentlicht')}</option>
                <option value="draft">{tx('Taslak', 'Draft', 'Entwurf')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Konu Başlığı', 'Topic Title', 'Thementitel')}</label>
              <input
                type="text"
                required
                value={mTitleTr}
                onChange={(e) => setMTitleTr(e.target.value)}
                placeholder={tx('Örn: Toplama İşleminde Elde', 'e.g. Carrying in Addition', 'Titel')}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Kısa Açıklama', 'Short Subtitle', 'Untertitel')}</label>
              <input
                type="text"
                value={mSubtitleTr}
                onChange={(e) => setMSubtitleTr(e.target.value)}
                placeholder={tx('İki basamaklı sayılarda pratik', 'Short description', 'Kurzbeschreibung')}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <p className="text-xs font-bold text-slate-700">
              {tx('İlk Ders Kartı (İsteğe Bağlı)', 'First Lesson Card (Optional)', 'Erste Lernkarte (Optional)')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={mCardTitle}
                onChange={(e) => setMCardTitle(e.target.value)}
                placeholder={tx('Kart başlığı', 'Card title', 'Kartentitel')}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
              <input
                type="text"
                value={mCardSummary}
                onChange={(e) => setMCardSummary(e.target.value)}
                placeholder={tx('Kısa özet', 'Short summary', 'Zusammenfassung')}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
              <input
                type="text"
                value={mCardExample}
                onChange={(e) => setMCardExample(e.target.value)}
                placeholder={tx('Örnek çözüm', 'Example', 'Beispiel')}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
              <input
                type="text"
                value={mCardTip}
                onChange={(e) => setMCardTip(e.target.value)}
                placeholder={tx('İpucu', 'Tip', 'Tipp')}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busyId === 'create-manual'}
            className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Check className="w-4 h-4" />
            <span>{tx('Konuyu Kütüphaneye Kaydet', 'Save Topic to Library', 'Speichern')}</span>
          </button>
        </form>
      )}

      {/* AI Topic + Question Generator */}
      {creatorMode === 'ai' && (
        <form
          onSubmit={handleGenerateAiTopic}
          className="rounded-2xl border border-violet-300 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-violet-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-violet-600" />
              <h3 className="text-base font-bold text-slate-900">
                {tx('AI ile Sınıf Bazlı Konu & Soru Üret', 'AI Topic & Question Generator', 'KI-Themen- & Fragengenerator')}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setCreatorMode('none')}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-2 space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Sınıf Düzeyi', 'Grade Level', 'Klasse')}</label>
              <select
                value={aiGrade}
                onChange={(e) => setAiGrade(Number(e.target.value) as GradeLevel)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold"
              >
                {PRIMARY_GRADES.map((g) => (
                  <option key={g} value={g}>{g}. Sınıf</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Ders', 'Subject', 'Fach')}</label>
              <select
                value={aiSubject}
                onChange={(e) => setAiSubject(e.target.value as SubjectId)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.name[language]}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-5 space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Konu Başlığı', 'Topic Title', 'Thementitel')}</label>
              <input
                type="text"
                required
                value={aiTopicTitle}
                onChange={(e) => setAiTopicTitle(e.target.value)}
                placeholder={tx('Örn: Geometrik Şekiller ve Kenar Sayısı', 'e.g. Shapes & Sides', 'z.B. Geometrische Formen')}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
              />
            </div>

            <div className="lg:col-span-2 space-y-1">
              <label className="block text-xs font-semibold text-slate-700">{tx('Soru Sayısı', 'Questions', 'Fragen')}</label>
              <select
                value={aiQCount}
                onChange={(e) => setAiQCount(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono font-bold"
              >
                {[2, 3, 4, 5, 6, 8].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={aiGenerating || aiTopicTitle.trim().length < 2}
            className="min-h-[44px] px-5 rounded-xl bg-violet-600 text-sm font-semibold text-white hover:bg-violet-700 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {aiGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{tx('AI Konu ve Soruları Üretiyor...', 'Generating...', 'Erstelle...')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{tx('Üret ve Kütüphaneye Kaydet', 'Generate & Save', 'Erstellen & Speichern')}</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* Firestore Library Topics */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-800 px-1">
          {tx(`Kütüphane Konuları (${filteredTopics.length})`, `Library Topics (${filteredTopics.length})`, `Bibliotheksthemen (${filteredTopics.length})`)}
        </h3>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            {tx('Kütüphane yükleniyor...', 'Loading library...', 'Lade Bibliothek...')}
          </div>
        ) : filteredTopics.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-600">
            {tx(
              'Bu filtreye uygun özel kütüphane konusu henüz yok. "Yeni Konu Ekle" veya "AI ile Konu & Soru Üret" butonlarını kullanabilirsiniz.',
              'No custom library topics match this filter yet.',
              'Noch keine passenden Themen.'
            )}
          </div>
        ) : (
          filteredTopics.map((topic) => {
            const subj = SUBJECTS.find((s) => s.id === topic.subjectId);
            const isOpen = expandedId === topic.id;
            const isBusy = busyId === topic.id;

            return (
              <div
                key={topic.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
              >
                {/* Summary Row */}
                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 text-blue-800 text-[10px] font-bold">
                        {topic.gradeLevel}. {tx('Sınıf', 'Grade', 'Kl.')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 text-[10px] font-semibold">
                        {subj?.name[language]}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                          topic.source === 'ai'
                            ? 'border-violet-200 bg-violet-50 text-violet-800'
                            : topic.source === 'builtin'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {topic.source === 'ai' ? 'AI' : topic.source === 'builtin' ? tx('Temel', 'Core', 'Basis') : tx('Manuel', 'Manual', 'Manuell')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                          topic.status === 'published'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {topic.status === 'published' ? tx('Yayında', 'Published', 'Live') : tx('Taslak', 'Draft', 'Entwurf')}
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {topic.unitNumber}. {topic.title[language]}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {topic.lessonCards.length} {tx('ders kartı', 'cards', 'Karten')} · {topic.questions.length} {tx('soru', 'questions', 'Fragen')} · {topic.xpReward} XP
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleStatus(topic)}
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                    >
                      {topic.status === 'published'
                        ? tx('Taslağa Al', 'Set Draft', 'Entwurf')
                        : tx('Yayınla', 'Publish', 'Veröffentlichen')}
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : topic.id)}
                      className="min-h-[38px] px-3 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isOpen ? tx('Gizle', 'Collapse', 'Schließen') : tx('Soruları Yönet', 'Manage', 'Verwalten')}</span>
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {confirmDeleteId === topic.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeleteTopic(topic)}
                          className="min-h-[38px] px-3 rounded-lg bg-red-600 text-xs font-semibold text-white cursor-pointer"
                        >
                          {tx('Sil', 'Delete', 'Löschen')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-2 rounded-lg border border-slate-200 text-xs text-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(topic.id)}
                        className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:border-red-200 inline-flex items-center justify-center cursor-pointer"
                        title={tx('Konuyu Sil', 'Delete Topic', 'Löschen')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Management Area */}
                {isOpen && (
                  <div className="border-t border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-5">
                    {/* AI Append New Questions Box */}
                    <div className="rounded-xl border border-violet-200 bg-white p-4 space-y-3">
                      <div className="flex items-center gap-2 text-violet-800">
                        <Sparkles className="w-4 h-4" />
                        <h5 className="text-xs font-bold uppercase tracking-wide">
                          {tx('AI ile Bu Konuya Yeni Soru Oluştur', 'Generate More Questions with AI', 'KI-Fragen hinzufügen')}
                        </h5>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          value={appendHint}
                          onChange={(e) => setAppendHint(e.target.value)}
                          placeholder={tx('Odak / zorluk notu (isteğe bağlı, ör. problem soruları)', 'Optional focus hint (e.g. word problems)', 'Optionaler Hinweis')}
                          className="flex-1 min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs"
                        />
                        <select
                          value={appendCount}
                          onChange={(e) => setAppendCount(Number(e.target.value))}
                          className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono font-bold"
                        >
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n} value={n}>+{n} {tx('soru', 'Q', 'Fr.')}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={appendingAi}
                          onClick={() => void handleAppendAiQuestions(topic)}
                          className="min-h-[40px] px-4 rounded-lg bg-violet-600 text-xs font-semibold text-white hover:bg-violet-700 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {appendingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          <span>{tx('AI ile Soru Ekle', 'Generate', 'Generieren')}</span>
                        </button>
                      </div>
                    </div>

                    {/* Lesson Cards */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                          {tx(`Ders Kartları (${topic.lessonCards.length})`, `Lesson Cards (${topic.lessonCards.length})`, `Lernkarten (${topic.lessonCards.length})`)}
                        </h5>
                        <button
                          type="button"
                          onClick={() => setShowNewCardForm(!showNewCardForm)}
                          className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{tx('Kart Ekle', 'Add Card', 'Karte')}</span>
                        </button>
                      </div>

                      {showNewCardForm && (
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={ncTitle}
                              onChange={(e) => setNcTitle(e.target.value)}
                              placeholder={tx('Başlık', 'Title', 'Titel')}
                              className="min-h-[36px] rounded-lg border border-slate-200 px-2.5 text-xs"
                            />
                            <input
                              type="text"
                              value={ncSummary}
                              onChange={(e) => setNcSummary(e.target.value)}
                              placeholder={tx('Özet', 'Summary', 'Zusammenfassung')}
                              className="min-h-[36px] rounded-lg border border-slate-200 px-2.5 text-xs"
                            />
                            <input
                              type="text"
                              value={ncExample}
                              onChange={(e) => setNcExample(e.target.value)}
                              placeholder={tx('Örnek', 'Example', 'Beispiel')}
                              className="min-h-[36px] rounded-lg border border-slate-200 px-2.5 text-xs"
                            />
                            <input
                              type="text"
                              value={ncTip}
                              onChange={(e) => setNcTip(e.target.value)}
                              placeholder={tx('İpucu', 'Tip', 'Tipp')}
                              className="min-h-[36px] rounded-lg border border-slate-200 px-2.5 text-xs"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAddLessonCard(topic)}
                            className="min-h-[36px] px-3 rounded-lg bg-slate-900 text-xs font-semibold text-white cursor-pointer"
                          >
                            {tx('Kartı Kaydet', 'Save Card', 'Speichern')}
                          </button>
                        </div>
                      )}

                      {topic.lessonCards.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {topic.lessonCards.map((c) => (
                            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-bold text-slate-900">{c.title[language]}</p>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteCard(topic, c.id)}
                                  className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <p className="text-[11px] text-slate-600">{c.summary[language]}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Questions List + Manual Add Question Form */}
                    <div className="space-y-3">
                      <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                        {tx(`Sorular (${topic.questions.length})`, `Questions (${topic.questions.length})`, `Fragen (${topic.questions.length})`)}
                      </h5>

                      {topic.questions.map((q, idx) => (
                        <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-xs sm:text-sm font-semibold text-slate-900">
                              <span className="font-mono text-slate-400 mr-1.5">{idx + 1}.</span>
                              {q.prompt[language]}
                            </p>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteQuestion(topic, q.id)}
                              className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                              title={tx('Soruyu Sil', 'Delete Question', 'Löschen')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                            {q.options.map((opt, oIdx) => (
                              <div
                                key={oIdx}
                                className={`rounded-lg border px-2.5 py-1.5 ${
                                  oIdx === q.correctIndex
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                                    : 'border-slate-100 bg-slate-50 text-slate-700'
                                }`}
                              >
                                <span className="font-mono mr-1.5">{['A', 'B', 'C', 'D'][oIdx]})</span>
                                {opt[language]}
                              </div>
                            ))}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {tx('Açıklama:', 'Explanation:', 'Erklärung:')} {q.explanation[language]}
                          </p>
                        </div>
                      ))}

                      {/* Manual New Question Inline Form */}
                      <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
                        <p className="text-xs font-bold text-emerald-800">
                          {tx('+ Manuel Yeni Soru Ekle', '+ Add Manual Question', '+ Manuelle Frage')}
                        </p>
                        <input
                          type="text"
                          value={qPrompt}
                          onChange={(e) => setQPrompt(e.target.value)}
                          placeholder={tx('Soru metnini yazın...', 'Enter question prompt...', 'Fragetext...')}
                          className="w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {[
                            { val: qOpt0, set: setQOpt0, label: 'A', idx: 0 },
                            { val: qOpt1, set: setQOpt1, label: 'B', idx: 1 },
                            { val: qOpt2, set: setQOpt2, label: 'C', idx: 2 },
                            { val: qOpt3, set: setQOpt3, label: 'D', idx: 3 },
                          ].map((o) => (
                            <div key={o.idx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`correct-${topic.id}`}
                                checked={qCorrect === o.idx}
                                onChange={() => setQCorrect(o.idx)}
                                className="w-4 h-4 accent-emerald-600 shrink-0"
                                title={tx('Doğru cevap', 'Correct answer', 'Richtig')}
                              />
                              <input
                                type="text"
                                value={o.val}
                                onChange={(e) => o.set(e.target.value)}
                                placeholder={`${o.label} ${tx('şıkkı', 'option', 'Option')}`}
                                className="flex-1 min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={qExplanation}
                          onChange={(e) => setQExplanation(e.target.value)}
                          placeholder={tx('Çözüm açıklaması (isteğe bağlı)', 'Explanation (optional)', 'Erklärung')}
                          className="w-full min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAddManualQuestion(topic)}
                          className="min-h-[40px] px-4 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{tx('Soruyu Kaydet', 'Save Question', 'Frage speichern')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Built-in Grade 4 Curriculum Topics (one-click import into Library) */}
      {filteredBuiltins.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="px-1">
            <h3 className="text-sm font-bold text-slate-800">
              {tx(
                `Hazır 4. Sınıf Temel Müfredat (${filteredBuiltins.length})`,
                `Built-in Grade 4 Curriculum (${filteredBuiltins.length})`,
                `Standard-Lehrplan 4. Klasse (${filteredBuiltins.length})`
              )}
            </h3>
            <p className="text-[11px] text-slate-500">
              {tx(
                'Düzenlemek veya AI ile yeni soru eklemek için bir konuyu kütüphaneye kopyalayın.',
                'Copy any built-in topic into the library to edit it or append AI questions.',
                'Kopiere ein Thema in die Bibliothek, um es zu bearbeiten.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredBuiltins.map((node) => {
              const subj = SUBJECTS.find((s) => s.id === node.subjectId);
              return (
                <div
                  key={node.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                      <span>4. {tx('Sınıf', 'Grade', 'Kl.')}</span>
                      <span>·</span>
                      <span>{subj?.name[language]}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                      {node.unitNumber}. {node.title[language]}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {node.lessonCards.length} {tx('kart', 'cards', 'Karten')} · {node.questions.length} {tx('soru', 'questions', 'Fragen')}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === node.id}
                    onClick={() => void handleImportBuiltinTopic(node)}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{tx('Kütüphaneye Al', 'Import', 'Kopieren')}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
