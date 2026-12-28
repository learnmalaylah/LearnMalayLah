import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Detects newly installed PWA Service Workers and Vite dynamic-chunk preload errors.
 * Shows a non-intrusive "Update available — Restart app" banner ONLY when outside
 * active lessons so learners never lose mid-lesson state. Preserves IndexedDB progress.
 */
export function PwaUpdateBanner() {
  const location = useLocation();
  const [updateReady, setUpdateReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onPreloadError = (event: Event) => {
      event.preventDefault();
      setUpdateReady(true);
      setDismissed(false);
    };
    window.addEventListener('vite:preloadError', onPreloadError);

    let cleanupSw = () => {};
    if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistration === 'function') {
      let active = true;
      void navigator.serviceWorker.getRegistration().then((reg) => {
        if (!active || !reg) return;
        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
          setUpdateReady(true);
        }
        const handleUpdateFound = () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(reg.waiting ?? installing);
              setUpdateReady(true);
              setDismissed(false);
            }
          });
        };
        reg.addEventListener('updatefound', handleUpdateFound);
        cleanupSw = () => reg.removeEventListener('updatefound', handleUpdateFound);
      });
      return () => {
        active = false;
        window.removeEventListener('vite:preloadError', onPreloadError);
        cleanupSw();
      };
    }

    return () => {
      window.removeEventListener('vite:preloadError', onPreloadError);
    };
  }, []);

  // Never interrupt an active lesson
  const inActiveLesson = location.pathname.startsWith('/lesson/');
  if (!updateReady || dismissed || inActiveLesson) return null;

  const handleRestart = () => {
    try {
      waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      // ignore
    }
    window.location.reload();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        bottom: 'max(76px, calc(env(safe-area-inset-bottom) + 68px))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 90,
        width: 'min(92vw, 420px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '10px 14px',
        borderRadius: 'var(--radius-lg)',
        background: 'var(--bg-surface)',
        border: '1.5px solid var(--brand-primary)',
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: 600 }}>
        <RefreshCw size={16} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} aria-hidden="true" />
        <span>Update available — your progress stays saved.</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleRestart}>
          Restart app
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Dismiss update notice"
          onClick={() => setDismissed(true)}
          style={{ padding: '6px', minWidth: '36px' }}
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
