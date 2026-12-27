import type { AvatarStyle, ThemeId } from '../types';

interface StudyBuddyMascotProps {
  theme: ThemeId;
  avatar?: AvatarStyle;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'desk';
  celebrating?: boolean;
  studying?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-11 h-11',
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-24 h-24',
  desk: 'w-32 h-32 sm:w-40 sm:h-40',
};

/**
 * Custom animated SVG Study Buddy adapting to all 3 themes:
 * - pastel: cute minimal chibi student in cozy study attire + tiny white accent coat & mini notebook
 * - ghibli: warm painterly chibi scholar sitting beside a glowing study lamp
 * - 8bit: crisp pixel-art student sprite holding a tiny textbook/potion
 */
export function StudyBuddyMascot({
  theme,
  avatar = 'scholar-1',
  size = 'md',
  celebrating = false,
  studying = false,
  className = '',
}: StudyBuddyMascotProps) {
  const hairColor =
    avatar === 'scholar-2' ? '#6d4c41' : avatar === 'scholar-3' ? '#334155' : '#263248';
  const sweaterColor =
    avatar === 'scholar-2' ? '#f97316' : avatar === 'scholar-3' ? '#0d9488' : '#7c3aed';
  const motionClass = celebrating ? 'celebrate-hop' : 'companion-breathe';

  if (theme === '8bit' || theme === 'fuji8bit') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${SIZE_MAP[size]} pixel-crisp ${motionClass} ${className}`}
        role="img"
        aria-label="رفيق الدراسة"
      >
        {/* Shadow */}
        <rect x="6" y="21" width="12" height="2" fill="rgba(0,0,0,0.28)" />
        {/* Hair */}
        <rect x="6" y="3" width="12" height="4" fill={hairColor} />
        <rect x="5" y="5" width="14" height="3" fill={hairColor} />
        {/* Head */}
        <rect x="7" y="6" width="10" height="7" fill="#ffd9b3" />
        {/* Glasses & Eyes */}
        <rect x="8" y="9" width="3" height="2" fill="#1e293b" />
        <rect x="13" y="9" width="3" height="2" fill="#1e293b" />
        <rect x="9" y="9" width="1" height="1" fill="#4ecdc4" />
        <rect x="14" y="9" width="1" height="1" fill="#4ecdc4" />
        {/* Rosy cheeks */}
        <rect x="7" y="11" width="2" height="1" fill="#ff8fa3" />
        <rect x="15" y="11" width="2" height="1" fill="#ff8fa3" />
        {/* Cozy tunic + light scarf/coat edge */}
        <rect x="6" y="13" width="12" height="7" fill="#f6f0dc" />
        <rect x="8" y="13" width="8" height="6" fill={sweaterColor} />
        {/* Tiny pixel textbook / potion */}
        <rect x="15" y="14" width="5" height="5" fill="#ffd166" />
        <rect x="16" y="15" width="3" height="3" fill="#4ecdc4" />
        <rect x="17" y="14" width="1" height="5" fill="#0f1426" />
        {/* Feet */}
        <rect x="8" y="20" width="3" height="2" fill="#334155" />
        <rect x="13" y="20" width="3" height="2" fill="#334155" />
        {celebrating && (
          <>
            <rect x="3" y="2" width="2" height="2" fill="#ffd166" />
            <rect x="19" y="3" width="2" height="2" fill="#4ecdc4" />
          </>
        )}
      </svg>
    );
  }

  if (theme === 'ghibli') {
    return (
      <svg
        viewBox="0 0 110 100"
        className={`${SIZE_MAP[size]} ${motionClass} ${className}`}
        role="img"
        aria-label="رفيق الدراسة"
      >
        <defs>
          <radialGradient id="ghibli-lamp-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fbd374" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#e5a943" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#e5a943" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Warm Study Lamp on left */}
        <circle cx="24" cy="52" r="22" fill="url(#ghibli-lamp-halo)" className="lamp-glow" />
        <rect x="21" y="64" width="6" height="19" rx="2" fill="#6b513b" />
        <ellipse cx="24" cy="83" rx="9" ry="3.5" fill="#523d2c" />
        <path d="M13 62 L24 44 L35 62 Z" fill="#f3c969" stroke="#a67428" strokeWidth="1.5" />
        <circle cx="24" cy="60" r="4" fill="#fff7d6" />

        {/* Cozy Scholar Body */}
        <ellipse cx="62" cy="86" rx="22" ry="6" fill="#3a3326" opacity="0.16" />
        <path
          d="M42 84 C42 64 49 58 62 58 C75 58 82 64 82 84 Z"
          fill="#f6efe2"
          stroke="#b8ab95"
          strokeWidth="1.5"
        />
        {/* Sage knit vest */}
        <path d="M51 60 L62 69 L73 60 L75 84 L49 84 Z" fill="#3d6b59" />
        {/* Scarf */}
        <path d="M49 57 Q62 64 75 57 Q74 63 62 65 Q50 63 49 57 Z" fill="#c96f53" />
        {/* Head */}
        <circle cx="62" cy="40" r="19" fill="#f9dcc4" />
        {/* Soft hair */}
        <path
          d="M42 39 C42 22 52 17 62 17 C74 17 82 24 82 39 C78 31 71 28 62 29 C53 29 47 32 42 39 Z"
          fill={hairColor}
        />
        {/* Eyes (peaceful closed when studying softly or bright open) */}
        {studying ? (
          <>
            <path d="M52 41 Q55 43.5 58 41" fill="none" stroke="#3c3128" strokeWidth="2" strokeLinecap="round" />
            <path d="M66 41 Q69 43.5 72 41" fill="none" stroke="#3c3128" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="55" cy="41" r="2.4" fill="#2f2720" />
            <circle cx="69" cy="41" r="2.4" fill="#2f2720" />
            <circle cx="55.8" cy="40.2" r="0.8" fill="#ffffff" />
            <circle cx="69.8" cy="40.2" r="0.8" fill="#ffffff" />
          </>
        )}
        {/* Rosy cheeks & gentle smile */}
        <ellipse cx="49" cy="45" rx="3.4" ry="2" fill="#e59882" opacity="0.55" />
        <ellipse cx="75" cy="45" rx="3.4" ry="2" fill="#e59882" opacity="0.55" />
        <path d="M58 47.5 Q62 50.5 66 47.5" fill="none" stroke="#7d5342" strokeWidth="1.7" strokeLinecap="round" />
        {/* Warm open notebook */}
        <path d="M50 74 Q62 71 74 74 L76 85 Q62 82 48 85 Z" fill="#fffaf0" stroke="#9e8e75" strokeWidth="1.4" />
        <line x1="62" y1="73" x2="62" y2="83.5" stroke="#b8ab95" strokeWidth="1.2" />
      </svg>
    );
  }

  // Sunset Pine Lake Chibi Student (warm terracotta & teal flat-vector harmony)
  return (
    <svg
      viewBox="0 0 100 100"
      className={`${SIZE_MAP[size]} ${motionClass} ${className}`}
      role="img"
      aria-label="رفيق الدراسة"
    >
      {/* Soft ground shadow so companion rests directly on the meadow */}
      <ellipse cx="50" cy="87" rx="22" ry="5" fill="#0d2328" opacity="0.28" />
      {/* Cozy cream study cardigan */}
      <path
        d="M28 84 C28 63 36 56 50 56 C64 56 72 63 72 84 Z"
        fill="#fff8ee"
        stroke="#d6c5b3"
        strokeWidth="1.6"
      />
      {/* Warm sweater */}
      <path
        d="M40 58 L50 67 L60 58 L62 84 L38 84 Z"
        fill={avatar === 'scholar-1' ? '#2c696b' : avatar === 'scholar-2' ? '#d96b4d' : '#4a7d78'}
        opacity="0.96"
      />
      {/* Cozy coral scarf accent */}
      <path d="M39 57 Q50 63 61 57 Q60 62 50 64 Q40 62 39 57 Z" fill="#e58563" />
      {/* Head */}
      <circle cx="50" cy="39" r="19" fill="#ffe0c8" />
      {/* Modern fluffy hair */}
      <path
        d="M30 39 C30 22 39 16 50 16 C62 16 70 23 70 39 C66 30 59 27 50 28 C41 28 35 31 30 39 Z"
        fill={hairColor}
      />
      <circle cx="38" cy="24" r="4.5" fill={hairColor} />
      {/* Round glasses & warm eyes */}
      <circle cx="43" cy="40" r="4.8" fill="none" stroke="#475569" strokeWidth="1.6" />
      <circle cx="57" cy="40" r="4.8" fill="none" stroke="#475569" strokeWidth="1.6" />
      <line x1="47.8" y1="40" x2="52.2" y2="40" stroke="#475569" strokeWidth="1.5" />
      {studying ? (
        <>
          <path d="M40.5 40.5 Q43 42.5 45.5 40.5" fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M54.5 40.5 Q57 42.5 59.5 40.5" fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="43" cy="40" r="2.1" fill="#1e293b" />
          <circle cx="57" cy="40" r="2.1" fill="#1e293b" />
          <circle cx="43.8" cy="39.2" r="0.7" fill="#ffffff" />
          <circle cx="57.8" cy="39.2" r="0.7" fill="#ffffff" />
        </>
      )}
      {/* Cheeks & smile */}
      <ellipse cx="37" cy="45" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
      <ellipse cx="63" cy="45" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
      <path d="M46.5 47 Q50 50 53.5 47" fill="none" stroke="#9a6b5e" strokeWidth="1.7" strokeLinecap="round" />
      {/* Mini pastel notebook */}
      <rect x="61" y="65" width="16" height="19" rx="3.5" fill="#fbbf24" stroke="#d97706" strokeWidth="1.4" transform="rotate(-10 69 74)" />
      <line x1="65" y1="68" x2="67" y2="82" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
      {celebrating && (
        <>
          <circle cx="23" cy="24" r="3" fill="#fbbf24" />
          <circle cx="77" cy="22" r="2.6" fill="#14b8a6" />
          <circle cx="27" cy="40" r="2" fill="#f43f5e" />
        </>
      )}
    </svg>
  );
}
