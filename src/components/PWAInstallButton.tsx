import React, { useEffect, useState } from 'react';
import { Download, Laptop, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types';
import { t } from '../i18n/translations';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          variant === 'full'
            ? 'w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 min-h-[44px] text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer'
            : 'inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 min-h-[40px] text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        {platform === 'ios' ? (
          <Share className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{t(language, 'installApp')}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'installGuideTitle')}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {platform === 'desktop' ? (
                  <Laptop className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Smartphone className="w-5 h-5 text-emerald-600 shrink-0" />
                )}
                <h3 className="text-base font-bold text-slate-900">
                  {t(language, 'installGuideTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t(language, 'close')}
                className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {t(language, 'installGuideDesc')}
            </p>

            {isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 min-h-[44px] text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t(language, 'installNowBtn')}</span>
              </button>
            )}

            <div className="space-y-3 text-xs text-slate-700">
              <div
                className={`rounded-xl border p-3.5 space-y-1 ${
                  platform === 'desktop'
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Windows / Mac / Linux</span>
                </p>
                <p>{t(language, 'installStepDesktop1')}</p>
                <p>{t(language, 'installStepDesktop2')}</p>
              </div>

              <div
                className={`rounded-xl border p-3.5 space-y-1 ${
                  platform === 'android'
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Android</span>
                </p>
                <p>{t(language, 'installStepAndroid1')}</p>
                <p>{t(language, 'installStepAndroid2')}</p>
              </div>

              <div
                className={`rounded-xl border p-3.5 space-y-1 ${
                  platform === 'ios'
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Share className="w-3.5 h-3.5 text-emerald-600" />
                  <span>iPhone / iPad (Safari)</span>
                </p>
                <p>{t(language, 'installStepIOS1')}</p>
                <p>{t(language, 'installStepIOS2')}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-slate-900 min-h-[44px] text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {t(language, 'close')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
