import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Crown, Flame, Lightbulb, Sparkles, Star } from 'lucide-react';
import type {
  AccessoryId,
  CompanionBase,
  CompanionMood,
  CostumeId,
  ThemeColorId,
} from '../types';
import {
  angleToCharacterView,
  getCharacterSprite,
  normalizeCompanionBase,
  type CharacterView,
} from '../utils/characterAssets';
import { THEME_PALETTES } from '../utils/characterRig';
import { getEvolutionStage } from '../utils/evolution';
import { CharacterBackOverlay, CharacterFrontOverlay } from './CharacterOverlays';

interface CharacterAvatarProps {
  base: CompanionBase;
  accessory: AccessoryId;
  costume?: CostumeId;
  theme: ThemeColorId;
  xp?: number;
  stageOverride?: 1 | 2 | 3 | 4;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  interactive?: boolean;
  speaking?: boolean;
  mood?: CompanionMood;
  cheerBurstKey?: number;
  cameraPresetAngle?: number | null;
  onCheer?: () => void;
}

const VIEW_ORDER: readonly CharacterView[] = ['front', 'right', 'back', 'left'];

const SIZE_MAP = {
  sm: 'w-12 h-12',
  md: 'w-20 h-20',
  lg: 'w-36 h-36',
  xl: 'w-full max-w-[300px] h-64 sm:h-72',
};

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  base,
  accessory,
  costume = 'none',
  theme,
  xp = 0,
  stageOverride,
  size = 'lg',
  interactive = false,
  speaking = false,
  mood = 'happy',
  cheerBurstKey = 0,
  cameraPresetAngle = null,
  onCheer,
}) => {
  const safeBase = normalizeCompanionBase(base);
  const palette = THEME_PALETTES[theme];
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [view, setView] = useState<CharacterView>(() => angleToCharacterView(cameraPresetAngle));
  const [cheerTick, setCheerTick] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartXRef = useRef<number | null>(null);
  const startViewIdxRef = useRef<number>(0);
  const movedRef = useRef<boolean>(false);

  const stage = stageOverride ?? getEvolutionStage(xp).stage;
  const activeView: CharacterView = interactive ? view : 'front';

  // Sync view when CharacterStudio turnaround buttons are clicked
  useEffect(() => {
    if (cameraPresetAngle !== null && cameraPresetAngle !== undefined) {
      setView(angleToCharacterView(cameraPresetAngle));
    }
  }, [cameraPresetAngle]);

  // Preload turnaround views for smooth drag rotation on interactive hero display
  useEffect(() => {
    if (!interactive) return;
    for (const v of VIEW_ORDER) {
      const img = new Image();
      img.src = getCharacterSprite(safeBase, v);
    }
  }, [interactive, safeBase]);

  // Trigger cheer burst when external key increments
  useEffect(() => {
    if (cheerBurstKey > 0) {
      setCheerTick((c) => c + 1);
    }
  }, [cheerBurstKey]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    dragStartXRef.current = e.clientX;
    startViewIdxRef.current = VIEW_ORDER.indexOf(view);
    movedRef.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 10) {
      movedRef.current = true;
    }
    const steps = Math.round(dx / 42);
    if (steps !== 0) {
      const len = VIEW_ORDER.length;
      const nextIdx = (((startViewIdxRef.current - steps) % len) + len) % len;
      setView(VIEW_ORDER[nextIdx]);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if capture was already released
    }
    const wasTap = !movedRef.current;
    dragStartXRef.current = null;
    setIsDragging(false);
    if (wasTap) {
      setCheerTick((c) => c + 1);
      onCheer?.();
    }
  };

  const idleAnimate = shouldReduceMotion
    ? undefined
    : speaking
      ? { y: [0, -5, 0], scale: [1, 1.035, 1] }
      : mood === 'thoughtful'
        ? { y: [0, -2, 0], rotate: [-2.2, 2.2, -2.2] }
        : mood === 'motivating'
          ? { y: [0, -7, 0, -3.5, 0], scale: [1, 1.045, 1, 1.02, 1] }
          : { y: [0, -4.5, 0], rotate: [0, 1.6, 0, -1.6, 0], scale: [1, 1.02, 1] };

  const idleTransition = shouldReduceMotion
    ? undefined
    : speaking
      ? { duration: 0.62, repeat: Infinity, ease: 'easeInOut' as const }
      : mood === 'thoughtful'
        ? { duration: 3.8, repeat: Infinity, ease: 'easeInOut' as const }
        : mood === 'motivating'
          ? { duration: 1.45, repeat: Infinity, ease: 'easeInOut' as const }
          : { duration: 2.5, repeat: Infinity, ease: 'easeInOut' as const };

  const moodBadgeStyle =
    mood === 'happy'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
      : mood === 'thoughtful'
        ? 'border-blue-300 bg-blue-50 text-blue-700'
        : 'border-amber-300 bg-amber-50 text-amber-700';

  const moodMicroAnimate = shouldReduceMotion
    ? undefined
    : mood === 'happy'
      ? { scale: [1, 1.15, 1], rotate: [0, 8, -8, 0] }
      : mood === 'thoughtful'
        ? { y: [0, -2, 0], opacity: [0.85, 1, 0.85] }
        : { scale: [1, 1.18, 1], y: [0, -2.5, 0] };

  const spriteUrl = getCharacterSprite(safeBase, activeView);

  return (
    <div
      aria-label={`${safeBase}-${mood}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`${SIZE_MAP[size]} relative rounded-2xl flex items-center justify-center shrink-0 border-2 select-none touch-pan-y transition-colors duration-200 ${
        interactive ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
      }`}
      style={{
        background: `radial-gradient(circle at 50% 34%, #FFFFFF 0%, ${palette.bg} 50%, ${palette.bgSoft} 82%, ${palette.bgDeep} 100%)`,
        borderColor: `${palette.ring}55`,
        boxShadow:
          size === 'xl'
            ? `0 10px 28px -12px ${palette.pedestal}, inset 0 1px 0 rgba(255,255,255,0.85)`
            : undefined,
        touchAction: interactive ? 'none' : 'auto',
      }}
    >
      {/* Evolution stage indicator badge in top-right corner for md+ sizes */}
      {size !== 'sm' && (
        <span
          className="absolute -top-2 -right-2 z-30 inline-flex items-center justify-center gap-0.5 min-w-[24px] h-6 px-1.5 rounded-lg border text-[10px] font-mono font-bold tabular-nums shadow-xs bg-white pointer-events-none"
          style={{ borderColor: palette.ring, color: palette.text }}
        >
          {stage === 4 && <Crown className="w-3 h-3 text-amber-500" />}
          Sv.{stage}
        </span>
      )}

      {/* Subtle mood micro-animation indicator in bottom-left corner */}
      <motion.span
        key={mood}
        animate={moodMicroAnimate}
        transition={
          shouldReduceMotion
            ? undefined
            : {
                duration: mood === 'thoughtful' ? 2.6 : 1.4,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className={`absolute -bottom-1.5 -left-1.5 z-30 inline-flex items-center justify-center rounded-lg border shadow-xs pointer-events-none ${moodBadgeStyle} ${
          size === 'sm' ? 'w-5 h-5' : 'w-6 h-6'
        }`}
      >
        {mood === 'happy' ? (
          <Sparkles className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        ) : mood === 'thoughtful' ? (
          <Lightbulb className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        ) : (
          <Flame className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        )}
      </motion.span>

      {/* Evolution Stage 2+ compact star medallion in bottom-right corner on lg/xl sizes */}
      {(size === 'lg' || size === 'xl') && stage >= 2 && (
        <span
          className="absolute -bottom-1.5 right-1.5 z-30 w-6 h-6 rounded-lg border border-amber-300 bg-amber-50 text-amber-600 inline-flex items-center justify-center shadow-xs pointer-events-none"
          aria-hidden="true"
        >
          <Star className="w-3.5 h-3.5 fill-amber-400" />
        </span>
      )}

      {/* Evolution Stage 3+ subtle aura ring behind sprite */}
      {stage >= 3 && (
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full border-2 border-dashed pointer-events-none opacity-65"
          style={{ borderColor: stage === 4 ? '#F59E0B' : palette.accent }}
        />
      )}

      {/* Studio Pedestal Ground Shadow */}
      {size !== 'sm' && (
        <div
          aria-hidden="true"
          className="absolute bottom-[7%] left-1/2 -translate-x-1/2 w-[68%] h-[11%] rounded-[50%] pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at center, rgba(15,23,42,0.22) 0%, ${palette.pedestal} 58%, transparent 78%)`,
          }}
        />
      )}

      {/* Character Sprite + Pixel-Aligned Back/Front Costume & Accessory Overlays */}
      <motion.div
        className={`relative z-10 w-full h-full flex items-end justify-center ${
          size === 'sm' ? 'p-0.5' : size === 'md' ? 'p-1' : 'p-2 pb-[6%]'
        }`}
        animate={idleAnimate}
        transition={idleTransition}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${safeBase}-${activeView}-${cheerTick}`}
            initial={
              cheerTick > 0 && !shouldReduceMotion
                ? { y: 12, scale: 0.92 }
                : shouldReduceMotion
                  ? false
                  : { opacity: 0.72, scale: 0.96 }
            }
            animate={
              cheerTick > 0 && !shouldReduceMotion
                ? { y: [0, -18, 0], scale: [1, 1.07, 1], opacity: 1 }
                : { y: 0, scale: 1, opacity: 1 }
            }
            exit={shouldReduceMotion ? undefined : { opacity: 0.6, scale: 0.95 }}
            transition={{
              duration: cheerTick > 0 ? 0.45 : 0.16,
              ease: 'easeOut',
            }}
            className="relative w-full h-full flex items-end justify-center"
          >
            {/* Back layer (capes, aura stars, speed lines) */}
            <div className="absolute inset-0 z-0 pointer-events-none">
              <CharacterBackOverlay
                base={safeBase}
                view={activeView}
                costume={costume}
                accessory={accessory}
                palette={palette}
                stage={stage}
              />
            </div>

            {/* Real PNG/WebP Character Sprite */}
            <img
              src={spriteUrl}
              alt={safeBase}
              draggable={false}
              className="relative z-10 w-full h-full object-contain object-bottom drop-shadow-[0_6px_12px_rgba(15,23,42,0.12)] pointer-events-none"
            />

            {/* Front layer (costumes, glasses, hats, headphones, helmet, crown) */}
            <div className="absolute inset-0 z-20 pointer-events-none">
              <CharacterFrontOverlay
                base={safeBase}
                view={activeView}
                costume={costume}
                accessory={accessory}
                palette={palette}
                stage={stage}
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Joyful sparkle burst on tap-to-cheer */}
      {cheerTick > 0 && !shouldReduceMotion && size !== 'sm' && (
        <motion.div
          key={`burst-${cheerTick}`}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 1, 0], scale: [0.7, 1.2, 1.35] }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="absolute inset-0 pointer-events-none z-30 flex items-start justify-center pt-3"
        >
          <Sparkles className="w-6 h-6 text-amber-400 drop-shadow-xs" />
        </motion.div>
      )}
    </div>
  );
};
