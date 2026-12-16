import { RIMAU_MASCOT_LG_DATA_URI, RIMAU_MASCOT_SM_DATA_URI } from '../assets/rimauInline';

interface RimauMascotProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  speech?: string;
  caption?: string;
  className?: string;
  priority?: boolean;
}

const SIZE_MAP = {
  xs: 56,
  sm: 68,
  md: 104,
  lg: 200,
} as const;

export function RimauMascot({
  size = 'md',
  speech,
  caption,
  className = '',
  priority = true,
}: RimauMascotProps) {
  const px = SIZE_MAP[size];
  const imgSrc = size === 'lg' ? RIMAU_MASCOT_LG_DATA_URI : RIMAU_MASCOT_SM_DATA_URI;
  const isInlineRow = size === 'xs' || size === 'sm';

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: isInlineRow ? 'row' : 'column',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      <img
        src={imgSrc}
        alt="Rimau, LearnMalayLah's friendly Malayan tiger guide wearing a jungle green batik neckerchief"
        width={px}
        height={px}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        style={{
          width: `${px}px`,
          height: `${px}px`,
          aspectRatio: '1 / 1',
          borderRadius: isInlineRow ? '16px' : '24px',
          objectFit: 'cover',
          border: '2px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-sm)',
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
            padding: '11px 14px',
            boxShadow: 'var(--shadow-sm)',
            maxWidth: isInlineRow ? '480px' : '340px',
          }}
        >
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>
            {speech}
          </p>
          {caption && (
            <p
              style={{
                fontSize: '0.76rem',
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
