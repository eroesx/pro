import React, { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Eye,
  Flame,
  FlaskConical,
  Gem,
  Glasses,
  GraduationCap,
  Headphones,
  Lightbulb,
  Lock,
  MessageCircle,
  Rocket,
  RotateCcw,
  Shield,
  Shirt,
  Sparkles,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { SHOP_ITEMS } from '../data/curriculum';
import { t } from '../i18n/translations';
import type {
  AccessoryId,
  CharacterConfig,
  CompanionBase,
  CompanionMood,
  CostumeId,
  Language,
  ShopItem,
  ThemeColorId,
} from '../types';
import { EVOLUTION_THRESHOLDS, getEvolutionStage } from '../utils/evolution';
import { getCharacterSprite } from '../utils/characterAssets';
import { THEME_PALETTES, type ThemePalette } from '../utils/characterRig';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterStudioViewProps {
  language: Language;
  character: CharacterConfig;
  companionMood: CompanionMood;
  companionMoodReasonKey: string;
  xp: number;
  gems: number;
  showCuriosityToggle?: boolean;
  curiosityPopupsEnabled: boolean;
  onToggleCuriosityPopups: (enabled: boolean) => void;
  onUpdateNickname: (name: string) => void;
  onPurchaseOrEquip: (item: ShopItem) => void;
  onOpenGuide: () => void;
}

const COSTUME_SWATCH: Record<
  CostumeId,
  { bg: string; border: string; text: string; label?: string; Icon?: React.FC<{ className?: string }> }
> = {
  none: { bg: 'bg-slate-100', border: 'border-slate-200', text: 'text-slate-500', Icon: Shirt },
  athlete: { bg: 'bg-emerald-600', border: 'border-emerald-700', text: 'text-white', label: '4A' },
  scientist: { bg: 'bg-white', border: 'border-blue-300', text: 'text-blue-600', Icon: FlaskConical },
  superhero: { bg: 'bg-red-600', border: 'border-amber-400', text: 'text-amber-300', Icon: Shield },
  astronaut: { bg: 'bg-sky-100', border: 'border-sky-400', text: 'text-sky-700', Icon: Rocket },
  wizard: { bg: 'bg-violet-600', border: 'border-violet-800', text: 'text-amber-300', Icon: Wand2 },
};

const ACCESSORY_SWATCH: Record<
  AccessoryId,
  { bg: string; border: string; text: string; Icon: React.FC<{ className?: string }> }
> = {
  none: { bg: 'bg-slate-100', border: 'border-slate-200', text: 'text-slate-400', Icon: X },
  glasses: { bg: 'bg-slate-50', border: 'border-slate-400', text: 'text-slate-900', Icon: Glasses },
  grad_cap: { bg: 'bg-slate-900', border: 'border-amber-400', text: 'text-amber-300', Icon: GraduationCap },
  explorer_hat: { bg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-800', Icon: Compass },
  headphones: { bg: 'bg-indigo-50', border: 'border-indigo-400', text: 'text-indigo-700', Icon: Headphones },
  cape: { bg: 'bg-rose-50', border: 'border-rose-400', text: 'text-rose-700', Icon: Trophy },
};

function renderItemPreview(
  item: ShopItem,
  language: Language,
  activePalette: ThemePalette
): React.ReactNode {
  if (item.category === 'base') {
    return (
      <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
        <img
          src={getCharacterSprite(item.value as CompanionBase, 'front')}
          alt={item.name[language]}
          loading="lazy"
          className="w-full h-full object-contain object-bottom"
        />
      </div>
    );
  }

  if (item.category === 'costume') {
    const style = COSTUME_SWATCH[item.value as CostumeId];
    return (
      <div
        className={`w-12 h-12 rounded-xl border-2 shrink-0 flex items-center justify-center shadow-xs ${style.bg} ${style.border} ${style.text}`}
      >
        {style.label ? (
          <span className="font-mono font-extrabold text-sm tracking-tight">{style.label}</span>
        ) : style.Icon ? (
          <style.Icon className="w-5 h-5" />
        ) : null}
      </div>
    );
  }

  if (item.category === 'accessory') {
    const accId = item.value as AccessoryId;
    if (accId === 'cape') {
      return (
        <div
          className="w-12 h-12 rounded-xl border-2 shrink-0 flex items-center justify-center shadow-xs"
          style={{
            background: `linear-gradient(135deg, ${activePalette.swatchFrom}, ${activePalette.swatchTo})`,
            borderColor: '#FACC15',
          }}
        >
          <Shield className="w-5 h-5 text-white drop-shadow-xs" />
        </div>
      );
    }
    const style = ACCESSORY_SWATCH[accId];
    const Icon = style.Icon;
    return (
      <div
        className={`w-12 h-12 rounded-xl border-2 shrink-0 flex items-center justify-center shadow-xs ${style.bg} ${style.border} ${style.text}`}
      >
        <Icon className="w-5 h-5" />
      </div>
    );
  }

  const themePalette = THEME_PALETTES[item.value as ThemeColorId];
  return (
    <div
      className="w-12 h-12 rounded-xl border shrink-0 flex items-center justify-center"
      style={{
        backgroundColor: themePalette.bg,
        borderColor: `${themePalette.ring}50`,
      }}
    >
      <span
        className="w-7 h-7 rounded-full border-2 border-white shadow-sm"
        style={{
          background: `linear-gradient(135deg, ${themePalette.swatchFrom} 0%, ${themePalette.swatchTo} 100%)`,
        }}
      />
    </div>
  );
}

export const CharacterStudioView: React.FC<CharacterStudioViewProps> = ({
  language,
  character,
  companionMood,
  companionMoodReasonKey,
  xp,
  gems,
  showCuriosityToggle = true,
  curiosityPopupsEnabled,
  onToggleCuriosityPopups,
  onUpdateNickname,
  onPurchaseOrEquip,
  onOpenGuide,
}) => {
  const [mascotImgFailed, setMascotImgFailed] = useState(false);
  const [previewStage, setPreviewStage] = useState<1 | 2 | 3 | 4 | null>(null);
  const [previewMood, setPreviewMood] = useState<CompanionMood | null>(null);
  const [cameraPreset, setCameraPreset] = useState<{ key: string; angle: number } | null>(null);
  const [hoveredItem, setHoveredItem] = useState<ShopItem | null>(null);
  const [pinnedPreviewItem, setPinnedPreviewItem] = useState<ShopItem | null>(null);

  const evolution = getEvolutionStage(xp);
  const displayStage = previewStage ?? evolution.stage;
  const displayMood = previewMood ?? companionMood;

  const activePreview = hoveredItem ?? pinnedPreviewItem;
  const previewBase: CompanionBase =
    activePreview?.category === 'base' ? (activePreview.value as CompanionBase) : character.base;
  const previewCostume: CostumeId =
    activePreview?.category === 'costume'
      ? (activePreview.value as CostumeId)
      : character.costume;
  const previewAccessory: AccessoryId =
    activePreview?.category === 'accessory'
      ? (activePreview.value as AccessoryId)
      : character.accessory;
  const previewTheme: ThemeColorId =
    activePreview?.category === 'theme'
      ? (activePreview.value as ThemeColorId)
      : character.theme;

  const activeThemePalette = THEME_PALETTES[previewTheme];

  useEffect(() => {
    setMascotImgFailed(false);
  }, [previewBase]);

  const turnaroundAngles = [
    { key: 'angleFront', angle: 0 },
    { key: 'angleRight', angle: Math.PI * 0.5 },
    { key: 'angleBack', angle: Math.PI },
    { key: 'angleLeft', angle: Math.PI * 1.5 },
  ];

  const bases = SHOP_ITEMS.filter((i) => i.category === 'base');
  const costumes = SHOP_ITEMS.filter((i) => i.category === 'costume');
  const accessories = SHOP_ITEMS.filter((i) => i.category === 'accessory');
  const themes = SHOP_ITEMS.filter((i) => i.category === 'theme');

  const costumeLabel =
    costumes.find((i) => i.value === previewCostume)?.name[language] ?? '';
  const accessoryLabel =
    accessories.find((i) => i.value === previewAccessory)?.name[language] ?? '';
  const themeLabel =
    themes.find((i) => i.value === previewTheme)?.name[language] ?? '';

  const isEquipped = (item: ShopItem) => {
    if (item.category === 'base') return character.base === (item.value as CompanionBase);
    if (item.category === 'costume') return character.costume === (item.value as CostumeId);
    if (item.category === 'accessory') return character.accessory === (item.value as AccessoryId);
    return character.theme === (item.value as ThemeColorId);
  };

  const renderSection = (title: string, items: ShopItem[]) => (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((item) => {
          const unlocked = character.unlockedIds.includes(item.id) || item.cost === 0;
          const active = isEquipped(item);
          const isPreviewed = activePreview?.id === item.id && !active;
          const canAfford = gems >= item.cost;
          const itemPalette =
            item.category === 'theme'
              ? THEME_PALETTES[item.value as ThemeColorId]
              : activeThemePalette;

          return (
            <div
              key={item.id}
              onMouseEnter={() => setHoveredItem(item)}
              onMouseLeave={() => setHoveredItem((cur) => (cur?.id === item.id ? null : cur))}
              onClick={() => {
                if (!active) {
                  setPinnedPreviewItem((cur) => (cur?.id === item.id ? null : item));
                }
              }}
              className={`rounded-xl border p-3.5 sm:p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors cursor-pointer ${
                isPreviewed
                  ? 'border-blue-500 bg-blue-50/50'
                  : active
                    ? ''
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
              }`}
              style={
                active
                  ? {
                      borderColor: itemPalette.ring,
                      backgroundColor: `${itemPalette.bg}B8`,
                    }
                  : undefined
              }
            >
              <div className="flex items-center gap-3 min-w-0">
                {renderItemPreview(item, language, activeThemePalette)}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.name[language]}
                    </p>
                    {isPreviewed && <Eye className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                    {unlocked
                      ? active
                        ? t(language, 'equipped')
                        : t(language, 'unlockedState')
                      : `${item.cost} ${t(language, 'gemsLabel')}`}
                  </p>
                </div>
              </div>

              {active ? (
                <span
                  className="inline-flex items-center gap-1 rounded-lg px-3 min-h-[40px] text-xs font-semibold text-white shrink-0"
                  style={{ backgroundColor: itemPalette.ring }}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{t(language, 'equipped')}</span>
                </span>
              ) : unlocked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPinnedPreviewItem(null);
                    onPurchaseOrEquip(item);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 min-h-[40px] text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
                >
                  {t(language, 'equip')}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPinnedPreviewItem(null);
                    onPurchaseOrEquip(item);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 min-h-[40px] text-xs font-semibold text-white hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-500 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {canAfford ? <Gem className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>
                    {canAfford
                      ? `${t(language, 'unlockFor')} (${item.cost})`
                      : t(language, 'notEnoughGems')}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Live Animated Avatar & Evolution Column */}
      <div
        className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl border bg-white p-4 sm:p-6 md:p-8 space-y-6 transition-colors duration-200"
        style={{ borderColor: `${activeThemePalette.ring}40` }}
      >
        <div
          className="flex items-center justify-between gap-2 pb-4 border-b"
          style={{ borderColor: `${activeThemePalette.ring}20` }}
        >
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t(language, 'characterTitle')}</h1>
            <p className="text-xs text-slate-500 mt-1">{t(language, 'characterSubtitle')}</p>
          </div>
          <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-sm font-bold text-amber-700 shrink-0">
            <Gem className="w-4 h-4 text-amber-600" />
            <span>{gems}</span>
          </div>
        </div>

        <div className="flex flex-col items-center py-2 gap-4">
          {activePreview && !isEquipped(activePreview) && (
            <div className="w-full max-w-[290px] rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Eye className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-semibold text-blue-900 truncate">
                  {t(language, 'previewingLabel')}: {activePreview.name[language]}
                </span>
              </div>
              {pinnedPreviewItem && (
                <button
                  type="button"
                  onClick={() => setPinnedPreviewItem(null)}
                  title={t(language, 'resetPreviewBtn')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-950 shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t(language, 'close')}</span>
                </button>
              )}
            </div>
          )}

          <CharacterAvatar
            base={previewBase}
            accessory={previewAccessory}
            costume={previewCostume}
            theme={previewTheme}
            xp={xp}
            stageOverride={displayStage}
            size="xl"
            interactive
            mood={displayMood}
            cameraPresetAngle={cameraPreset?.angle ?? null}
          />

          {/* Compact unboxed active combination summary */}
          <p className="text-[11px] font-medium text-slate-600 text-center max-w-xs leading-snug">
            <span>{costumeLabel}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{accessoryLabel}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="font-semibold" style={{ color: activeThemePalette.text }}>
              {themeLabel}
            </span>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5 w-full max-w-xs">
            {turnaroundAngles.map((preset) => {
              const active = cameraPreset?.key === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setCameraPreset({ key: preset.key, angle: preset.angle })}
                  className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    active ? '' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                  style={
                    active
                      ? {
                          borderColor: activeThemePalette.ring,
                          backgroundColor: activeThemePalette.bg,
                          color: activeThemePalette.text,
                        }
                      : undefined
                  }
                >
                  {t(language, preset.key)}
                </button>
              );
            })}
          </div>

          <div className="w-full max-w-xs space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'happy', key: 'moodHappyLabel', icon: Sparkles },
                  { id: 'thoughtful', key: 'moodThoughtfulLabel', icon: Lightbulb },
                  { id: 'motivating', key: 'moodMotivatingLabel', icon: Flame },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = displayMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewMood((cur) => (cur === m.id ? null : m.id))}
                    className={`min-h-[40px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? m.id === 'happy'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : m.id === 'thoughtful'
                            ? 'border-blue-500 bg-blue-50 text-blue-800'
                            : 'border-amber-500 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t(language, m.key)}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 text-center leading-snug">
              {t(language, companionMoodReasonKey)}
            </p>
          </div>

          <p className="text-xs font-medium text-slate-500 text-center">
            {t(language, 'tapToCheerHint')}
          </p>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-5 min-h-[44px] text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: activeThemePalette.ring }}
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t(language, 'talkToGuide')}</span>
          </button>

          <div className="w-full max-w-xs space-y-1.5 pt-1">
            <label
              htmlFor="buddy-nickname"
              className="block text-xs font-semibold text-slate-600"
            >
              {t(language, 'companionNameLabel')}
            </label>
            <input
              id="buddy-nickname"
              type="text"
              maxLength={20}
              value={character.nickname}
              onChange={(e) => onUpdateNickname(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 min-h-[44px] text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
              style={{ borderColor: `${activeThemePalette.ring}50` }}
            />
          </div>
        </div>

        {/* Achievement Evolution Card */}
        <div
          className="rounded-xl border p-4 space-y-3 transition-colors duration-200"
          style={{
            backgroundColor: `${activeThemePalette.bg}80`,
            borderColor: `${activeThemePalette.ring}28`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-800">{t(language, 'evolutionTitle')}</p>
              <p className="text-sm font-bold mt-0.5" style={{ color: activeThemePalette.text }}>
                {t(language, 'evolutionStageLabel')} {evolution.stage}/4 ·{' '}
                {t(language, evolution.titleKey)}
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-bold text-slate-600">
              {xp} {t(language, 'xpLabel')}
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${evolution.progressPct}%`,
                background: `linear-gradient(90deg, ${activeThemePalette.swatchFrom}, ${activeThemePalette.swatchTo})`,
              }}
            />
          </div>

          <p className="text-xs text-slate-600 font-mono tabular-nums">
            {evolution.nextXp !== null
              ? `${t(language, 'evolutionNext')}: ${Math.max(0, evolution.nextXp - xp)} XP`
              : t(language, 'evolutionMaxed')}
          </p>

          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {EVOLUTION_THRESHOLDS.map((tier) => {
              const reached = evolution.stage >= tier.stage;
              const selectedPreview = displayStage === tier.stage;
              return (
                <button
                  key={tier.stage}
                  type="button"
                  onClick={() =>
                    setPreviewStage((cur) => (cur === tier.stage ? null : tier.stage))
                  }
                  className={`min-h-[40px] rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    selectedPreview
                      ? ''
                      : reached
                        ? 'border-slate-200 bg-white text-slate-800'
                        : 'border-slate-200 bg-slate-100 text-slate-500'
                  }`}
                  style={
                    selectedPreview
                      ? {
                          borderColor: activeThemePalette.ring,
                          backgroundColor: activeThemePalette.bgSoft,
                          color: activeThemePalette.text,
                        }
                      : undefined
                  }
                >
                  <span className="block font-mono tabular-nums">Sv.{tier.stage}</span>
                  <span className="block text-[10px] font-normal truncate">{tier.minXp}+ XP</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center p-1">
            {!mascotImgFailed ? (
              <img
                src={getCharacterSprite(previewBase, 'front')}
                alt={character.nickname}
                onError={() => setMascotImgFailed(true)}
                className="w-full h-full object-contain object-bottom"
              />
            ) : (
              <Sparkles className="w-6 h-6" style={{ color: activeThemePalette.ring }} />
            )}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t(language, 'previewLockedHint')}
          </p>
        </div>

        {/* 3D Merak Sürprizi Toggle Checkbox (Students Only) */}
        {showCuriosityToggle && (
          <label className="rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-3 cursor-pointer hover:border-emerald-300 transition-colors">
            <input
              type="checkbox"
              checked={curiosityPopupsEnabled}
              onChange={(e) => onToggleCuriosityPopups(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-600 shrink-0 cursor-pointer"
            />
            <div className="space-y-0.5">
              <span className="block text-sm font-bold text-slate-900">
                {language === 'en'
                  ? 'Show 3D Curiosity Surprise pop-ups'
                  : language === 'de'
                    ? '3D-Neugier-Überraschung automatisch anzeigen'
                    : '3D Merak Sürprizi ekranda otomatik görünsün'}
              </span>
              <span className="block text-xs text-slate-500 leading-relaxed">
                {language === 'en'
                  ? 'Only shown to students when checked.'
                  : language === 'de'
                    ? 'Wird nur Schülern angezeigt, wenn aktiviert.'
                    : 'İşaretli olduğunda 3D Merak Sürprizi ekrana otomatik gelir; işaret kaldırıldığında gösterilmez.'}
              </span>
            </div>
          </label>
        )}
      </div>

      {/* Shop & Wardrobe Column */}
      <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 space-y-8">
        {renderSection(t(language, 'chooseBase'), bases)}
        {renderSection(t(language, 'chooseCostume'), costumes)}
        {renderSection(t(language, 'chooseAccessory'), accessories)}
        {renderSection(t(language, 'chooseTheme'), themes)}
      </div>
    </div>
  );
};
