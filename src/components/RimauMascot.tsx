import rimauMascotImg from '../assets/rimau-mascot.jpg';

interface RimauMascotProps {
  size?: 'sm' | 'md' | 'lg';
  speech?: string;
  caption?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: 72,
  md: 128,
  lg: 220,
} as const;

export function RimauMascot({ size = 'md', speech, caption, className = '' }: RimauMascotProps) {
  const px = SIZE_MAP[size];

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: size === 'sm' ? 'row' : 'column',
        alignItems: 'center',
        gap: size === 'sm' ? '14px' : '12px',
      }}
    >
      <img
        src={rimauMascotImg}
        alt="Rimau, LearnMalayLah's friendly Malayan tiger guide wearing a jungle green batik neckerchief"
        width={px}
        height={px}
        loading={size === 'lg' ? 'eager' : 'lazy'}
        style={{
          width: `${px}px`,
          height: `${px}px`,
          borderRadius: size === 'sm' ? '18px' : '28px',
          objectFit: 'cover',
          border: '2px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-md)',
          backgroundColor: '#fff9ec',
          flexShrink: 0,
        }}
      />

      {speech && (
        <div
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            boxShadow: 'var(--shadow-sm)',
            maxWidth: size === 'sm' ? '480px' : '340px',
          }}
        >
          <p style={{ fontSize: '0.93rem', color: 'var(--text-primary)', fontWeight: 500 }}>
            {speech}
          </p>
          {caption && (
            <p
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                marginTop: '4px',
              }}
            >
              {caption}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
