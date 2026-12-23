import React from 'react';
import type { AccessoryId, CompanionBase, CostumeId } from '../types';
import type { CharacterView } from '../utils/characterAssets';
import { CHARACTER_ANCHORS, type ThemePalette } from '../utils/characterRig';

interface OverlayProps {
  base: CompanionBase;
  view: CharacterView;
  costume: CostumeId;
  accessory: AccessoryId;
  palette: ThemePalette;
  stage: 1 | 2 | 3 | 4;
}

function getHeadX(base: CompanionBase, view: CharacterView): number {
  const a = CHARACTER_ANCHORS[base];
  if (view === 'left') return a.leftHeadX;
  if (view === 'right') return a.rightHeadX;
  return a.cx;
}

/**
 * Rendered behind the character PNG sprite (flowing capes, space aura stars, wizard aura).
 */
export const CharacterBackOverlay: React.FC<OverlayProps> = ({
  base,
  view,
  costume,
  accessory,
  palette,
}) => {
  const a = CHARACTER_ANCHORS[base];
  const hasCape = accessory === 'cape' || costume === 'superhero';
  const capeColor = costume === 'superhero' ? '#DC2626' : palette.ring;
  const capeDark = costume === 'superhero' ? '#991B1B' : palette.text;
  const cx = getHeadX(base, view);

  return (
    <svg
      viewBox="0 0 420 420"
      preserveAspectRatio="xMidYMax meet"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      {/* Subtle themed costume ambiance behind sprite */}
      {costume === 'astronaut' && (
        <g>
          <circle cx="72" cy="86" r="3.5" fill="#38BDF8" opacity="0.7" />
          <circle cx="348" cy="108" r="4" fill="#FBBF24" opacity="0.78" />
          <circle cx="94" cy="212" r="2.5" fill="#818CF8" opacity="0.65" />
          <circle cx="332" cy="238" r="3" fill="#38BDF8" opacity="0.6" />
          <path
            d="M336 62 L339 70 L347 73 L339 76 L336 84 L333 76 L325 73 L333 70 Z"
            fill="#FBBF24"
            opacity="0.82"
          />
          <path
            d="M78 136 L80 142 L86 144 L80 146 L78 152 L76 146 L70 144 L76 142 Z"
            fill="#60A5FA"
            opacity="0.75"
          />
        </g>
      )}

      {costume === 'wizard' && (
        <g>
          <path
            d="M84 92 L87 101 L96 104 L87 107 L84 116 L81 107 L72 104 L81 101 Z"
            fill="#FACC15"
            opacity="0.88"
          />
          <path
            d="M338 118 L340.5 125 L348 127.5 L340.5 130 L338 137 L335.5 130 L328 127.5 L335.5 125 Z"
            fill="#C084FC"
            opacity="0.85"
          />
          <circle cx="102" cy="166" r="3" fill="#A855F7" opacity="0.55" />
          <circle cx="322" cy="186" r="3.5" fill="#FDE047" opacity="0.75" />
        </g>
      )}

      {costume === 'superhero' && (
        <g opacity="0.45">
          <line x1="56" y1="112" x2="102" y2="146" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
          <line x1="364" y1="112" x2="318" y2="146" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <line x1="48" y1="208" x2="96" y2="218" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="372" y1="208" x2="324" y2="218" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {/* Flowing Hero Cape draped behind shoulders */}
      {hasCape && view !== 'back' && (
        <g>
          {view === 'front' ? (
            <>
              <path
                d={`M${cx - a.chestW * 0.56} ${a.neckY + 8} Q${cx - a.chestW * 1.15} ${a.chestY + 34} ${cx - a.chestW * 1.28} ${Math.min(392, a.chestY + 102)} Q${cx} ${Math.min(386, a.chestY + 86)} ${cx + a.chestW * 1.28} ${Math.min(392, a.chestY + 102)} Q${cx + a.chestW * 1.15} ${a.chestY + 34} ${cx + a.chestW * 0.56} ${a.neckY + 8} Z`}
                fill={capeColor}
                stroke={capeDark}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path
                d={`M${cx - a.chestW * 0.35} ${a.neckY + 16} Q${cx - a.chestW * 0.72} ${a.chestY + 52} ${cx - a.chestW * 0.8} ${Math.min(384, a.chestY + 94)}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                opacity="0.22"
                strokeLinecap="round"
              />
            </>
          ) : view === 'left' ? (
            <path
              d={`M${cx + 20} ${a.neckY + 10} Q${cx + 122} ${a.chestY + 18} ${Math.min(398, cx + 168)} ${Math.min(378, a.chestY + 86)} Q${cx + 96} ${Math.min(372, a.chestY + 70)} ${cx + 26} ${a.chestY + 46} Z`}
              fill={capeColor}
              stroke={capeDark}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d={`M${cx - 20} ${a.neckY + 10} Q${cx - 122} ${a.chestY + 18} ${Math.max(22, cx - 168)} ${Math.min(378, a.chestY + 86)} Q${cx - 96} ${Math.min(372, a.chestY + 70)} ${cx - 26} ${a.chestY + 46} Z`}
              fill={capeColor}
              stroke={capeDark}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
        </g>
      )}
    </svg>
  );
};

/**
 * Rendered directly over the character PNG sprite in exact 420x420 aligned space.
 */
export const CharacterFrontOverlay: React.FC<OverlayProps> = ({
  base,
  view,
  costume,
  accessory,
  palette,
  stage,
}) => {
  const a = CHARACTER_ANCHORS[base];
  const cx = getHeadX(base, view);
  const isFront = view === 'front';
  const isBack = view === 'back';
  const isSide = view === 'left' || view === 'right';
  const sideDir = view === 'left' ? -1 : 1;

  const hasCape = accessory === 'cape' || costume === 'superhero';
  const capeColor = costume === 'superhero' ? '#DC2626' : palette.ring;
  const capeDark = costume === 'superhero' ? '#991B1B' : palette.text;
  const hatBlocksCrown = accessory === 'grad_cap' || accessory === 'explorer_hat';

  return (
    <svg
      viewBox="0 0 420 420"
      preserveAspectRatio="xMidYMax meet"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      {/* Back-view draped cape */}
      {hasCape && isBack && (
        <g>
          <path
            d={`M${cx - a.chestW * 0.52} ${a.neckY + 6} L${cx + a.chestW * 0.52} ${a.neckY + 6} Q${cx + a.chestW * 0.94} ${a.chestY + 42} ${cx + a.chestW * 1.02} ${Math.min(382, a.chestY + 90)} Q${cx} ${Math.min(370, a.chestY + 74)} ${cx - a.chestW * 1.02} ${Math.min(382, a.chestY + 90)} Q${cx - a.chestW * 0.94} ${a.chestY + 42} ${cx - a.chestW * 0.52} ${a.neckY + 6} Z`}
            fill={capeColor}
            stroke={capeDark}
            strokeWidth="3.5"
            strokeLinejoin="round"
            opacity="0.94"
          />
          {costume === 'superhero' && (
            <polygon
              points={`${cx},${a.chestY - 14} ${cx + 8},${a.chestY + 4} ${cx + 26},${a.chestY + 6} ${cx + 12},${a.chestY + 18} ${cx + 16},${a.chestY + 36} ${cx},${a.chestY + 26} ${cx - 16},${a.chestY + 36} ${cx - 12},${a.chestY + 18} ${cx - 26},${a.chestY + 6} ${cx - 8},${a.chestY + 4}`}
              fill="#FACC15"
              stroke="#B45309"
              strokeWidth="2"
            />
          )}
        </g>
      )}

      {/* ============ COSTUMES ============ */}
      {costume === 'scientist' && isFront && (
        <g>
          {/* Crisp White Lab Coat Lapels */}
          <path
            d={`M${a.cx - a.chestW * 0.52} ${a.neckY + 4} L${a.cx - 8} ${a.neckY + 36} L${a.cx - 10} ${a.chestY + 48} L${a.cx - a.chestW * 0.58} ${a.chestY + 38} Z`}
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d={`M${a.cx + a.chestW * 0.52} ${a.neckY + 4} L${a.cx + 8} ${a.neckY + 36} L${a.cx + 10} ${a.chestY + 48} L${a.cx + a.chestW * 0.58} ${a.chestY + 38} Z`}
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Blue Collar Bowtie */}
          <polygon
            points={`${a.cx - 14},${a.neckY + 10} ${a.cx},${a.neckY + 18} ${a.cx - 14},${a.neckY + 26}`}
            fill="#2563EB"
          />
          <polygon
            points={`${a.cx + 14},${a.neckY + 10} ${a.cx},${a.neckY + 18} ${a.cx + 14},${a.neckY + 26}`}
            fill="#2563EB"
          />
          <circle cx={a.cx} cy={a.neckY + 18} r="5" fill="#1D4ED8" />
          {/* Pocket + Blue Pen */}
          <rect
            x={a.cx + a.chestW * 0.16}
            y={a.chestY - 4}
            width="28"
            height="24"
            rx="4"
            fill="#EFF6FF"
            stroke="#3B82F6"
            strokeWidth="2.4"
          />
          <line
            x1={a.cx + a.chestW * 0.16 + 10}
            y1={a.chestY - 14}
            x2={a.cx + a.chestW * 0.16 + 10}
            y2={a.chestY + 4}
            stroke="#DC2626"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <line
            x1={a.cx + a.chestW * 0.16 + 19}
            y1={a.chestY - 12}
            x2={a.cx + a.chestW * 0.16 + 19}
            y2={a.chestY + 4}
            stroke="#2563EB"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      )}

      {costume === 'scientist' && isBack && (
        <g>
          <path
            d={`M${cx - a.chestW * 0.52} ${a.neckY + 6} L${cx + a.chestW * 0.52} ${a.neckY + 6} L${cx + a.chestW * 0.6} ${a.chestY + 42} Q${cx} ${a.chestY + 48} ${cx - a.chestW * 0.6} ${a.chestY + 42} Z`}
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line
            x1={cx}
            y1={a.neckY + 14}
            x2={cx}
            y2={a.chestY + 44}
            stroke="#CBD5E1"
            strokeWidth="2.5"
          />
          <rect
            x={cx - a.chestW * 0.44}
            y={a.chestY + 10}
            width={a.chestW * 0.88}
            height="10"
            rx="4"
            fill="#E2E8F0"
            stroke="#94A3B8"
            strokeWidth="2"
          />
        </g>
      )}

      {costume === 'scientist' && isSide && (
        <g>
          <path
            d={`M${cx - sideDir * 12} ${a.neckY + 10} L${cx + sideDir * 32} ${a.neckY + 16} L${cx + sideDir * 36} ${a.chestY + 38} L${cx - sideDir * 24} ${a.chestY + 36} Z`}
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="2.8"
            strokeLinejoin="round"
            opacity="0.92"
          />
          <rect
            x={cx + sideDir * 8 - 10}
            y={a.chestY + 4}
            width="20"
            height="16"
            rx="3"
            fill="#EFF6FF"
            stroke="#3B82F6"
            strokeWidth="2"
          />
        </g>
      )}

      {costume === 'astronaut' && (
        <g>
          {/* Metallic Space Collar Ring */}
          {isFront && (
            <ellipse
              cx={a.cx}
              cy={a.neckY + 10}
              rx={a.headW * 0.48}
              ry="14"
              fill="#E2E8F0"
              stroke="#64748B"
              strokeWidth="3.5"
            />
          )}
          {/* Chest Life-Support Badge */}
          {isFront && (
            <g transform={`translate(${a.cx - 32}, ${a.chestY - 16})`}>
              <rect
                x="0"
                y="0"
                width="64"
                height="40"
                rx="9"
                fill="#F8FAFC"
                stroke="#475569"
                strokeWidth="3.2"
              />
              <circle cx="16" cy="20" r="6" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
              <circle cx="32" cy="20" r="6" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
              <circle cx="48" cy="20" r="6" fill="#10B981" stroke="#047857" strokeWidth="2" />
            </g>
          )}
          {/* Glass Space Helmet Dome */}
          <circle
            cx={cx}
            cy={a.helmetCenterY}
            r={a.helmetR}
            fill="rgba(186, 230, 253, 0.14)"
            stroke="rgba(148, 163, 184, 0.85)"
            strokeWidth="5"
          />
          <circle
            cx={cx}
            cy={a.helmetCenterY}
            r={a.helmetR - 6}
            fill="none"
            stroke="rgba(255, 255, 255, 0.65)"
            strokeWidth="2.5"
          />
          {/* Curved Specular Reflection Glint */}
          <path
            d={`M${cx - a.helmetR * 0.68} ${a.helmetCenterY - a.helmetR * 0.16} A${a.helmetR * 0.72} ${a.helmetR * 0.72} 0 0 1 ${cx - a.helmetR * 0.22} ${a.helmetCenterY - a.helmetR * 0.7}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      )}

      {costume === 'superhero' && isFront && (
        <g>
          {/* Golden Utility Belt */}
          <rect
            x={a.cx - a.chestW * 0.56}
            y={a.chestY + 26}
            width={a.chestW * 1.12}
            height="14"
            rx="6"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2.8"
          />
          <rect
            x={a.cx - 14}
            y={a.chestY + 23}
            width="28"
            height="20"
            rx="5"
            fill="#FEF08A"
            stroke="#B45309"
            strokeWidth="2.8"
          />
          {/* Hero Star Emblem */}
          <polygon
            points={`${a.cx},${a.chestY - 26} ${a.cx + 9},${a.chestY - 6} ${a.cx + 30},${a.chestY - 4} ${a.cx + 14},${a.chestY + 9} ${a.cx + 18},${a.chestY + 28} ${a.cx},${a.chestY + 18} ${a.cx - 18},${a.chestY + 28} ${a.cx - 14},${a.chestY + 9} ${a.cx - 30},${a.chestY - 4} ${a.cx - 9},${a.chestY - 6}`}
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Shoulder Clasp */}
          <circle cx={a.cx - a.chestW * 0.38} cy={a.neckY + 12} r="7" fill="#FACC15" stroke="#B45309" strokeWidth="2.4" />
          <circle cx={a.cx + a.chestW * 0.38} cy={a.neckY + 12} r="7" fill="#FACC15" stroke="#B45309" strokeWidth="2.4" />
        </g>
      )}

      {costume === 'superhero' && isSide && (
        <g>
          <rect
            x={cx - 32}
            y={a.chestY + 24}
            width="64"
            height="12"
            rx="5"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2.6"
          />
          <circle
            cx={cx + sideDir * 12}
            cy={a.neckY + 12}
            r="6.5"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2.2"
          />
        </g>
      )}

      {costume === 'wizard' && (
        <g>
          {/* Starry Purple Collar Scarf */}
          {isFront && (
            <g>
              <path
                d={`M${a.cx - a.chestW * 0.56} ${a.neckY + 2} Q${a.cx} ${a.neckY + 28} ${a.cx + a.chestW * 0.56} ${a.neckY + 2} L${a.cx + a.chestW * 0.64} ${a.neckY + 28} Q${a.cx} ${a.neckY + 56} ${a.cx - a.chestW * 0.64} ${a.neckY + 28} Z`}
                fill="#6D28D9"
                stroke="#4C1D95"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <polygon
                points={`${a.cx},${a.neckY + 16} ${a.cx + 6},${a.neckY + 28} ${a.cx + 18},${a.neckY + 29} ${a.cx + 9},${a.neckY + 37} ${a.cx + 11},${a.neckY + 48} ${a.cx},${a.neckY + 42} ${a.cx - 11},${a.neckY + 48} ${a.cx - 9},${a.neckY + 37} ${a.cx - 18},${a.neckY + 29} ${a.cx - 6},${a.neckY + 28}`}
                fill="#FDE047"
                stroke="#CA8A04"
                strokeWidth="2"
              />
            </g>
          )}
          {/* Pointed Wizard Hat (if no grad/explorer hat covers crown) */}
          {!hatBlocksCrown && (
            <g transform={`translate(${cx}, ${a.crownY})`}>
              <ellipse cx="0" cy="4" rx={Math.max(46, a.headW * 0.42)} ry="13" fill="#6D28D9" stroke="#4C1D95" strokeWidth="3.2" />
              <path
                d="M-38 2 Q-20 -44 12 -74 Q22 -36 38 2 Z"
                fill="#7C3AED"
                stroke="#4C1D95"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path d="M-28 -6 Q0 2 28 -6" fill="none" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
              <polygon
                points="2,-36 5,-28 13,-28 7,-23 9,-15 2,-20 -5,-15 -3,-23 -9,-28 -1,-28"
                fill="#FDE047"
              />
            </g>
          )}
        </g>
      )}

      {costume === 'athlete' && isFront && (
        <g>
          {/* Sporty Jersey Bib */}
          <path
            d={`M${a.cx - a.chestW * 0.44} ${a.neckY + 8} L${a.cx - a.chestW * 0.48} ${a.chestY + 36} Q${a.cx} ${a.chestY + 44} ${a.cx + a.chestW * 0.48} ${a.chestY + 36} L${a.cx + a.chestW * 0.44} ${a.neckY + 8} Q${a.cx} ${a.neckY + 26} ${a.cx - a.chestW * 0.44} ${a.neckY + 8} Z`}
            fill="#059669"
            stroke="#064E3B"
            strokeWidth="3"
          />
          {/* White Athletic Stripes */}
          <line
            x1={a.cx - a.chestW * 0.44}
            y1={a.neckY + 18}
            x2={a.cx - a.chestW * 0.46}
            y2={a.chestY + 30}
            stroke="#FFFFFF"
            strokeWidth="4"
            opacity="0.7"
          />
          <line
            x1={a.cx + a.chestW * 0.44}
            y1={a.neckY + 18}
            x2={a.cx + a.chestW * 0.46}
            y2={a.chestY + 30}
            stroke="#FFFFFF"
            strokeWidth="4"
            opacity="0.7"
          />
          {/* Crisp 4A Jersey Badge */}
          <rect
            x={a.cx - 24}
            y={a.chestY - 14}
            width="48"
            height="38"
            rx="8"
            fill="#FFFFFF"
            stroke="#D1FAE5"
            strokeWidth="2.4"
          />
          <text
            x={a.cx}
            y={a.chestY + 14}
            textAnchor="middle"
            fontSize="24"
            fontWeight="800"
            fill="#059669"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            4A
          </text>
        </g>
      )}

      {costume === 'athlete' && isBack && (
        <g>
          <path
            d={`M${cx - a.chestW * 0.48} ${a.neckY + 8} L${cx + a.chestW * 0.48} ${a.neckY + 8} L${cx + a.chestW * 0.52} ${a.chestY + 38} Q${cx} ${a.chestY + 46} ${cx - a.chestW * 0.52} ${a.chestY + 38} Z`}
            fill="#059669"
            stroke="#064E3B"
            strokeWidth="3"
          />
          <text
            x={cx}
            y={a.chestY + 14}
            textAnchor="middle"
            fontSize="28"
            fontWeight="800"
            fill="#FFFFFF"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            4A
          </text>
        </g>
      )}

      {costume === 'athlete' && isSide && (
        <g>
          <path
            d={`M${cx - sideDir * 14} ${a.neckY + 10} L${cx + sideDir * 28} ${a.neckY + 12} L${cx + sideDir * 30} ${a.chestY + 34} L${cx - sideDir * 18} ${a.chestY + 34} Z`}
            fill="#059669"
            stroke="#064E3B"
            strokeWidth="2.6"
          />
          <line
            x1={cx + sideDir * 6}
            y1={a.neckY + 16}
            x2={cx + sideDir * 8}
            y2={a.chestY + 30}
            stroke="#FFFFFF"
            strokeWidth="4"
            opacity="0.75"
          />
        </g>
      )}

      {/* ============ ACCESSORIES ============ */}
      {accessory === 'cape' && costume !== 'superhero' && isFront && (
        <g>
          {/* Gold Clasp Button holding themed cape at neck */}
          <circle cx={a.cx} cy={a.neckY + 12} r="9" fill="#FACC15" stroke="#B45309" strokeWidth="2.6" />
          <circle cx={a.cx} cy={a.neckY + 12} r="4" fill="#FEF08A" />
        </g>
      )}

      {accessory === 'glasses' && !isBack && (
        <g>
          {isFront ? (
            <g>
              {/* Left & Right Round Scholar Lenses */}
              <circle
                cx={a.cx - a.eyeHalfSep}
                cy={a.eyeY}
                r={a.eyeR}
                fill="rgba(224, 242, 254, 0.22)"
                stroke="#0F172A"
                strokeWidth="5.5"
              />
              <circle
                cx={a.cx + a.eyeHalfSep}
                cy={a.eyeY}
                r={a.eyeR}
                fill="rgba(224, 242, 254, 0.22)"
                stroke="#0F172A"
                strokeWidth="5.5"
              />
              {/* Lens Glints */}
              <line
                x1={a.cx - a.eyeHalfSep - a.eyeR * 0.42}
                y1={a.eyeY - a.eyeR * 0.35}
                x2={a.cx - a.eyeHalfSep - a.eyeR * 0.12}
                y2={a.eyeY - a.eyeR * 0.56}
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.78"
              />
              <line
                x1={a.cx + a.eyeHalfSep - a.eyeR * 0.42}
                y1={a.eyeY - a.eyeR * 0.35}
                x2={a.cx + a.eyeHalfSep - a.eyeR * 0.12}
                y2={a.eyeY - a.eyeR * 0.56}
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.78"
              />
              {/* Bridge */}
              <path
                d={`M${a.cx - a.eyeHalfSep + a.eyeR - 1} ${a.eyeY - 2} Q${a.cx} ${a.eyeY - 9} ${a.cx + a.eyeHalfSep - a.eyeR + 1} ${a.eyeY - 2}`}
                fill="none"
                stroke="#0F172A"
                strokeWidth="5.2"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g>
              {/* Side Profile Lens + Temple Arm */}
              <ellipse
                cx={cx + sideDir * 30}
                cy={a.eyeY}
                rx={a.eyeR * 0.72}
                ry={a.eyeR * 0.94}
                fill="rgba(224, 242, 254, 0.25)"
                stroke="#0F172A"
                strokeWidth="5"
              />
              <line
                x1={cx + sideDir * (30 - a.eyeR * 0.7)}
                y1={a.eyeY - 2}
                x2={cx - sideDir * 34}
                y2={a.eyeY - 4}
                stroke="#0F172A"
                strokeWidth="4.8"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      )}

      {accessory === 'grad_cap' && (
        <g transform={`translate(${cx}, ${a.crownY})`}>
          {/* Cap Base */}
          <rect
            x="-32"
            y="-14"
            width="64"
            height="22"
            rx="6"
            fill="#1E293B"
            stroke="#0F172A"
            strokeWidth="3"
          />
          {/* Mortarboard Diamond Top */}
          <polygon
            points="0,-42 64,-18 0,4 -64,-18"
            fill="#0F172A"
            stroke="#334155"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Golden Button & Tassel */}
          <circle cx="0" cy="-18" r="5" fill="#FACC15" />
          <path
            d="M0 -18 L48 -12 L48 24"
            fill="none"
            stroke="#FACC15"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="28" r="6" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
        </g>
      )}

      {accessory === 'explorer_hat' && (
        <g transform={`translate(${cx}, ${a.crownY + 4})`}>
          {/* Wide Hat Brim */}
          <ellipse
            cx="0"
            cy="-2"
            rx={Math.max(54, a.headW * 0.42)}
            ry="15"
            fill="#D97706"
            stroke="#78350F"
            strokeWidth="3.2"
          />
          {/* Rounded Crown */}
          <path
            d="M-38 -4 Q-36 -46 0 -46 Q36 -46 38 -4 Z"
            fill="#F59E0B"
            stroke="#78350F"
            strokeWidth="3.2"
          />
          {/* Hat Band + Brass Emblem */}
          <rect x="-37" y="-15" width="74" height="11" rx="3" fill="#78350F" />
          <circle cx="0" cy="-9.5" r="5.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.8" />
        </g>
      )}

      {accessory === 'headphones' && (
        <g>
          {isFront || isBack ? (
            <g>
              {/* Curved Headband */}
              <path
                d={`M${a.cx - a.headW * 0.48} ${a.eyeY - 2} A${a.headW * 0.48} ${Math.max(66, a.eyeY - a.crownY + 6)} 0 0 1 ${a.cx + a.headW * 0.48} ${a.eyeY - 2}`}
                fill="none"
                stroke={palette.ring}
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Left & Right Earcups */}
              <rect
                x={a.cx - a.headW * 0.48 - 14}
                y={a.eyeY - 20}
                width="24"
                height="46"
                rx="11"
                fill="#1E293B"
                stroke={palette.accent}
                strokeWidth="3.5"
              />
              <rect
                x={a.cx + a.headW * 0.48 - 10}
                y={a.eyeY - 20}
                width="24"
                height="46"
                rx="11"
                fill="#1E293B"
                stroke={palette.accent}
                strokeWidth="3.5"
              />
            </g>
          ) : (
            <g>
              <path
                d={`M${cx - sideDir * 6} ${a.eyeY - 8} Q${cx - sideDir * 8} ${a.crownY - 12} ${cx - sideDir * 4} ${a.crownY + 4}`}
                fill="none"
                stroke={palette.ring}
                strokeWidth="10"
                strokeLinecap="round"
              />
              <ellipse
                cx={cx - sideDir * 8}
                cy={a.eyeY + 2}
                rx="22"
                ry="26"
                fill="#1E293B"
                stroke={palette.accent}
                strokeWidth="4"
              />
              <circle
                cx={cx - sideDir * 8}
                cy={a.eyeY + 2}
                r="10"
                fill={palette.ring}
              />
            </g>
          )}
        </g>
      )}

      {/* Evolution Stage 4 Crown (only if no hat covers the crown!) */}
      {stage === 4 && !hatBlocksCrown && costume !== 'wizard' && !isSide && (
        <g transform={`translate(${cx}, ${a.crownY - 4})`}>
          <polygon
            points="-26,8 -20,-18 -8,-4 0,-26 8,-4 20,-18 26,8"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-2" r="4.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
};
