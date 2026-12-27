import type { ThemeId } from '../types';

interface BrandCrestProps {
  theme: ThemeId;
  className?: string;
}

/**
 * Luminous graduation-cap & open-book emblem tailored to each Study Hub theme.
 * Zero hospital crosses or copyrighted logos.
 */
export function BrandCrest({ theme, className = 'w-10 h-10' }: BrandCrestProps) {
  if (theme === 'fuji8bit') {
    return (
      <svg
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className={`${className} pixel-crisp drop-shadow-[0_0_8px_rgba(242,156,181,0.45)]`}
        aria-hidden="true"
      >
        <rect x="0" y="0" width="16" height="16" fill="#171628" />
        <rect x="1" y="1" width="14" height="14" fill="#f29cb5" />
        <rect x="2" y="2" width="12" height="12" fill="#241c38" />
        {/* Tiny pixel Fuji + sakura cap */}
        <polygon points="3,12 7,6 9,6 13,12" fill="#46325b" />
        <rect x="6" y="6" width="4" height="2" fill="#fde6ee" />
        <rect x="10" y="3" width="3" height="2" fill="#f29cb5" />
        <rect x="3" y="3" width="2" height="2" fill="#5ec9a8" />
      </svg>
    );
  }

  if (theme === '8bit') {
    return (
      <svg
        viewBox="0 0 16 16"
        className={`${className} pixel-crisp drop-shadow-[0_0_8px_rgba(82,223,213,0.45)]`}
        aria-hidden="true"
      >
        <rect x="0" y="0" width="16" height="16" fill="#0d1124" />
        <rect x="1" y="1" width="14" height="14" fill="#52dfd5" />
        <rect x="2" y="2" width="12" height="12" fill="#182040" />
        {/* Pixel graduation cap */}
        <rect x="4" y="4" width="8" height="2" fill="#ffd166" />
        <rect x="5" y="6" width="6" height="1" fill="#f4b942" />
        <rect x="11" y="6" width="1" height="3" fill="#ff946e" />
        {/* Pixel open book */}
        <rect x="3" y="8" width="4" height="5" fill="#fdf5e2" />
        <rect x="9" y="8" width="4" height="5" fill="#fdf5e2" />
        <rect x="7" y="9" width="2" height="4" fill="#52dfd5" />
      </svg>
    );
  }

  const gradId = theme === 'ghibli' ? 'crest-ghibli' : 'crest-sunset';
  const start = theme === 'ghibli' ? '#2e6b54' : '#3a2254';
  const end = theme === 'ghibli' ? '#4a8d6f' : '#d66d7e';
  const accent = theme === 'ghibli' ? '#f6d27a' : '#ffcaa6';
  const glow =
    theme === 'ghibli'
      ? 'drop-shadow(0 0 10px rgba(236, 192, 102, 0.42))'
      : 'drop-shadow(0 0 10px rgba(244, 135, 119, 0.48))';

  return (
    <svg
      viewBox="0 0 44 44"
      className={className}
      style={{ filter: glow }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={start} />
          <stop offset="100%" stopColor={end} />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="41"
        height="41"
        rx={theme === 'ghibli' ? '13' : '15'}
        fill={`url(#${gradId})`}
        stroke="rgba(255,235,248,0.45)"
        strokeWidth="1.2"
      />
      {/* Stylized graduation cap */}
      <path d="M22 8.5L34 14L22 19.5L10 14L22 8.5Z" fill={accent} />
      <path d="M15 17V21.5C15 23 18.2 24.4 22 24.4C25.8 24.4 29 23 29 21.5V17" fill="rgba(255,250,245,0.28)" />
      <line x1="33" y1="14.5" x2="33" y2="21.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="33" cy="22.3" r="1.4" fill={accent} />
      {/* Open book base */}
      <path
        d="M11 26.2C11 25.4 11.7 24.9 12.5 25C15.6 25.3 18.9 26.1 22 27.9C25.1 26.1 28.4 25.3 31.5 25C32.3 24.9 33 25.4 33 26.2V34.2C33 34.9 32.3 35.4 31.5 35.3C28.3 35 25.1 35.7 22 37.3C18.9 35.7 15.7 35 12.5 35.3C11.7 35.4 11 34.9 11 34.2V26.2Z"
        fill="#fff8f5"
        fillOpacity="0.95"
      />
      <line x1="22" y1="28" x2="22" y2="37" stroke={start} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
