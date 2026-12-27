import type { ColorMode, ThemeId } from '../types';

interface LivingLandscapeProps {
  theme: ThemeId;
  colorMode?: ColorMode;
  oledBlack?: boolean;
  nightMode?: boolean;
  customWallpaper?: string;
  disableParticles?: boolean;
}

const PARTICLES = [
  { left: '12%', top: '26%', size: 4, alt: false, delay: '0s' },
  { left: '24%', top: '64%', size: 3, alt: true, delay: '1.2s' },
  { left: '38%', top: '18%', size: 3, alt: false, delay: '2.4s' },
  { left: '52%', top: '72%', size: 4, alt: true, delay: '0.8s' },
  { left: '66%', top: '22%', size: 3, alt: false, delay: '3.1s' },
  { left: '78%', top: '58%', size: 5, alt: true, delay: '1.7s' },
  { left: '89%', top: '34%', size: 3, alt: false, delay: '4.0s' },
  { left: '46%', top: '44%', size: 3, alt: true, delay: '2.8s' },
];

/**
 * Miniature scenic preview thumbnail used inside the Top Utility Bar
 * and Settings theme selector.
 */
export function ThemeThumbnailPreview({
  theme,
  customWallpaper,
  className = 'w-full h-full',
}: {
  theme: ThemeId;
  customWallpaper?: string;
  className?: string;
}) {
  if (customWallpaper) {
    return (
      <img
        src={customWallpaper}
        alt={theme}
        referrerPolicy="no-referrer"
        className={`${className} object-cover`}
      />
    );
  }

  if (theme === 'ghibli') {
    return (
      <svg viewBox="0 0 80 48" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="thumb-ghibli-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b3a34" />
            <stop offset="60%" stopColor="#356654" />
            <stop offset="100%" stopColor="#77a07f" />
          </linearGradient>
        </defs>
        <rect width="80" height="48" fill="url(#thumb-ghibli-sky)" />
        <circle cx="58" cy="14" r="7" fill="#f7df9d" opacity="0.92" />
        <path d="M0 32 Q20 18 42 28 T80 24 V48 H0 Z" fill="#234739" />
        <path d="M0 37 Q28 28 54 36 T80 32 V48 H0 Z" fill="#152b23" />
        <circle cx="24" cy="24" r="1.4" fill="#ffe17d" />
        <circle cx="48" cy="20" r="1.1" fill="#ffe17d" />
        <circle cx="67" cy="27" r="1.3" fill="#ffe17d" />
      </svg>
    );
  }

  if (theme === 'fuji8bit') {
    return (
      <svg
        viewBox="0 0 40 24"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        className={`${className} pixel-crisp`}
        aria-hidden="true"
      >
        <rect x="0" y="0" width="40" height="5" fill="#171628" />
        <rect x="0" y="5" width="40" height="5" fill="#35254a" />
        <rect x="0" y="10" width="40" height="4" fill="#c9839b" />
        <rect x="0" y="14" width="40" height="3" fill="#f0b6c4" />
        {/* Pixel Mount Fuji */}
        <polygon points="7,17 16,8 20,8 29,17" fill="#3f3159" />
        <polygon points="14,10 16,8 20,8 22,10 20,11 18,10 16,11" fill="#fde6ee" />
        {/* Pixel Lake + Reflection */}
        <rect x="0" y="17" width="40" height="7" fill="#211d38" />
        <polygon points="11,17 18,22 25,17" fill="#4f375e" opacity="0.72" />
        <rect x="15" y="19" width="6" height="1" fill="#f0b6c4" opacity="0.5" />
        {/* Torii Gate */}
        <rect x="31" y="12" width="1" height="5" fill="#1a1224" />
        <rect x="35" y="12" width="1" height="5" fill="#1a1224" />
        <rect x="30" y="11" width="7" height="1" fill="#26162e" />
        <rect x="33" y="13" width="1" height="1" fill="#ffd27d" />
        {/* Sakura corner blossoms */}
        <rect x="0" y="0" width="8" height="3" fill="#f29cb5" opacity="0.9" />
        <rect x="3" y="3" width="4" height="2" fill="#ffd1df" opacity="0.85" />
        <rect x="33" y="0" width="7" height="3" fill="#f29cb5" opacity="0.88" />
      </svg>
    );
  }

  if (theme === '8bit') {
    return (
      <svg
        viewBox="0 0 40 24"
        preserveAspectRatio="xMidYMid slice"
        className={`${className} pixel-crisp`}
        aria-hidden="true"
      >
        <rect x="0" y="0" width="40" height="6" fill="#201e4a" />
        <rect x="0" y="6" width="40" height="5" fill="#4f336f" />
        <rect x="0" y="11" width="40" height="4" fill="#c05c70" />
        <rect x="0" y="15" width="40" height="3" fill="#f29b6d" />
        <rect x="17" y="11" width="6" height="4" fill="#ffd97a" />
        <rect x="0" y="18" width="40" height="6" fill="#292c54" />
        <rect x="0" y="16" width="8" height="3" fill="#1c2240" />
        <rect x="30" y="15" width="10" height="4" fill="#1c2240" />
        <rect x="17" y="19" width="6" height="1" fill="#f4b678" />
        <rect x="18" y="21" width="4" height="1" fill="#c97478" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 48" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="thumb-sunset-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e153d" />
          <stop offset="48%" stopColor="#723c7a" />
          <stop offset="80%" stopColor="#df727f" />
          <stop offset="100%" stopColor="#f8b288" />
        </linearGradient>
      </defs>
      <rect width="80" height="48" fill="url(#thumb-sunset-sky)" />
      <circle cx="42" cy="24" r="9" fill="#ffe1a8" opacity="0.92" />
      <path d="M0 31 L16 20 L31 28 L52 17 L68 27 L80 21 V48 H0 Z" fill="#321e4a" opacity="0.88" />
      <rect x="0" y="33" width="80" height="15" fill="#2a1d42" />
      <rect x="31" y="34" width="22" height="2" rx="1" fill="#f8a789" opacity="0.72" />
      <rect x="35" y="38" width="14" height="1.5" rx="0.75" fill="#d9758d" opacity="0.6" />
      <path d="M0 40 L10 34 L18 40 L0 48 Z" fill="#180f2a" />
      <path d="M80 39 L68 33 L60 40 L80 48 Z" fill="#180f2a" />
    </svg>
  );
}

/**
 * Multi-plane scenic atmospheric backdrop for Sunset Lake, Ghibli Dusk, and 8-Bit Valley.
 * Supports optional user-uploaded custom wallpapers per theme with dark contrast scrim.
 */
export function LivingLandscape({
  theme,
  colorMode = 'dark',
  oledBlack = false,
  customWallpaper,
  disableParticles = false,
}: LivingLandscapeProps) {
  const pixelMode = theme === '8bit' || theme === 'fuji8bit';

  if (oledBlack && (colorMode === 'dark' || pixelMode)) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-black"
      />
    );
  }

  if (customWallpaper) {
    return (
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src={customWallpaper}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-[1.02]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              colorMode === 'light' && !pixelMode
                ? 'linear-gradient(180deg, rgba(245,238,248,0.42) 0%, rgba(245,238,248,0.58) 100%)'
                : 'linear-gradient(180deg, rgba(16,10,28,0.50) 0%, rgba(12,8,22,0.68) 100%)',
          }}
        />
      </div>
    );
  }

  const isLight = colorMode === 'light' && !pixelMode;

  if (theme === 'fuji8bit') {
    return (
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#171628]">
        <svg
          viewBox="0 0 320 180"
          preserveAspectRatio="xMidYMid slice"
          shapeRendering="crispEdges"
          className="absolute inset-0 w-full h-full pixel-crisp"
        >
          {/* Deep indigo-plum -> smoky lavender -> dusty sakura-peach dusk sky */}
          <rect x="0" y="0" width="320" height="24" fill="#171628" />
          <rect x="0" y="24" width="320" height="24" fill="#231c39" />
          <rect x="0" y="48" width="320" height="22" fill="#35254a" />
          <rect x="0" y="70" width="320" height="18" fill="#633a62" />
          <rect x="0" y="88" width="320" height="16" fill="#9e5d7d" />
          <rect x="0" y="104" width="320" height="14" fill="#c9839b" />
          <rect x="0" y="118" width="320" height="10" fill="#f0b6c4" />

          {/* Quiet twilight pixel stars */}
          <rect x="46" y="12" width="2" height="2" fill="#fff2f6" opacity="0.85" />
          <rect x="92" y="28" width="2" height="2" fill="#ffd8e4" opacity="0.7" />
          <rect x="138" y="16" width="2" height="2" fill="#fff8ea" opacity="0.75" />
          <rect x="184" y="10" width="2" height="2" fill="#fff2f6" opacity="0.88" />
          <rect x="234" y="22" width="2" height="2" fill="#f8d2df" opacity="0.65" />
          <rect x="282" y="18" width="2" height="2" fill="#fff5d6" opacity="0.72" />

          {/* Soft crescent moon */}
          <rect x="232" y="34" width="12" height="12" fill="#ffe9d6" opacity="0.92" />
          <rect x="236" y="32" width="10" height="10" fill="#231c39" />

          {/* Wispy dusk pixel clouds */}
          <rect x="34" y="68" width="42" height="4" fill="#b87694" opacity="0.45" />
          <rect x="44" y="64" width="22" height="4" fill="#e6a5b8" opacity="0.4" />
          <rect x="206" y="76" width="54" height="4" fill="#c9839b" opacity="0.42" />
          <rect x="218" y="72" width="28" height="4" fill="#f0b6c4" opacity="0.38" />

          {/* Majestic Mount Fuji centered-left with stepped pixel silhouette */}
          <polygon points="36,128 84,82 110,62 126,62 152,82 200,128" fill="#32264a" />
          <polygon points="118,62 126,62 152,82 200,128 134,128" fill="#46325b" />
          {/* Snow-capped pixel peak catching warm rose dusk light */}
          <rect x="110" y="62" width="16" height="4" fill="#fff1f4" />
          <rect x="106" y="66" width="24" height="4" fill="#fde3eb" />
          <rect x="100" y="70" width="36" height="4" fill="#f7cfd9" />
          <rect x="94" y="74" width="16" height="4" fill="#f5c9d7" />
          <rect x="114" y="74" width="28" height="4" fill="#f0b6c4" />
          <rect x="88" y="78" width="12" height="4" fill="#e3a8bb" />
          <rect x="122" y="78" width="24" height="4" fill="#e39fb6" />

          {/* Distant pixel pine ridge */}
          <path d="M0 128 L16 116 L32 122 L50 118 L66 128 Z" fill="#231a35" />
          <path d="M180 128 L204 114 L228 122 L254 112 L286 120 L320 112 L320 128 Z" fill="#231a35" />

          {/* Tranquil twilight-indigo lake */}
          <rect x="0" y="128" width="320" height="52" fill="#1e1b35" />
          <rect x="0" y="128" width="320" height="4" fill="#4b355c" />
          {/* Mirror reflection of Mount Fuji */}
          <polygon points="62,132 118,166 174,132" fill="#3a2b52" opacity="0.72" />
          <rect x="108" y="148" width="20" height="3" fill="#e8adc0" opacity="0.4" />
          <rect x="112" y="154" width="12" height="2" fill="#f0b6c4" opacity="0.34" />
          {/* Warm dusk water ripples */}
          <rect x="82" y="136" width="68" height="2" fill="#f0b6c4" opacity="0.42" />
          <rect x="102" y="142" width="44" height="2" fill="#c9839b" opacity="0.35" />
          <rect x="218" y="136" width="34" height="2" fill="#f5c97a" opacity="0.32" />
          <rect x="224" y="144" width="22" height="2" fill="#f5c97a" opacity="0.22" />

          {/* Quiet silhouetted Japanese Torii gate on right lakeside promontory */}
          <path d="M214 134 L250 124 L298 122 L320 128 L320 180 L236 180 Z" fill="#161224" />
          <rect x="254" y="96" width="5" height="30" fill="#1f1428" />
          <rect x="282" y="96" width="5" height="30" fill="#1f1428" />
          {/* Torii top lintel (kasagi) */}
          <rect x="242" y="90" width="57" height="4" fill="#2c1932" />
          <rect x="246" y="88" width="49" height="2" fill="#3b203b" />
          <rect x="248" y="98" width="45" height="3" fill="#26162e" />
          <rect x="268" y="94" width="5" height="4" fill="#1a1122" />
          {/* Soft glowing warm amber paper lantern */}
          <rect x="266" y="102" width="9" height="10" fill="#ffcf70" opacity="0.16" />
          <rect x="268" y="104" width="5" height="6" fill="#ffd984" />
          <rect x="269" y="103" width="3" height="1" fill="#3a202c" />
          <rect x="269" y="110" width="3" height="1" fill="#3a202c" />

          {/* Foreground pixel lakeside trail bank beneath Barry */}
          <rect x="0" y="168" width="320" height="12" fill="#141122" />
          <rect x="0" y="166" width="320" height="2" fill="#2b213c" />

          {/* Overhanging pixel cherry blossom branches framing top-right & top-left corners */}
          {/* Top-right branch */}
          <rect x="262" y="0" width="58" height="4" fill="#241628" />
          <rect x="244" y="4" width="34" height="4" fill="#241628" />
          <rect x="228" y="8" width="22" height="3" fill="#241628" />
          <rect x="278" y="4" width="4" height="16" fill="#241628" />
          <rect x="296" y="4" width="4" height="24" fill="#241628" />
          <rect x="246" y="0" width="24" height="8" fill="#e88aa8" opacity="0.92" />
          <rect x="224" y="4" width="28" height="10" fill="#f2a2bc" opacity="0.88" />
          <rect x="266" y="6" width="28" height="12" fill="#f7bfd1" opacity="0.9" />
          <rect x="290" y="2" width="30" height="18" fill="#e587a5" opacity="0.9" />
          <rect x="282" y="16" width="24" height="12" fill="#f7c8d6" opacity="0.85" />
          <rect x="234" y="12" width="12" height="6" fill="#ffd9e5" opacity="0.82" />
          <rect x="304" y="20" width="16" height="10" fill="#f29cb5" opacity="0.8" />

          {/* Top-left branch */}
          <rect x="0" y="2" width="44" height="4" fill="#241628" />
          <rect x="32" y="6" width="24" height="3" fill="#241628" />
          <rect x="14" y="6" width="4" height="14" fill="#241628" />
          <rect x="0" y="0" width="36" height="12" fill="#e88aa8" opacity="0.9" />
          <rect x="24" y="4" width="26" height="10" fill="#f5b3c8" opacity="0.88" />
          <rect x="44" y="2" width="18" height="8" fill="#ffd7e4" opacity="0.82" />
          <rect x="6" y="12" width="24" height="10" fill="#f29cb5" opacity="0.84" />
          <rect x="30" y="14" width="12" height="6" fill="#fde0ea" opacity="0.78" />
        </svg>

        {/* Quiet dusk readability veil so frosted twilight-plum cards stay crisp */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 88% 68% at 50% 42%, rgba(23, 22, 40, 0.20) 0%, rgba(14, 12, 26, 0.50) 100%)',
          }}
        />
        {!disableParticles &&
          PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="ambient-particle absolute"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                backgroundColor: p.alt ? 'var(--particle-alt)' : 'var(--particle-color)',
                animationDelay: p.delay,
              }}
            />
          ))}
      </div>
    );
  }

  if (theme === '8bit') {
    return (
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#141730]">
        <svg
          viewBox="0 0 320 180"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pixel-crisp"
        >
          {/* Stepped sunset sky */}
          <rect x="0" y="0" width="320" height="30" fill="#18173c" />
          <rect x="0" y="30" width="320" height="24" fill="#322359" />
          <rect x="0" y="54" width="320" height="22" fill="#5e326e" />
          <rect x="0" y="76" width="320" height="18" fill="#a24a6f" />
          <rect x="0" y="94" width="320" height="14" fill="#de786c" />
          <rect x="0" y="108" width="320" height="12" fill="#f6b274" />

          {/* Pixel stars */}
          <rect x="34" y="16" width="2" height="2" fill="#fff5d4" opacity="0.85" />
          <rect x="86" y="24" width="2" height="2" fill="#fff5d4" opacity="0.7" />
          <rect x="132" y="12" width="2" height="2" fill="#8df0ea" opacity="0.8" />
          <rect x="210" y="20" width="2" height="2" fill="#fff5d4" opacity="0.9" />
          <rect x="268" y="14" width="2" height="2" fill="#ffd97d" opacity="0.75" />
          <rect x="292" y="34" width="2" height="2" fill="#fff5d4" opacity="0.65" />

          {/* Stepped pixel sun */}
          <rect x="144" y="88" width="32" height="32" fill="#ffe194" opacity="0.22" />
          <rect x="148" y="92" width="24" height="24" fill="#ffd37a" />
          <rect x="152" y="88" width="16" height="4" fill="#ffe59e" />

          {/* Pixel clouds */}
          <rect x="44" y="64" width="38" height="6" fill="#d97b8a" opacity="0.6" />
          <rect x="52" y="58" width="22" height="6" fill="#f29a8c" opacity="0.6" />
          <rect x="228" y="54" width="44" height="6" fill="#c97294" opacity="0.55" />
          <rect x="236" y="48" width="26" height="6" fill="#e6918d" opacity="0.55" />

          {/* Distant mountain silhouettes */}
          <path d="M0 120 L28 96 L52 108 L84 88 L114 112 L138 102 L162 120 Z" fill="#2e2352" />
          <path d="M158 120 L196 92 L226 108 L264 86 L296 108 L320 96 L320 120 Z" fill="#2e2352" />

          {/* Pixel lake */}
          <rect x="0" y="120" width="320" height="60" fill="#1c2246" />
          <rect x="0" y="120" width="320" height="6" fill="#3a2f64" />
          <rect x="136" y="128" width="48" height="3" fill="#f6b274" opacity="0.7" />
          <rect x="142" y="135" width="36" height="3" fill="#e28070" opacity="0.58" />
          <rect x="148" y="143" width="24" height="2" fill="#b45a78" opacity="0.5" />
          <rect x="152" y="150" width="16" height="2" fill="#7c4b82" opacity="0.45" />

          {/* Foreground pixel pine banks */}
          <path d="M0 148 L24 140 L48 152 L66 180 L0 180 Z" fill="#11152c" />
          <rect x="14" y="124" width="6" height="22" fill="#11152c" />
          <rect x="10" y="132" width="14" height="10" fill="#11152c" />
          <rect x="34" y="130" width="4" height="18" fill="#11152c" />
          <rect x="30" y="136" width="12" height="8" fill="#11152c" />

          <path d="M320 144 L290 136 L264 150 L248 180 L320 180 Z" fill="#11152c" />
          <rect x="296" y="120" width="6" height="24" fill="#11152c" />
          <rect x="292" y="128" width="14" height="10" fill="#11152c" />
          <rect x="274" y="128" width="4" height="18" fill="#11152c" />
          <rect x="270" y="134" width="12" height="8" fill="#11152c" />
        </svg>

        {/* Subtle dusk readability veil */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 65% at 50% 42%, rgba(18, 22, 46, 0.22) 0%, rgba(10, 12, 28, 0.56) 100%)',
          }}
        />
        {!disableParticles &&
          PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="ambient-particle absolute"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                backgroundColor: p.alt ? 'var(--particle-alt)' : 'var(--particle-color)',
                animationDelay: p.delay,
              }}
            />
          ))}
      </div>
    );
  }

  if (theme === 'ghibli') {
    return (
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          <defs>
            <linearGradient id="ghibli-sky" x1="0" y1="0" x2="0" y2="1">
              {isLight ? (
                <>
                  <stop offset="0%" stopColor="#cfe3da" />
                  <stop offset="52%" stopColor="#e8eedf" />
                  <stop offset="100%" stopColor="#f5e6c8" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#0f231e" />
                  <stop offset="46%" stopColor="#1f4135" />
                  <stop offset="78%" stopColor="#3c6b54" />
                  <stop offset="100%" stopColor="#6b8d69" />
                </>
              )}
            </linearGradient>
            <radialGradient id="ghibli-moon-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe7a3" stopOpacity={isLight ? '0.6' : '0.85'} />
              <stop offset="38%" stopColor="#f2c972" stopOpacity={isLight ? '0.2' : '0.28'} />
              <stop offset="100%" stopColor="#f2c972" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ghibli-lantern" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffd778" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffd778" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1440" height="900" fill="url(#ghibli-sky)" />
          <circle cx="1060" cy="210" r="220" fill="url(#ghibli-moon-glow)" />
          <circle cx="1060" cy="210" r="46" fill="#fff1c4" opacity={isLight ? '0.85' : '0.94'} />

          {/* Rolling distant hills */}
          <path
            d="M0 590 Q240 440 520 530 T1060 470 T1440 520 V900 H0 Z"
            fill={isLight ? '#9ebca9' : '#1b382d'}
            opacity="0.88"
          />
          <path
            d="M0 660 Q320 540 680 620 T1240 560 T1440 610 V900 H0 Z"
            fill={isLight ? '#7ca18a' : '#142c24'}
          />
          {/* Foreground sage hillside & pines */}
          <path
            d="M0 760 Q420 690 880 760 T1440 720 V900 H0 Z"
            fill={isLight ? '#5d846c' : '#0f211b'}
          />
          {/* Cozy warm lantern glow dot in the valley */}
          <circle cx="340" cy="628" r="88" fill="url(#ghibli-lantern)" />
          <circle cx="340" cy="628" r="4" fill="#ffe69e" />
        </svg>

        <div
          className="absolute inset-0"
          style={{
            background: isLight
              ? 'linear-gradient(180deg, rgba(250,247,238,0.18) 0%, rgba(242,237,224,0.34) 100%)'
              : 'radial-gradient(ellipse 90% 70% at 50% 42%, rgba(18, 32, 26, 0.18) 0%, rgba(10, 20, 16, 0.48) 100%)',
          }}
        />
        {!disableParticles &&
          PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="ambient-particle absolute rounded-full"
              style={{
                left: p.left,
                top: p.top,
                width: p.size + 1,
                height: p.size + 1,
                backgroundColor: p.alt ? 'var(--particle-alt)' : 'var(--particle-color)',
                boxShadow: '0 0 12px var(--particle-color)',
                animationDelay: p.delay,
              }}
            />
          ))}
      </div>
    );
  }

  // Default: SUNSET LAKE (Algiers-inspired luminous twilight horizon, lake reflection & pines)
  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="sunset-sky" x1="0" y1="0" x2="0" y2="1">
            {isLight ? (
              <>
                <stop offset="0%" stopColor="#d9c6e8" />
                <stop offset="44%" stopColor="#f3cad8" />
                <stop offset="76%" stopColor="#fde1cd" />
                <stop offset="100%" stopColor="#fff0e0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#140e30" />
                <stop offset="30%" stopColor="#351d58" />
                <stop offset="56%" stopColor="#853d76" />
                <stop offset="74%" stopColor="#d96b79" />
                <stop offset="88%" stopColor="#f5a682" />
                <stop offset="100%" stopColor="#26163c" />
              </>
            )}
          </linearGradient>
          <radialGradient id="sunset-sun-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff2c8" stopOpacity={isLight ? '0.88' : '0.96'} />
            <stop offset="28%" stopColor="#ffb387" stopOpacity={isLight ? '0.38' : '0.52'} />
            <stop offset="62%" stopColor="#e67185" stopOpacity={isLight ? '0.16' : '0.22'} />
            <stop offset="100%" stopColor="#e67185" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sunset-lake" x1="0" y1="0" x2="0" y2="1">
            {isLight ? (
              <>
                <stop offset="0%" stopColor="#e9b8ca" />
                <stop offset="50%" stopColor="#b99bc8" />
                <stop offset="100%" stopColor="#947bad" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#4c2b63" />
                <stop offset="45%" stopColor="#2a1b47" />
                <stop offset="100%" stopColor="#140e29" />
              </>
            )}
          </linearGradient>
          <linearGradient id="sunset-reflect" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffca99" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#e67488" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#853d76" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="1440" height="900" fill="url(#sunset-sky)" />

        {/* Subtle glowing stars upper twilight */}
        {!isLight && (
          <g fill="#fff4fa">
            <circle cx="180" cy="110" r="1.4" opacity="0.7" />
            <circle cx="340" cy="78" r="1.1" opacity="0.55" />
            <circle cx="520" cy="134" r="1.5" opacity="0.65" />
            <circle cx="880" cy="96" r="1.3" opacity="0.6" />
            <circle cx="1110" cy="72" r="1.6" opacity="0.75" />
            <circle cx="1290" cy="142" r="1.2" opacity="0.55" />
          </g>
        )}

        {/* Luminous sunset sun */}
        <circle cx="710" cy="510" r="340" fill="url(#sunset-sun-glow)" />
        <circle cx="710" cy="510" r="78" fill="#ffe6b3" opacity={isLight ? '0.88' : '0.94'} />

        {/* Far misty mountain range */}
        <path
          d="M0 560 L150 470 L300 530 L470 435 L650 540 L840 460 L1030 520 L1210 420 L1380 510 L1440 480 V660 H0 Z"
          fill={isLight ? '#c3a4c9' : '#3a2356'}
          opacity={isLight ? '0.68' : '0.82'}
        />

        {/* Delicate distant monument silhouette inspired by Algiers horizon */}
        <g transform="translate(1070, 392)" fill={isLight ? '#8f729f' : '#24143a'} opacity="0.72">
          <path d="M18 0 L24 44 L36 86 H0 L12 44 Z" />
          <path d="M18 22 L10 86 M18 22 L26 86" stroke={isLight ? '#d8b7d4' : '#6c4282'} strokeWidth="1" />
        </g>

        {/* Mid ridge */}
        <path
          d="M0 600 Q220 510 460 590 T960 570 T1440 550 V660 H0 Z"
          fill={isLight ? '#a282ad' : '#27173f'}
          opacity={isLight ? '0.72' : '0.92'}
        />

        {/* Calm reflective lake */}
        <rect x="0" y="610" width="1440" height="290" fill="url(#sunset-lake)" />
        <ellipse cx="710" cy="618" rx="180" ry="10" fill="#ffcf9e" opacity={isLight ? '0.45' : '0.52'} />
        <rect x="590" y="626" width="240" height="190" fill="url(#sunset-reflect)" />
        <g fill="#ffba94" opacity={isLight ? '0.32' : '0.45'}>
          <rect x="615" y="646" width="190" height="3" rx="1.5" />
          <rect x="640" y="672" width="140" height="2.5" rx="1.25" />
          <rect x="665" y="704" width="90" height="2" rx="1" />
          <rect x="680" y="738" width="60" height="1.5" rx="0.75" />
        </g>

        {/* Foreground dark pine hills framing the sides */}
        <path
          d="M0 680 Q140 620 290 730 L390 900 H0 Z"
          fill={isLight ? '#6e567e' : '#140b24'}
        />
        <path
          d="M1440 660 Q1280 600 1120 740 L1020 900 H1440 Z"
          fill={isLight ? '#6e567e' : '#140b24'}
        />
      </svg>

      {/* Soft readability scrim so frosted glass panels pop effortlessly */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(180deg, rgba(252,246,252,0.16) 0%, rgba(242,232,248,0.34) 100%)'
            : 'radial-gradient(ellipse 92% 72% at 50% 42%, rgba(22, 12, 38, 0.16) 0%, rgba(12, 7, 24, 0.46) 100%)',
        }}
      />

      {!disableParticles &&
        PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="ambient-particle absolute rounded-full"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: p.alt ? 'var(--particle-alt)' : 'var(--particle-color)',
              boxShadow: '0 0 10px var(--particle-color)',
              animationDelay: p.delay,
            }}
          />
        ))}
    </div>
  );
}
