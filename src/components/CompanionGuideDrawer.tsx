import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, Send, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { t } from '../i18n/translations';
import type {
  CharacterConfig,
  CompanionChatMessage,
  CompanionMood,
  Language,
  SubjectId,
} from '../types';
import { getEvolutionStage } from '../utils/evolution';
import { CharacterAvatar } from './CharacterAvatar';

interface CompanionGuideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  character: CharacterConfig;
  companionMood?: CompanionMood;
  studentName: string;
  xp: number;
  streak: number;
  selectedSubject: SubjectId;
  mistakeCount: number;
  pendingHomeworkCount: number;
  isOnline: boolean;
}

const SPEECH_LANG_MAP: Record<Language, string> = {
  tr: 'tr-TR',
  en: 'en-US',
  de: 'de-DE',
};

function buildGreeting(
  language: Language,
  characterName: string,
  studentName: string,
  stageTitle: string,
  mistakeCount: number,
  pendingHomeworkCount: number
): string {
  if (language === 'en') {
    const extra =
      mistakeCount > 0
        ? ` We have ${mistakeCount} questions waiting in the Smart Review Box.`
        : pendingHomeworkCount > 0
          ? ` You have ${pendingHomeworkCount} teacher assignment ready!`
          : ' Ready for a fun 4th-grade discovery?';
    return `Hi ${studentName}! I'm ${characterName} (${stageTitle}).${extra} Ask me any question or tap a prompt below!`;
  }
  if (language === 'de') {
    const extra =
      mistakeCount > 0
        ? ` In deiner Fehler-Box warten noch ${mistakeCount} Fragen.`
        : ' Bereit für eine spannende Entdeckung in Klasse 4?';
    return `Hallo ${studentName}! Ich bin ${characterName} (${stageTitle}).${extra} Stell mir einfach eine Frage!`;
  }
  const extra =
    mistakeCount > 0
      ? ` Güçlendirme Kutunda ${mistakeCount} tekrar sorusu bekliyor.`
      : pendingHomeworkCount > 0
        ? ` Tamamlanmayı bekleyen ${pendingHomeworkCount} öğretmen ödevin var.`
        : ' Bugün hangi konuyu birlikte keşfedelim?';
  return `Merhaba ${studentName}! Ben kılavuzun ${characterName} (${stageTitle}).${extra} Bana dilediğin dersi sorabilir veya aşağıdan bir soru seçebilirsin!`;
}

function buildOfflineReply(
  language: Language,
  subjectName: string,
  xp: number,
  streak: number
): string {
  if (language === 'en') {
    return `You already have ${xp} XP and a ${streak}-day streak! While offline, try reviewing the ${subjectName} cards or testing the Touch Discovery Labs—every small step grows your wisdom!`;
  }
  if (language === 'de') {
    return `Du hast schon ${xp} XP und eine ${streak}-Tage-Serie! Im Offline-Modus kannst du die Lernkarten für ${subjectName} oder die interaktiven Labore nutzen!`;
  }
  return `Harika gidiyorsun! Şu ana kadar ${xp} XP ve ${streak} günlük seri topladın. Şu an çevrimdışısın ama ${subjectName} ders kartlarını ve Dokunmatik Keşif Laboratuvarını kullanarak çalışmaya devam edebilirsin!`;
}

function cleanErrorText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string } | string };
      if (typeof parsed.error === 'string') return parsed.error;
      if (parsed.error && typeof parsed.error.message === 'string') return parsed.error.message;
    } catch {
      // fall through
    }
  }
  return trimmed;
}

