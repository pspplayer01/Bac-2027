import { useState } from 'react';
import type { ThemeId } from '../types';

interface SaintBernardPetProps {
  theme: ThemeId;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'desk';
  sleeping?: boolean;
  celebrating?: boolean;
  interactive?: boolean;
  onPet?: () => void;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-10 h-10',
  sm: 'w-12 h-12',
  md: 'w-16 h-16',
  lg: 'w-20 h-20 sm:w-22 sm:h-22',
  desk: 'w-24 h-24 sm:w-32 sm:h-32',
};

/**
 * Adorable custom-animated SVG Saint Bernard companion pet featuring the classic
 * miniature wooden/gold Alpine rescue barrel with a subtle engraved medical emblem.
 */
export function SaintBernardPet({
  theme,
  name,
  size = 'md',
  sleeping = false,
  celebrating = false,
  interactive = true,
  onPet,
  className = '',
}: SaintBernardPetProps) {
  const [petCount, setPetCount] = useState(0);
  const [perkKey, setPerkKey] = useState(0);
  const [excited, setExcited] = useState(false);

  const handleTap = (e: React.MouseEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    setPetCount((n) => n + 1);
    setPerkKey((k) => k + 1);
    setExcited(true);
    onPet?.();
    window.setTimeout(() => setExcited(false), 1200);
  };

  const isHappy = celebrating || excited;
  const bodyAnim = celebrating ? 'celebrate-hop' : sleeping && !excited ? 'pet-sleep' : 'companion-breathe';

  const renderHearts = () =>
    excited && (
      <g key={`hearts-${petCount}`} aria-hidden="true">
        <path
          className="heart-float"
          d="M28 18 C28 14 23 12 21 15.5 C19 12 14 14 14 18 C14 22.5 21 26.5 21 26.5 C21 26.5 28 22.5 28 18 Z"
          fill="#f43f5e"
          transform="translate(22, -4) scale(0.58)"
        />
        <path
          className="heart-float"
          d="M28 18 C28 14 23 12 21 15.5 C19 12 14 14 14 18 C14 22.5 21 26.5 21 26.5 C21 26.5 28 22.5 28 18 Z"
          fill="#fb7185"
          style={{ animationDelay: '140ms' }}
          transform="translate(52, 2) scale(0.45)"
        />
      </g>
    );

  const renderZzz = () =>
    sleeping && !excited && (
      <g aria-hidden="true" fill="var(--text-muted)" fontWeight="800" fontFamily="Cairo, sans-serif">
        <text x="66" y="24" fontSize="11" className="zzz-float-1">z</text>
        <text x="74" y="16" fontSize="8.5" className="zzz-float-2">z</text>
      </g>
    );

  if (theme === '8bit' || theme === 'fuji8bit') {
    return (
      <button
        type="button"
        onClick={handleTap}
        title={`اضغط لملاطفة ${name}`}
        aria-label={`ملاطفة ${name}`}
        className={`relative inline-flex items-center justify-center shrink-0 ${interactive ? 'cursor-pointer' : ''} ${className}`}
      >
        <svg viewBox="0 0 24 24" className={`${SIZE_MAP[size]} pixel-crisp ${bodyAnim}`}>
          {/* Ground shadow */}
          <rect x="4" y="21" width="16" height="2" fill="rgba(0,0,0,0.28)" />
          {/* Wagging Tail */}
          <g className={isHappy ? 'pet-tail-excited' : 'pet-tail'}>
            <rect x="17" y="13" width="3" height="2" fill="#f6f0dc" />
            <rect x="19" y="11" width="2" height="3" fill="#b4532a" />
          </g>
          {/* Body (cream + caramel patch) */}
          <rect x="6" y="14" width="12" height="6" fill="#f6f0dc" />
          <rect x="11" y="14" width="6" height="4" fill="#b4532a" />
          {/* Paws */}
          <rect x="6" y="20" width="3" height="2" fill="#f6f0dc" />
          <rect x="14" y="20" width="3" height="2" fill="#f6f0dc" />
          {/* Head */}
          <rect x="4" y="7" width="10" height="8" fill="#f6f0dc" />
          {/* Floppy caramel ears */}
          <rect x="3" y="8" width="2" height="5" fill="#9a3412" />
          <rect x="13" y="8" width="2" height="5" fill="#9a3412" />
          {/* Face patches */}
          <rect x="4" y="7" width="3" height="3" fill="#b4532a" />
          <rect x="11" y="7" width="3" height="3" fill="#b4532a" />
          {/* Eyes & Nose */}
          <rect x="6" y="10" width="1" height="1" fill="#1e1b2e" />
          <rect x="11" y="10" width="1" height="1" fill="#1e1b2e" />
          <rect x="8" y="12" width="2" height="1" fill="#1e1b2e" />
          {/* Collar + Tiny Pixel Rescue Barrel with Engraved Cross */}
          <rect x="6" y="14" width="7" height="1" fill="#ff5964" />
          <rect x="7" y="15" width="5" height="4" fill="#d97706" />
          <rect x="8" y="15" width="3" height="4" fill="#fde68a" />
          <rect x="9" y="16" width="1" height="2" fill="#b91c1c" />
          <rect x="8.5" y="16.5" width="2" height="1" fill="#b91c1c" />
          {excited && <rect x="15" y="4" width="2" height="2" fill="#ff5964" />}
          {sleeping && !excited && <rect x="16" y="5" width="2" height="1" fill="#ffd166" />}
        </svg>
      </button>
    );
  }

  const isGhibli = theme === 'ghibli';
  const cream = isGhibli ? '#f5ead6' : '#fffaf2';
  const fur = isGhibli ? '#9f5232' : '#b85c38';
  const furDark = isGhibli ? '#7a3b22' : '#8c4022';
  const barrelWood = isGhibli ? '#9c6334' : '#c08247';
  const barrelBand = isGhibli ? '#d9a441' : '#e5b54b';
  const engraving = isGhibli ? '#5e2b18' : '#7f1d1d';
  const collar = isGhibli ? '#8f3f30' : '#c2410c';

  return (
    <button
      type="button"
      onClick={handleTap}
      title={`اضغط لملاطفة ${name}`}
      aria-label={`ملاطفة ${name}`}
      className={`relative inline-flex items-center justify-center shrink-0 focus:outline-none ${interactive ? 'cursor-pointer' : ''} ${className}`}
    >
      <svg viewBox="0 0 92 86" className={`${SIZE_MAP[size]} overflow-visible ${bodyAnim}`}>
        {/* Ground shadow */}
        <ellipse cx="46" cy="76" rx="28" ry="6" fill="#1e1b2e" opacity="0.14" />

        {/* Wagging fluffy tail */}
        <g className={isHappy ? 'pet-tail-excited' : 'pet-tail'}>
          <path
            d="M66 56 C78 52 84 40 78 34 C72 32 67 42 64 52 Z"
            fill={fur}
          />
          <path d="M77 35 C74 37 72 41 72 45 C75 43 79 39 77 35 Z" fill={cream} />
        </g>

        {/* Body (fluffy cream with warm chestnut saddle) */}
        <ellipse cx="48" cy="59" rx="23" ry="15" fill={cream} stroke={isGhibli ? '#c8b498' : '#e6d7c3'} strokeWidth="1.2" />
        <path
          d="M36 47 C48 44 62 47 68 58 C61 63 45 64 38 56 Z"
          fill={fur}
        />

        {/* Paws */}
        <ellipse cx="32" cy="72" rx="7.5" ry="4.5" fill={cream} stroke={isGhibli ? '#c8b498' : '#e6d7c3'} strokeWidth="1.2" />
        <ellipse cx="56" cy="72" rx="7.5" ry="4.5" fill={cream} stroke={isGhibli ? '#c8b498' : '#e6d7c3'} strokeWidth="1.2" />

        {/* Head Group */}
        <g key={`head-${perkKey}`} className={excited ? 'ear-perk' : ''}>
          {/* Floppy ears */}
          <path d="M18 28 C11 33 11 49 18 52 C23 52 25 40 24 30 Z" fill={furDark} />
          <path d="M52 28 C59 33 59 49 52 52 C47 52 45 40 46 30 Z" fill={furDark} />
          {/* Rounded head */}
          <ellipse cx="35" cy="36" rx="18" ry="16" fill={cream} stroke={isGhibli ? '#c8b498' : '#e6d7c3'} strokeWidth="1.2" />
          {/* Saint Bernard brown eye masks */}
          <path d="M19 32 C20 22 28 20 33 24 C32 31 28 36 20 36 Z" fill={fur} />
          <path d="M51 32 C50 22 42 20 37 24 C38 31 42 36 50 36 Z" fill={fur} />
          {/* White blaze between masks */}
          <path d="M33 22 Q35 20 37 22 L38 38 L32 38 Z" fill={cream} />
          {/* Gentle friendly eyes */}
          {sleeping && !excited ? (
            <>
              <path d="M25 35 Q28 37.5 31 35" fill="none" stroke="#2c221d" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M39 35 Q42 37.5 45 35" fill="none" stroke="#2c221d" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="28" cy="34.5" r="2.2" fill="#231a15" />
              <circle cx="42" cy="34.5" r="2.2" fill="#231a15" />
              <circle cx="28.7" cy="33.8" r="0.8" fill="#ffffff" />
              <circle cx="42.7" cy="33.8" r="0.8" fill="#ffffff" />
            </>
          )}
          {/* Snout, nose & happy tongue */}
          <ellipse cx="35" cy="43" rx="7.5" ry="5.5" fill="#fffdf8" />
          <ellipse cx="35" cy="40.5" rx="3.4" ry="2.2" fill="#2a1f1a" />
          {isHappy ? (
            <>
              <path d="M31.5 44.5 Q35 48 38.5 44.5" fill="none" stroke="#5b3727" strokeWidth="1.4" strokeLinecap="round" />
              <ellipse cx="35" cy="46.5" rx="2.1" ry="2.3" fill="#fb7185" />
            </>
          ) : (
            <path d="M32 44.5 Q35 46.5 38 44.5" fill="none" stroke="#5b3727" strokeWidth="1.4" strokeLinecap="round" />
          )}
        </g>

        {/* Soft Leather Collar */}
        <path d="M22 49 Q35 55 48 49" fill="none" stroke={collar} strokeWidth="4.2" strokeLinecap="round" />

        {/* Signature Alpine Wooden Rescue Barrel with Subtle Engraved Medical Emblem */}
        <g transform="translate(27, 51)">
          {/* Barrel ring connector */}
          <circle cx="8" cy="1" r="2" fill="none" stroke={barrelBand} strokeWidth="1.4" />
          {/* Wooden barrel body */}
          <rect x="0" y="2.5" width="16" height="11.5" rx="4.5" fill={barrelWood} stroke="#5e3a1a" strokeWidth="1" />
          {/* Brushed gold hoops */}
          <line x1="3.4" y1="2.8" x2="3.4" y2="13.7" stroke={barrelBand} strokeWidth="1.5" />
          <line x1="12.6" y1="2.8" x2="12.6" y2="13.7" stroke={barrelBand} strokeWidth="1.5" />
          {/* Subtle Engraved Medical Medallion Plate */}
          <circle cx="8" cy="8.2" r="3.9" fill="#f7e3b2" stroke={barrelBand} strokeWidth="0.8" />
          {/* Crisp engraved cross-and-heart emblem */}
          <rect x="7.1" y="5.6" width="1.8" height="5.2" rx="0.5" fill={engraving} />
          <rect x="5.4" y="7.3" width="5.2" height="1.8" rx="0.5" fill={engraving} />
          <circle cx="8" cy="8.2" r="0.6" fill="#f7e3b2" />
        </g>

        {renderZzz()}
        {renderHearts()}
      </svg>
    </button>
  );
}
