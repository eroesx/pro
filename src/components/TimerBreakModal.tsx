import React, { useEffect } from 'react';
import { Bell, Coffee, Pause, Play, RotateCcw, Timer, Volume2, VolumeX, X } from 'lucide-react';
import { t } from '../i18n/translations';
import type { Language, NotificationMode, TimerSettings } from '../types';

interface TimerBreakModalProps {
  language: Language;
  isOpen: boolean;
  isBreakActive: boolean;
  timerRunning: boolean;
  secondsLeft: number;
  settings: TimerSettings;
  onClose: () => void;
  onUpdateSettings: (next: TimerSettings) => void;
  onStartStudy: () => void;
  onTogglePause: () => void;
  onReset: () => void;
  onFinishBreak: () => void;
}

export const TimerBreakModal: React.FC<TimerBreakModalProps> = ({
  language,
  isOpen,
  isBreakActive,
  timerRunning,
  secondsLeft,
  settings,
  onClose,
  onUpdateSettings,
  onStartStudy,
  onTogglePause,
  onReset,
  onFinishBreak,
}) => {
  useEffect(() => {
    if (!isOpen || isBreakActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isBreakActive, onClose]);

  if (!isOpen && !isBreakActive) return null;

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (isBreakActive) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
        <div className="w-full max-w-md rounded-2xl border border-blue-200 bg-white p-6 md:p-8 text-center shadow-2xl space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto">
            <Coffee className="w-7 h-7 text-blue-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t(language, 'breakTimeTitle')}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {t(language, 'breakTimeDesc')}
            </p>
          </div>
          <div className="font-mono tabular-nums text-4xl font-bold text-blue-700">
            {formatSec(secondsLeft)}
          </div>
          <button
            type="button"
            onClick={onFinishBreak}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            {t(language, 'finishBreak')}
          </button>
        </div>
      </div>
    );
  }

  const modes: { id: NotificationMode; labelKey: string }[] = [
    { id: 'sound_and_visual', labelKey: 'modeSoundVisual' },
    { id: 'visual_only', labelKey: 'modeVisualOnly' },
    { id: 'browser_push', labelKey: 'modeBrowserPush' },
    { id: 'silent', labelKey: 'modeSilent' },
  ];

  const handleModeSelect = async (mode: NotificationMode) => {
    if (mode === 'browser_push' && 'Notification' in window && Notification.permission !== 'granted') {
      await Notification.requestPermission();
    }
    onUpdateSettings({ ...settings, notificationMode: mode });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'timerModalTitle')}
    >
      <div className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Timer className="w-5 h-5 text-emerald-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900 truncate">
              {t(language, 'timerModalTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'close')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
          {/* Active Countdown Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">{t(language, 'focusTimer')}</p>
              <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 mt-0.5">
                {formatSec(secondsLeft)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!timerRunning && secondsLeft === settings.studyMinutes * 60 ? (
                <button
                  type="button"
                  onClick={onStartStudy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t(language, 'startStudySession')}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>
                      {timerRunning ? t(language, 'pauseTimer') : t(language, 'resumeTimer')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onReset}
                    aria-label={t(language, 'resetTimer')}
                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Durations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>{t(language, 'studyDurationLabel')}</span>
                <span className="font-mono tabular-nums text-emerald-700">
                  {settings.studyMinutes} {t(language, 'minutesShort')}
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={30}
                step={5}
                value={settings.studyMinutes}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, studyMinutes: Number(e.target.value) })
                }
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>{t(language, 'breakDurationLabel')}</span>
                <span className="font-mono tabular-nums text-blue-700">
                  {settings.breakMinutes} {t(language, 'minutesShort')}
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={15}
                step={1}
                value={settings.breakMinutes}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, breakMinutes: Number(e.target.value) })
                }
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Quiz Timer Settings */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-slate-800">
                {t(language, 'quizTimerToggle')}
              </span>
              <input
                type="checkbox"
                checked={settings.timedQuizEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, timedQuizEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-600"
              />
            </label>
            {settings.timedQuizEnabled && (
              <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                <span>{t(language, 'quizDurationLabel')}</span>
                <select
                  value={settings.quizMinutesPerTest}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      quizMinutesPerTest: Number(e.target.value),
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono font-semibold text-slate-800"
                >
                  <option value={3}>3 {t(language, 'minutesShort')}</option>
                  <option value={5}>5 {t(language, 'minutesShort')}</option>
                  <option value={8}>8 {t(language, 'minutesShort')}</option>
                  <option value={10}>10 {t(language, 'minutesShort')}</option>
                </select>
              </div>
            )}
          </div>

          {/* Notification Modes */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              {t(language, 'notifModeLabel')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {modes.map((m) => {
                const active = settings.notificationMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void handleModeSelect(m.id)}
                    className={`rounded-xl border p-3 text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {m.id === 'silent' ? (
                      <VolumeX className="w-4 h-4 shrink-0" />
                    ) : m.id === 'browser_push' ? (
                      <Bell className="w-4 h-4 shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">{t(language, m.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
