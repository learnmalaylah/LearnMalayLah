import { Moon, Sun } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

interface ThemeToggleButtonProps {
  id?: string;
  compact?: boolean;
}

/**
 * Discreet light/dark theme toggle for onboarding, authentication, and headers.
 * Persists immediately via AppStateContext + localStorage anti-flash key.
 */
export function ThemeToggleButton({ id, compact = false }: ThemeToggleButtonProps) {
  const { resolvedTheme, updateProfile } = useAppState();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      id={id}
      className="theme-toggle-pill"
      onClick={() => updateProfile({ theme: isDark ? 'light' : 'dark' })}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-pressed={isDark}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        minHeight: '44px',
        padding: compact ? '0 11px' : '0 13px',
        borderRadius: '999px',
        border: '1px solid var(--border-default)',
        background: 'var(--bg-surface)',
        color: 'var(--text-secondary)',
        fontSize: '0.8rem',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'background 0.15s ease, color 0.15s ease, border-color 0.15s ease',
      }}
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
