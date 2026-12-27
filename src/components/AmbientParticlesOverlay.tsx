import { Ban, Flower2, Snowflake } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { AmbientWeather } from '../types';

interface AmbientParticlesOverlayProps {
  weather: AmbientWeather;
  disabled?: boolean;
}

interface Particle {
  x: number;
  y: number;
  depth: number; // 0.35 (far) .. 1.0 (near)
  size: number;
  vx: number;
  vy: number;
  phase: number;
  swayAmp: number;
  swaySpeed: number;
  rot: number;
  rotSpeed: number;
  flutter: number;
  flutterSpeed: number;
  hueIndex: number;
}

const SAKURA_PALETTE = [
  'rgba(255, 206, 220, 0.72)', // soft blush
  'rgba(247, 178, 198, 0.68)', // pale rose
  'rgba(255, 228, 236, 0.64)', // misty petal white-pink
  'rgba(235, 152, 178, 0.56)', // dusty sakura
];

const SNOW_PALETTE = [
  'rgba(248, 246, 255, 0.78)', // crisp white-lavender
  'rgba(232, 228, 252, 0.62)', // soft twilight lavender
  'rgba(255, 255, 255, 0.52)', // delicate far flake
];

function createParticle(width: number, height: number, weather: AmbientWeather, randomY: boolean): Particle {
  const depth = 0.35 + Math.random() * 0.65;
  if (weather === 'sakura') {
    return {
      x: Math.random() * (width + 120) - 40,
      y: randomY ? Math.random() * height : -20 - Math.random() * 60,
      depth,
      size: 5 + depth * 7.5,
      vx: -(12 + depth * 20), // gentle diagonal drift
      vy: 18 + depth * 28,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 12 + depth * 18,
      swaySpeed: 0.7 + Math.random() * 0.6,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.4,
      flutter: Math.random() * Math.PI * 2,
      flutterSpeed: 1.3 + Math.random() * 1.2,
      hueIndex: Math.floor(Math.random() * SAKURA_PALETTE.length),
    };
  }
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -12 - Math.random() * 50,
    depth,
    size: 1.5 + depth * 3.1,
    vx: 6 + (Math.random() - 0.35) * 14,
    vy: 16 + depth * 30,
    phase: Math.random() * Math.PI * 2,
    swayAmp: 8 + depth * 14,
    swaySpeed: 0.45 + Math.random() * 0.45,
    rot: 0,
    rotSpeed: 0,
    flutter: 0,
    flutterSpeed: 0,
    hueIndex: Math.floor(Math.random() * SNOW_PALETTE.length),
  };
}

/**
 * Lightweight 60/120fps <canvas> ambient weather layer (Sakura petals / Snowflakes).
 * Strictly pointer-events-none, capped at 36 particles, respects prefers-reduced-motion,
 * and stays softly behind cards so Arabic typography is never obscured.
 */
export function AmbientParticlesOverlay({ weather, disabled = false }: AmbientParticlesOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (disabled || weather === 'off') return;
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = weather === 'sakura' ? 30 : 36;
    const particles: Particle[] = Array.from({ length: count }, () =>
      createParticle(width, height, weather, true)
    );

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const drawSakuraPetal = (p: Particle) => {
      const flutterScale = 0.35 + Math.abs(Math.cos(p.flutter)) * 0.65;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flutterScale);
      ctx.globalAlpha = 0.42 + p.depth * 0.44;
      ctx.fillStyle = SAKURA_PALETTE[p.hueIndex];

      // Delicate notched sakura petal silhouette
      const w = p.size;
      const h = p.size * 0.64;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.5);
      ctx.bezierCurveTo(w * 0.55, -h, w * 0.95, -h * 0.15, w * 0.42, h * 0.5);
      ctx.quadraticCurveTo(w * 0.12, h * 0.32, 0, h * 0.52);
      ctx.quadraticCurveTo(-w * 0.12, h * 0.32, -w * 0.42, h * 0.5);
      ctx.bezierCurveTo(-w * 0.95, -h * 0.15, -w * 0.55, -h, 0, -h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawSnowflake = (p: Particle) => {
      ctx.save();
      ctx.globalAlpha = 0.35 + p.depth * 0.52;
      ctx.fillStyle = SNOW_PALETTE[p.hueIndex];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      if (p.depth > 0.72) {
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const step = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += (p.vx + Math.sin(elapsed * p.swaySpeed + p.phase) * p.swayAmp * 0.55) * dt;
        p.y += p.vy * dt;
        if (weather === 'sakura') {
          p.rot += p.rotSpeed * dt;
          p.flutter += p.flutterSpeed * dt;
        }

        if (p.y > height + 24 || p.x < -48 || p.x > width + 48) {
          particles[i] = createParticle(width, height, weather, false);
        }

        if (weather === 'sakura') {
          drawSakuraPetal(p);
        } else {
          drawSnowflake(p);
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [weather, disabled]);

  if (disabled || weather === 'off') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[2] pointer-events-none w-full h-full"
    />
  );
}

const WEATHER_OPTIONS: Array<{
  id: AmbientWeather;
  label: string;
  title: string;
  icon: typeof Snowflake;
}> = [
  { id: 'sakura', label: 'ساكورا', title: 'بتلات ساكورا متساقطة', icon: Flower2 },
  { id: 'snow', label: 'ثلج', title: 'ثلوج هادئة متساقطة', icon: Snowflake },
  { id: 'off', label: 'إيقاف', title: 'إيقاف الجزيئات المتساقطة', icon: Ban },
];

export function WeatherTogglePill({
  value,
  onChange,
  compact = false,
}: {
  value: AmbientWeather;
  onChange: (next: AmbientWeather) => void;
  compact?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="أجواء الخلفية المتساقطة"
      className="inline-flex items-center gap-0.5 p-0.5 med-pill border border-[var(--border-color)] bg-[var(--bg-subtle)] shrink-0"
    >
      {WEATHER_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.title}
            aria-label={opt.title}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`min-h-[38px] sm:min-h-[40px] ${
              compact ? 'px-2.5' : 'px-3'
            } med-pill text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
              active
                ? opt.id === 'sakura'
                  ? 'bg-[#f29cb5]/90 text-[#1b1326] shadow-sm'
                  : opt.id === 'snow'
                  ? 'bg-[#dce3ff]/90 text-[#181b33] shadow-sm'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className={compact ? 'hidden xl:inline' : ''}>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
