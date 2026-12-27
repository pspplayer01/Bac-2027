import { Eye, EyeOff, Heart, Moon, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CALM_ENCOURAGEMENTS } from '../data/companionQuotes';
import { filterIslamicQuotes } from '../data/islamicQuotes';
import type { CompanionState, CompanionTab, ThemeId } from '../types';

interface BarryTrailProps {
  theme: ThemeId;
  companion: CompanionState;
  sleeping: boolean;
  celebrating: boolean;
  celebrationText: string | null;
  onUpdateCompanion: (patch: Partial<CompanionState>) => void;
  onToggleFavoriteIslamic: (quoteId: string) => void;
  compact?: boolean;
}

type BarryPose = 'walk' | 'sit' | 'sleep';

const BUBBLE_TABS: { id: CompanionTab; label: string }[] = [
  { id: 'islamic', label: 'إلهام إسلامي' },
  { id: 'calm', label: 'تحفيز هادئ' },
];

/**
 * Miniature crisp 32x24 pixel-art Saint Bernard (Barry / باري)
 * rendered at subtle 64x48px along a minimal horizon line.
 * Wooden rescue barrel with a subtle gold medical cross.
 */
function BarryPixelSprite({
  pose,
  frame,
  jumping,
}: {
  pose: BarryPose;
  frame: number;
  jumping: boolean;
}) {
  const f = frame % 2;
  const tailShift = f === 0 ? 0 : -1;

  if (pose === 'sleep') {
    return (
      <svg
        viewBox="0 0 32 24"
        width="64"
        height="48"
        shapeRendering="crispEdges"
        className="pixel-crisp select-none opacity-95"
        aria-hidden="true"
      >
        <rect x="4" y="21" width="24" height="2" fill="rgba(0,0,0,0.3)" />
        <rect x="7" y="13" width="18" height="8" fill="#f5ede0" />
        <rect x="8" y="12" width="16" height="2" fill="#f5ede0" />
        <rect x="13" y="12" width="10" height="5" fill="#9a4d2c" />
        <rect x="15" y="11" width="7" height="2" fill="#b45f36" />
        <rect x="24" y="15" width="4" height="4" fill="#9a4d2c" />
        <rect x="25" y="16" width="3" height="2" fill="#f5ede0" />
        <rect x="5" y="12" width="8" height="7" fill="#f5ede0" />
        <rect x="5" y="11" width="7" height="2" fill="#9a4d2c" />
        <rect x="11" y="12" width="3" height="5" fill="#7c3a1f" />
        <rect x="7" y="15" width="2" height="1" fill="#231917" />
        <rect x="4" y="16" width="2" height="2" fill="#1e1b18" />
        <rect x="8" y="18" width="5" height="2" fill="#a83e32" />
        <rect x="8" y="19" width="4" height="3" fill="#a87036" />
        <rect x="9" y="20" width="2" height="1" fill="#f0c96b" />
        <rect x="4" y="19" width="4" height="2" fill="#f5ede0" />
      </svg>
    );
  }

  if (pose === 'sit') {
    return (
      <svg
        viewBox="0 0 32 24"
        width="64"
        height="48"
        shapeRendering="crispEdges"
        className={`pixel-crisp select-none ${jumping ? 'barry-hop' : ''}`}
        aria-hidden="true"
      >
        <rect x="6" y="21" width="19" height="2" fill="rgba(0,0,0,0.3)" />
        <rect x={22 + tailShift} y="15" width="4" height="3" fill="#9a4d2c" />
        <rect x={24 + tailShift} y="13" width="3" height="3" fill="#f5ede0" />
        <rect x="15" y="14" width="8" height="7" fill="#f5ede0" />
        <rect x="16" y="12" width="6" height="5" fill="#9a4d2c" />
        <rect x="9" y="11" width="8" height="10" fill="#f5ede0" />
        <rect x="9" y="18" width="3" height="4" fill="#f5ede0" />
        <rect x="13" y="18" width="3" height="4" fill="#e6d9c2" />
        <rect x="18" y="20" width="5" height="2" fill="#f5ede0" />
        <rect x="6" y="4" width="10" height="8" fill="#f5ede0" />
        <rect x="6" y="3" width="10" height="2" fill="#9a4d2c" />
        <rect x="11" y="3" width="6" height="4" fill="#9a4d2c" />
        <rect x="7" y="4" width="2" height="5" fill="#fffaf2" />
        <rect x="13" y="6" width="3" height="5" fill="#78371c" />
        <rect x="8" y="7" width="2" height="2" fill="#1e1b18" />
        <rect x="8" y="7" width="1" height="1" fill="#ffffff" />
        <rect x="4" y="8" width="3" height="3" fill="#fffaf2" />
        <rect x="3" y="8" width="2" height="2" fill="#1a1715" />
        {/* Wooden rescue barrel + subtle gold cross */}
        <rect x="7" y="11" width="8" height="2" fill="#a83e32" />
        <rect x="6" y="13" width="6" height="4" fill="#9a6430" />
        <rect x="7" y="13" width="4" height="4" fill="#c08646" />
        <rect x="8.5" y="13.5" width="1" height="3" fill="#f0c96b" />
        <rect x="7.5" y="14.5" width="3" height="1" fill="#f0c96b" />
      </svg>
    );
  }

  const bob = f === 0 ? 0 : -1;
  return (
    <svg
      viewBox="0 0 32 24"
      width="64"
      height="48"
      shapeRendering="crispEdges"
      className={`pixel-crisp select-none ${jumping ? 'barry-hop' : ''}`}
      aria-hidden="true"
    >
      <rect x="5" y="21" width="22" height="2" fill="rgba(0,0,0,0.3)" />
      <rect x="25" y={10 + tailShift} width="4" height="3" fill="#9a4d2c" />
      <rect x="27" y={8 + tailShift} width="3" height="3" fill="#f5ede0" />
      {f === 0 ? (
        <>
          <rect x="10" y="17" width="3" height="5" fill="#e2d4bc" />
          <rect x="13" y="17" width="3" height="4" fill="#f5ede0" />
          <rect x="19" y="17" width="3" height="5" fill="#e2d4bc" />
          <rect x="22" y="16" width="3" height="5" fill="#f5ede0" />
        </>
      ) : (
        <>
          <rect x="8" y="17" width="3" height="5" fill="#f5ede0" />
          <rect x="14" y="17" width="3" height="5" fill="#e2d4bc" />
          <rect x="18" y="17" width="3" height="4" fill="#f5ede0" />
          <rect x="23" y="17" width="3" height="5" fill="#e2d4bc" />
        </>
      )}
      <rect x="9" y={11 + bob} width="16" height="7" fill="#f5ede0" />
      <rect x="8" y={12 + bob} width="18" height="5" fill="#f5ede0" />
      <rect x="14" y={10 + bob} width="10" height="5" fill="#9a4d2c" />
      <rect x="16" y={10 + bob} width="7" height="3" fill="#b86037" />
      <rect x="22" y={12 + bob} width="3" height="5" fill="#9a4d2c" />
      <rect x="4" y={5 + bob} width="10" height="8" fill="#f5ede0" />
      <rect x="4" y={4 + bob} width="9" height="2" fill="#9a4d2c" />
      <rect x="9" y={4 + bob} width="6" height="4" fill="#9a4d2c" />
      <rect x="5" y={5 + bob} width="2" height="4" fill="#fffaf2" />
      <rect x="11" y={6 + bob} width="3" height="5" fill="#78371c" />
      <rect x="6" y={7 + bob} width="2" height="2" fill="#1e1b18" />
      <rect x="6" y={7 + bob} width="1" height="1" fill="#ffffff" />
      <rect x="2" y={8 + bob} width="3" height="3" fill="#fffaf2" />
      <rect x="1" y={8 + bob} width="2" height="2" fill="#1a1715" />
      {/* Wooden rescue barrel + subtle gold cross */}
      <rect x="6" y={11 + bob} width="8" height="2" fill="#a83e32" />
      <rect x="5" y={13 + bob} width="6" height="4" fill="#9a6430" />
      <rect x="6" y={13 + bob} width="4" height="4" fill="#c08646" />
      <rect x="7.5" y={13.5 + bob} width="1" height="3" fill="#f0c96b" />
      <rect x="6.5" y={14.5 + bob} width="3" height="1" fill="#f0c96b" />
    </svg>
  );
}

