import rimauMascotJpg from '../assets/rimau-mascot.jpg';
import rimauMascotLgWebp from '../assets/rimau-mascot-lg.webp';
import rimauMascotSmWebp from '../assets/rimau-mascot-sm.webp';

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
  const webpSrc = size === 'lg' ? rimauMascotLgWebp : rimauMascotSmWebp;
  const isInlineRow = size === 'xs' || size === 'sm';

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: isInlineRow ? 'row' : 'column',
        alignItems: 'center',
        gap: isInlineRow ? '12px' : '12px',
      }}
    >
      <picture
        style={{
          display: 'inline-flex',
          flexShrink: 0,
          width: `${px}px`,
          height: `${px}px`,
        }}
      >
        <source srcSet={webpSrc} type="image/webp" />
        <img
          src={rimauMascotJpg}
          alt="Rimau, LearnMalayLah's friendly Malayan tiger guide wearing a jungle green batik neckerchief"
          width={px}
          height={px}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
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
      </picture>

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
