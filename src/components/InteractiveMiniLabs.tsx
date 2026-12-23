import React, { useState } from 'react';
import { ArrowLeftRight, Compass, Layers, Magnet } from 'lucide-react';
import { t } from '../i18n/translations';
import type { Language } from '../types';

interface InteractiveMiniLabsProps {
  language: Language;
}

export const InteractiveMiniLabs: React.FC<InteractiveMiniLabsProps> = ({ language }) => {
  const [activeLab, setActiveLab] = useState<'fraction' | 'angle' | 'magnet'>('fraction');

  // Fraction Builder state
  const [numerator, setNumerator] = useState(3);
  const [denominator, setDenominator] = useState(4);

  // Angle Explorer state
  const [angleDeg, setAngleDeg] = useState(90);

  // Magnet Lab state
  const [leftRightPole, setLeftRightPole] = useState<'N' | 'S'>('N');
  const [rightLeftPole, setRightLeftPole] = useState<'N' | 'S'>('S');

  const safeNum = Math.min(numerator, denominator * 2);
  const fractionType =
    safeNum < denominator
      ? { tr: 'Basit Kesir', en: 'Proper Fraction', de: 'Echter Bruch', color: 'text-emerald-700' }
      : safeNum === denominator
        ? { tr: 'Bütün (1 Tam)', en: 'One Whole', de: 'Ein Ganzes', color: 'text-blue-700' }
        : { tr: 'Bileşik Kesir', en: 'Improper Fraction', de: 'Unechter Bruch', color: 'text-amber-700' };

  const angleType =
    angleDeg < 90
      ? { tr: 'Dar Açı (< 90°)', en: 'Acute Angle (< 90°)', de: 'Spitzer Winkel (< 90°)', color: 'text-blue-700' }
      : angleDeg === 90
        ? { tr: 'Dik Açı (90°)', en: 'Right Angle (90°)', de: 'Rechter Winkel (90°)', color: 'text-emerald-700' }
        : angleDeg < 180
          ? { tr: 'Geniş Açı (90°–180°)', en: 'Obtuse Angle (90°–180°)', de: 'Stumpfer Winkel', color: 'text-amber-700' }
          : { tr: 'Doğru Açı (180°)', en: 'Straight Angle (180°)', de: 'Gestreckter Winkel (180°)', color: 'text-violet-700' };

  const magnetsAttract = leftRightPole !== rightLeftPole;

  // Angle SVG ray endpoint
  const rad = (angleDeg * Math.PI) / 180;
  const cx = 130;
  const cy = 125;
  const r = 88;
  const rayX = cx + r * Math.cos(-rad);
  const rayY = cy + r * Math.sin(-rad);
  const arcR = 34;
  const arcX = cx + arcR * Math.cos(-rad);
  const arcY = cy + arcR * Math.sin(-rad);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t(language, 'miniLabsTitle')}</h2>
          <p className="text-xs text-slate-600 mt-0.5">{t(language, 'miniLabsDesc')}</p>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveLab('fraction')}
            className={`min-h-[42px] px-2 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              activeLab === 'fraction'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t(language, 'labFractionTab')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveLab('angle')}
            className={`min-h-[42px] px-2 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              activeLab === 'angle'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t(language, 'labAngleTab')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveLab('magnet')}
            className={`min-h-[42px] px-2 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              activeLab === 'magnet'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Magnet className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t(language, 'labMagnetTab')}</span>
          </button>
        </div>
      </div>

      {/* LAB 1: FRACTION BUILDER */}
      {activeLab === 'fraction' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 rounded-xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {safeNum} / {denominator}
              </span>
              <span className={`text-xs font-bold ${fractionType.color}`}>
                {fractionType[language]}
              </span>
            </div>

            {/* Visual Fraction Bar(s) */}
            <div className="space-y-2.5">
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${denominator}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: denominator }).map((_, idx) => {
                  const filled = idx < safeNum;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setNumerator(idx + 1)}
                      aria-label={`${idx + 1}/${denominator}`}
                      className={`h-12 rounded-lg border transition-colors cursor-pointer ${
                        filled
                          ? 'bg-emerald-600 border-emerald-700'
                          : 'bg-white border-slate-300 hover:border-emerald-400'
                      }`}
                    />
                  );
                })}
              </div>
              {safeNum > denominator && (
                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${denominator}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: denominator }).map((_, idx) => {
                    const filled = idx < safeNum - denominator;
                    return (
                      <div
                        key={idx}
                        className={`h-10 rounded-lg border ${
                          filled
                            ? 'bg-amber-500 border-amber-600'
                            : 'bg-white border-slate-200'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Pay ({safeNum})</span>
                <span className="font-mono tabular-nums">{safeNum}</span>
              </div>
              <input
                type="range"
                min={1}
                max={denominator * 2}
                value={safeNum}
                onChange={(e) => setNumerator(Number(e.target.value))}
                className="w-full h-8 accent-emerald-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Payda ({denominator})</span>
                <span className="font-mono tabular-nums">{denominator}</span>
              </div>
              <input
                type="range"
                min={2}
                max={8}
                value={denominator}
                onChange={(e) => {
                  const nextDen = Number(e.target.value);
                  setDenominator(nextDen);
                  if (numerator > nextDen * 2) setNumerator(nextDen);
                }}
                className="w-full h-8 accent-blue-600 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* LAB 2: INTERACTIVE ANGLE EXPLORER */}
      {activeLab === 'angle' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col items-center">
            <svg viewBox="0 0 260 150" className="w-full max-w-[300px] h-auto">
              {/* Protractor semicircle */}
              <path
                d="M 42 125 A 88 88 0 0 1 218 125"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              {/* 90-degree reference line */}
              <line x1={cx} y1={cy} x2={cx} y2={cy - 88} stroke="#E2E8F0" strokeWidth="1.5" />
              {/* Base ray */}
              <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
              {/* Dynamic angle arc */}
              <path
                d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${arcX} ${arcY}`}
                fill="none"
                stroke="#059669"
                strokeWidth="3"
              />
              {/* Dynamic ray */}
              <line x1={cx} y1={cy} x2={rayX} y2={rayY} stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx={cx} cy={cy} r="5" fill="#0F172A" />
            </svg>
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
                {angleDeg}°
              </span>
              <span className={`text-sm font-bold ${angleType.color}`}>
                {angleType[language]}
              </span>
            </div>

            <input
              type="range"
              min={15}
              max={180}
              step={5}
              value={angleDeg}
              onChange={(e) => setAngleDeg(Number(e.target.value))}
              className="w-full h-8 accent-emerald-600 cursor-pointer"
            />

            <div className="grid grid-cols-4 gap-2">
              {[45, 90, 120, 180].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAngleDeg(preset)}
                  className={`min-h-[42px] rounded-xl border text-xs font-mono font-bold transition-colors cursor-pointer ${
                    angleDeg === preset
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {preset}°
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LAB 3: MAGNET POLES LAB */}
      {activeLab === 'magnet' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-6 flex flex-col items-center gap-5">
            <div
              className={`flex items-center transition-all duration-300 ${
                magnetsAttract ? 'gap-2' : 'gap-4 sm:gap-16'
              }`}
            >
              {/* Magnet A */}
              <div className="flex items-center rounded-xl overflow-hidden border border-slate-300 shadow-xs">
                <span
                  className={`w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center font-mono font-bold text-white ${
                    leftRightPole === 'N' ? 'bg-blue-600' : 'bg-rose-600'
                  }`}
                >
                  {leftRightPole === 'N' ? 'S' : 'N'}
                </span>
                <span
                  className={`w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center font-mono font-bold text-white ${
                    leftRightPole === 'N' ? 'bg-rose-600' : 'bg-blue-600'
                  }`}
                >
                  {leftRightPole}
                </span>
              </div>

              <ArrowLeftRight
                className={`w-5 h-5 sm:w-6 sm:h-6 shrink-0 ${
                  magnetsAttract ? 'text-emerald-600' : 'text-amber-600'
                }`}
              />

              {/* Magnet B */}
              <div className="flex items-center rounded-xl overflow-hidden border border-slate-300 shadow-xs">
                <span
                  className={`w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center font-mono font-bold text-white ${
                    rightLeftPole === 'N' ? 'bg-rose-600' : 'bg-blue-600'
                  }`}
                >
                  {rightLeftPole}
                </span>
                <span
                  className={`w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center font-mono font-bold text-white ${
                    rightLeftPole === 'N' ? 'bg-blue-600' : 'bg-rose-600'
                  }`}
                >
                  {rightLeftPole === 'N' ? 'S' : 'N'}
                </span>
              </div>
            </div>

            <p
              className={`text-sm font-bold ${
                magnetsAttract ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {magnetsAttract
                ? language === 'tr'
                  ? `Zıt Kutuplar (${leftRightPole} ↔ ${rightLeftPole}): Birbirini Çeker!`
                  : language === 'de'
                    ? `Ungleiche Pole (${leftRightPole} ↔ ${rightLeftPole}): Ziehen sich an!`
                    : `Opposite Poles (${leftRightPole} ↔ ${rightLeftPole}): Attract!`
                : language === 'tr'
                  ? `Aynı Kutuplar (${leftRightPole} ↔ ${rightLeftPole}): Birbirini İter!`
                  : language === 'de'
                    ? `Gleiche Pole (${leftRightPole} ↔ ${rightLeftPole}): Stoßen sich ab!`
                    : `Like Poles (${leftRightPole} ↔ ${rightLeftPole}): Repel!`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLeftRightPole((p) => (p === 'N' ? 'S' : 'N'))}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              1. Mıknatısı Çevir ({leftRightPole})
            </button>
            <button
              type="button"
              onClick={() => setRightLeftPole((p) => (p === 'N' ? 'S' : 'N'))}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              2. Mıknatısı Çevir ({rightLeftPole})
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