/**
 * Quiet, miniature roaming pixel Saint Bernard along a whisper-thin horizon line.
 * Keeps ONLY Islamic Inspiration (20 verified entries + favorites) and Calm Encouragement —
 * academic rules live exclusively inside SmartReminderBar.
 */
export function BarryTrail({
  companion,
  sleeping,
  celebrating,
  celebrationText,
  onUpdateCompanion,
  onToggleFavoriteIslamic,
}: BarryTrailProps) {
  const [posPct, setPosPct] = useState(22);
  const [facingRight, setFacingRight] = useState(true);
  const [pose, setPose] = useState<BarryPose>('sit');
  const [walkDurationMs, setWalkDurationMs] = useState(5500);
  const [pixelFrame, setPixelFrame] = useState(0);
  const [jumping, setJumping] = useState(false);
  const [heartBurst, setHeartBurst] = useState(0);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const timerRef = useRef<number | null>(null);
  const posRef = useRef(posPct);
  posRef.current = posPct;

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const isSleeping = sleeping || companion.quietMode;

  useEffect(() => {
    if (prefersReducedMotion || companion.hidden) return;
    const ms = pose === 'walk' ? 280 : 750;
    const id = window.setInterval(() => setPixelFrame((n) => (n + 1) % 2), ms);
    return () => window.clearInterval(id);
  }, [pose, prefersReducedMotion, companion.hidden]);

  useEffect(() => {
    if (isSleeping) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setPose('sleep');
    } else if (pose === 'sleep') {
      setPose('sit');
    }
  }, [isSleeping, pose]);

  useEffect(() => {
    if (!celebrating || companion.hidden) return;
    setJumping(true);
    setHeartBurst((n) => n + 1);
    setBubbleOpen(true);
    const id = window.setTimeout(() => setJumping(false), 900);
    return () => window.clearTimeout(id);
  }, [celebrating, companion.hidden]);

  const scheduleNextRoam = useCallback(() => {
    if (prefersReducedMotion || isSleeping || companion.hidden) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const pauseMs = 9000 + Math.floor(Math.random() * 8000);
    timerRef.current = window.setTimeout(() => {
      const current = posRef.current;
      let target = 12 + Math.random() * 76;
      if (Math.abs(target - current) < 16) {
        target = current > 50 ? 14 + Math.random() * 24 : 62 + Math.random() * 24;
      }
      const dist = Math.abs(target - current);
      const speedMs = Math.max(3800, Math.round(dist * 170));
      setFacingRight(target > current);
      setPose('walk');
      setWalkDurationMs(speedMs);
      setPosPct(target);

      timerRef.current = window.setTimeout(() => {
        setPose('sit');
        scheduleNextRoam();
      }, speedMs + 100);
    }, pauseMs);
  }, [prefersReducedMotion, isSleeping, companion.hidden]);

  useEffect(() => {
    if (prefersReducedMotion || isSleeping || companion.hidden) return;
    scheduleNextRoam();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [prefersReducedMotion, isSleeping, companion.hidden, scheduleNextRoam]);

  const handlePetBarry = () => {
    setJumping(true);
    setHeartBurst((n) => n + 1);
    if (!bubbleOpen) {
      setBubbleOpen(true);
    } else {
      setQuoteIdx((n) => n + 1);
    }
    window.setTimeout(() => setJumping(false), 600);
  };

  const filteredIslamic = useMemo(
    () => filterIslamicQuotes(companion.islamicCategory, companion.favoriteIslamicIds),
    [companion.islamicCategory, companion.favoriteIslamicIds]
  );
  const currentIslamic =
    filteredIslamic.length > 0 ? filteredIslamic[quoteIdx % filteredIslamic.length] : null;
  const currentCalm = CALM_ENCOURAGEMENTS[quoteIdx % CALM_ENCOURAGEMENTS.length];
  const isFav = currentIslamic ? companion.favoriteIslamicIds.includes(currentIslamic.id) : false;

  const clampedBubbleLeft = Math.min(82, Math.max(18, posPct));

  // Hidden miniature restore pill
  if (companion.hidden) {
    return (
      <div className="relative h-8 flex items-center justify-end px-4 sm:px-6 border-t border-[var(--border-color)]/60">
        <button
          type="button"
          onClick={() => onUpdateCompanion({ hidden: false })}
          className="text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>إظهار {companion.petName}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[54px] shrink-0 select-none z-20">
      {/* Whisper-thin minimal horizon line */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[1px]"
        style={{ backgroundColor: 'var(--border-color)' }}
      />

      {/* Compact Translucent Speech Bubble (Islamic Inspiration + Calm Only) */}
      {bubbleOpen && (
        <div
          style={{
            left: `${clampedBubbleLeft}%`,
            transform: 'translateX(-50%)',
            transition: `left ${Math.min(1200, walkDurationMs)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
          className="med-modal-surface absolute bottom-[58px] w-[min(340px,calc(100vw-2rem))] p-3 z-40"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1">
              {BUBBLE_TABS.map((t) => {
                const active = companion.activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onUpdateCompanion({ activeTab: t.id });
                      setQuoteIdx(0);
                    }}
                    className={`px-2.5 py-1 med-pill text-[10.5px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {companion.activeTab === 'islamic' && currentIslamic && (
                <button
                  type="button"
                  onClick={() => onToggleFavoriteIslamic(currentIslamic.id)}
                  aria-label={isFav ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                  className="w-7 h-7 med-pill inline-flex items-center justify-center cursor-pointer"
                  style={{ color: isFav ? 'var(--rose)' : 'var(--text-muted)' }}
                >
                  <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setQuoteIdx((n) => n + 1)}
                aria-label="التالي"
                className="w-7 h-7 med-pill inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateCompanion({ quietMode: !companion.quietMode })}
                aria-label="وضع السكون"
                title={companion.quietMode ? 'إيقاظ باري' : 'وضع السكون'}
                className={`w-7 h-7 med-pill inline-flex items-center justify-center cursor-pointer ${
                  companion.quietMode ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setBubbleOpen(false)}
                aria-label="إغلاق"
                className="w-7 h-7 med-pill inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {celebrating && celebrationText ? (
            <p className="text-xs font-extrabold text-center text-[var(--emerald)]">
              {celebrationText}
            </p>
          ) : companion.activeTab === 'islamic' && currentIslamic ? (
            <div className="text-center space-y-1">
              <p className="font-quran text-[15.5px] leading-relaxed text-[var(--text-primary)]">
                {currentIslamic.text}
              </p>
              <p className="text-[10px] font-bold text-[var(--text-muted)]">{currentIslamic.source}</p>
            </div>
          ) : (
            <p className="text-xs font-bold leading-relaxed text-center text-[var(--text-primary)]">
              {currentCalm}
            </p>
          )}
        </div>
      )}

      {/* Subtle 1-tap Sleep / Hide Controls on the far left of the horizon line */}
      <div className="absolute left-4 bottom-2 flex items-center gap-1.5 z-30">
        <button
          type="button"
          onClick={() => onUpdateCompanion({ quietMode: !companion.quietMode })}
          title={companion.quietMode ? 'إيقاظ باري' : 'وضع السكون'}
          aria-label={companion.quietMode ? 'إيقاظ باري' : 'وضع سكون باري'}
          className="w-7 h-7 med-pill hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <Moon className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setBubbleOpen(false);
            onUpdateCompanion({ hidden: true });
          }}
          title="إخفاء باري"
          aria-label="إخفاء باري"
          className="w-7 h-7 med-pill hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <EyeOff className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Miniature Roaming Pixel Barry */}
      <div
        dir="ltr"
        style={{
          left: `${posPct}%`,
          transform: 'translateX(-50%)',
          transition: prefersReducedMotion ? 'none' : `left ${walkDurationMs}ms linear`,
        }}
        className="absolute bottom-[2px] z-30 flex flex-col items-center"
      >
        {heartBurst > 0 && (
          <div key={`hearts-${heartBurst}`} className="pointer-events-none relative w-full h-0">
            <span className="absolute -top-4 left-1/2 -translate-x-4 text-xs heart-float">❤️</span>
          </div>
        )}

        {pose === 'sleep' && (
          <div
            className="pointer-events-none absolute top-0 -right-4 flex items-end gap-0.5 text-[var(--text-muted)] font-extrabold"
          >
            <span className="text-[8px] zzz-float-1">z</span>
            <span className="text-[10px] zzz-float-2">Z</span>
          </div>
        )}

        <button
          type="button"
          onClick={handlePetBarry}
          aria-label={`ملاطفة ${companion.petName}`}
          title={`اضغط على ${companion.petName}`}
          className="cursor-pointer focus:outline-none active:scale-95 transition-transform"
          style={{
            transform: facingRight ? 'scaleX(-1)' : 'scaleX(1)',
          }}
        >
          <BarryPixelSprite pose={pose} frame={pixelFrame} jumping={jumping} />
        </button>
      </div>
    </div>
  );
}
