import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useFeedback } from '../hooks/useFeedback';
import './CelebrationParticles.css';

export type ParticlePreset = 'sparkle' | 'flame' | 'gold' | 'tiger' | 'confetti' | 'perfect';

interface CelebrationParticlesProps {
  preset: ParticlePreset;
  /** Change this key to replay a burst cleanly */
  burstKey: number | string;
  active?: boolean;
}

const PALETTES: Record<ParticlePreset, string[]> = {
  sparkle: ['#0f6b4f', '#22c55e', '#f3b53f', '#6ee7b7'],
  flame: ['#f97316', '#f59e0b', '#ef4444', '#fde047'],
  gold: ['#f3b53f', '#fbbf24', '#fde68a', '#0f6b4f'],
  tiger: ['#f97316', '#f3b53f', '#0f6b4f', '#1c1917'],
  confetti: ['#0f6b4f', '#f3b53f', '#22c55e', '#f97316', '#38bdf8', '#fb7185'],
  perfect: ['#f3b53f', '#fde047', '#0f6b4f', '#34d399', '#fb923c', '#ffffff'],
};

const COUNTS: Record<ParticlePreset, number> = {
  sparkle: 10,
  flame: 12,
  gold: 16,
  tiger: 18,
  confetti: 20,
  perfect: 22,
};

export function CelebrationParticles({
  preset,
  burstKey,
  active = true,
}: CelebrationParticlesProps) {
  const { celebrationsActive } = useFeedback();
  const [dismissedKey, setDismissedKey] = useState<number | string | null>(null);

  useEffect(() => {
    if (!active || !celebrationsActive) return;
    const timer = window.setTimeout(() => {
      setDismissedKey(burstKey);
    }, 1350);
    return () => window.clearTimeout(timer);
  }, [active, burstKey, celebrationsActive]);

  const visible = active && celebrationsActive && dismissedKey !== burstKey;

  const particles = useMemo(() => {
    const count = COUNTS[preset];
    const palette = PALETTES[preset];
    const isWide = preset === 'confetti' || preset === 'perfect' || preset === 'tiger';
    const spreadX = isWide ? 148 : 92;
    const spreadY = isWide ? 116 : 74;

    return Array.from({ length: count }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / count + (idx % 2 === 0 ? 0.12 : -0.12);
      const radiusFactor = 0.55 + ((idx * 37) % 45) / 100;
      const tx = Math.round(Math.cos(angle) * spreadX * radiusFactor);
      const ty = Math.round(Math.sin(angle) * spreadY * radiusFactor - (isWide ? 24 : 16));
      const size = preset === 'sparkle' ? 7 + (idx % 3) * 2 : 8 + (idx % 4) * 2;
      const isStar = preset === 'gold' || preset === 'perfect' || (preset === 'sparkle' && idx % 2 === 0);
      const rot = (idx % 2 === 0 ? 1 : -1) * (120 + (idx * 29) % 180);
      const delay = (idx % 5) * 35;
      const dur = isWide ? 980 + (idx % 4) * 90 : 720 + (idx % 3) * 70;

      const style = {
        '--p-tx': `${tx}px`,
        '--p-ty': `${ty}px`,
        '--p-size': `${size}px`,
        '--p-radius': idx % 3 === 0 ? '999px' : '2px',
        '--p-color': palette[idx % palette.length],
        '--p-rot': `${rot}deg`,
        '--p-delay': `${delay}ms`,
        '--p-dur': `${dur}ms`,
      } as CSSProperties;

      return { id: `${burstKey}-${idx}`, isStar, style };
    });
  }, [preset, burstKey]);

  if (!visible || !celebrationsActive) return null;

  return (
    <div className="particle-layer" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className={`particle-dot ${p.isStar ? 'particle-star' : ''}`}
          style={p.style}
        />
      ))}
    </div>
  );
}