export const CompanionGuideDrawer: React.FC<CompanionGuideDrawerProps> = ({
  isOpen,
  onClose,
  language,
  character,
  companionMood = 'happy',
  studentName,
  xp,
  streak,
  selectedSubject,
  mistakeCount,
  pendingHomeworkCount,
  isOnline,
}) => {
  const evolution = getEvolutionStage(xp);
  const stageTitle = t(language, evolution.titleKey);
  const subjectInfo = SUBJECTS.find((s) => s.id === selectedSubject) ?? SUBJECTS[0];

  const greetingText = buildGreeting(
    language,
    character.nickname,
    studentName,
    stageTitle,
    mistakeCount,
    pendingHomeworkCount
  );

  const [messages, setMessages] = useState<CompanionChatMessage[]>(() => [
    {
      id: 'greet-init',
      role: 'companion',
      text: greetingText,
      timestamp: new Date().toISOString(),
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  // Keep greeting reactive when language, companion name, or stage changes
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'greet-init' ? { ...m, text: greetingText } : m))
    );
  }, [greetingText]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, loading, errorMsg]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANG_MAP[language];
    utterance.rate = 0.96;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const toggleAutoSpeak = () => {
    const next = !autoSpeak;
    setAutoSpeak(next);
    if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const sendMessage = async (textToSend: string, isRetry = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    setLastFailedPrompt(null);

    let activeHistory = messages;
    if (!isRetry) {
      const userMsg: CompanionChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: new Date().toISOString(),
      };
      activeHistory = [...messages, userMsg];
      setMessages(activeHistory);
      setInput('');
    }

    if (!isOnline) {
      const offlineReply = buildOfflineReply(
        language,
        subjectInfo.name[language],
        xp,
        streak
      );
      const replyMsg: CompanionChatMessage = {
        id: `c-${Date.now() + 1}`,
        role: 'companion',
        text: offlineReply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, replyMsg]);
      if (autoSpeak) speakText(offlineReply);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/companion/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          studentName,
          companionName: character.nickname,
          animalType: character.base,
          evolutionStage: evolution.stage,
          xp,
          streak,
          selectedSubject,
          mistakeCount,
          pendingHomeworkCount,
          history: activeHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setErrorMsg(cleanErrorText(data.error || 'Yanıt alınamadı.'));
        setLastFailedPrompt(trimmed);
        return;
      }

      const companionMsg: CompanionChatMessage = {
        id: `c-${Date.now() + 1}`,
        role: 'companion',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, companionMsg]);
      if (autoSpeak) speakText(data.reply);
    } catch (err) {
      setErrorMsg(cleanErrorText(err instanceof Error ? err.message : 'Bağlantı hatası'));
      setLastFailedPrompt(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    t(language, 'guideQuick1'),
    t(language, 'guideQuick2'),
    t(language, 'guideQuick3'),
    t(language, 'guideQuick4'),
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'guideTitle')}
    >
      <div className="w-full max-w-md bg-white h-[100dvh] flex flex-col shadow-2xl border-l border-slate-200">
        {/* Header with Animated Companion Avatar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-3.5 min-w-0">
            <CharacterAvatar
              base={character.base}
              accessory={character.accessory}
              costume={character.costume}
              theme={character.theme}
              xp={xp}
              size="md"
              interactive
              speaking={isSpeaking || loading}
              mood={loading ? 'thoughtful' : companionMood}
            />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                {character.nickname} · {t(language, 'guideTitle')}
              </h2>
              <p className="text-xs text-emerald-700 font-medium truncate">
                {t(language, 'evolutionStageLabel')} {evolution.stage}/4 · {stageTitle}
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {t(language, 'guideSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'close')}
            className="w-11 h-11 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Voice & Offline Controls */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-white">
          <button
            type="button"
            onClick={toggleAutoSpeak}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 min-h-[40px] text-xs font-semibold transition-colors cursor-pointer ${
              autoSpeak
                ? 'border-blue-300 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{t(language, 'guideAutoSpeak')}</span>
          </button>

          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
              <WifiOff className="w-3.5 h-3.5 text-amber-600" />
              <span>{t(language, 'offlineStatus')}</span>
            </span>
          )}
        </div>

        {!isOnline && (
          <div className="mx-4 sm:mx-5 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            {t(language, 'guideOfflineNotice')}
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F8FAFC]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  <p>{msg.text}</p>
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.text)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t(language, 'listenBtn')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 text-xs text-slate-500 inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 space-y-2.5">
              <p className="font-medium leading-relaxed">{errorMsg}</p>
              {lastFailedPrompt && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(lastFailedPrompt, true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 min-h-[36px] text-xs font-semibold text-red-800 hover:bg-red-100/60 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t(language, 'retryBtn')}</span>
                </button>
              )}
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Starter Question Chips + Input Bar */}
        <div className="p-3.5 sm:p-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-slate-200 bg-white space-y-3 shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => void sendMessage(prompt)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-900 transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t(language, 'guidePlaceholder')}
              maxLength={400}
              className="flex-1 rounded-xl border border-slate-200 px-3.5 min-h-[46px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length === 0}
              aria-label={t(language, 'guideSend')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 min-h-[46px] text-xs font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t(language, 'guideSend')}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
