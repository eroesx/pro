import React, { useEffect } from 'react';
import { CheckCircle2, HardDriveDownload, RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import { t } from '../i18n/translations';
import type { Language } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface OfflineManagerModalProps {
  language: Language;
  isOpen: boolean;
  isOnline: boolean;
  offlineSimulated: boolean;
  cachedAt: string;
  unsyncedCount: number;
  onClose: () => void;
  onToggleSimulatedOffline: () => void;
  onRefreshPack: () => void;
  onSyncNow: () => void;
}

export const OfflineManagerModal: React.FC<OfflineManagerModalProps> = ({
  language,
  isOpen,
  isOnline,
  offlineSimulated,
  cachedAt,
  unsyncedCount,
  onClose,
  onToggleSimulatedOffline,
  onRefreshPack,
  onSyncNow,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveOffline = !isOnline || offlineSimulated;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'offlineModalTitle')}
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {effectiveOffline ? (
              <WifiOff className="w-5 h-5 text-amber-600 shrink-0" />
            ) : (
              <Wifi className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <h2 className="text-base font-bold text-slate-900 truncate">
              {t(language, 'offlineModalTitle')}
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

        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          <p className="text-sm text-slate-600 leading-relaxed">
            {t(language, 'offlineModalDesc')}
          </p>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t(language, 'offlineReady')}</span>
            </div>
            <p className="text-xs text-emerald-800 font-mono tabular-nums">
              {t(language, 'cachedSubjectsCount')} ·{' '}
              {new Date(cachedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          {unsyncedCount > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-amber-900 font-mono tabular-nums">
                {unsyncedCount} {t(language, 'syncPending')}
              </p>
              {!effectiveOffline && (
                <button
                  type="button"
                  onClick={onSyncNow}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 min-h-[38px] text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t(language, 'syncNow')}</span>
                </button>
              )}
            </div>
          )}

          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 cursor-pointer">
            <span className="text-xs font-semibold text-slate-800">
              {t(language, 'simulateOfflineToggle')}
            </span>
            <input
              type="checkbox"
              checked={offlineSimulated}
              onChange={onToggleSimulatedOffline}
              className="w-4 h-4 accent-amber-600 shrink-0"
            />
          </label>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onRefreshPack}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 min-h-[44px] text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <HardDriveDownload className="w-4 h-4" />
              <span>{t(language, 'downloadOfflinePack')}</span>
            </button>

            <PWAInstallButton language={language} variant="full" />
          </div>
        </div>
      </div>
    </div>
  );
};
