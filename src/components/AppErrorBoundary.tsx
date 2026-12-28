import { Component, type ErrorInfo, type ReactNode } from 'react';
import { APP_VERSION_DISPLAY } from '../config/appMeta';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isChunkError: boolean;
}

function isDynamicImportOrChunkError(error: Error): boolean {
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('chunkloaderror') ||
    msg.includes('loading chunk')
  );
}

async function safeReloadPreservingProgress(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
    }
    if ('caches' in window) {
      const keys = await window.caches.keys();
      // Only clear stale app precaches; NEVER delete IndexedDB learner progress or offline audio cache
      await Promise.all(
        keys
          .filter((k) => !k.includes('audio'))
          .map((k) => window.caches.delete(k).catch(() => false)),
      );
    }
  } catch {
    // ignore cache cleanup failures
  }
  window.location.reload();
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '', isChunkError: false };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Unexpected application error',
      isChunkError: isDynamicImportOrChunkError(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('LearnMalayLah UI error boundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="container-narrow" style={{ padding: '48px 20px' }}>
          <div className="card-elevated card-padded" style={{ display: 'grid', gap: '14px' }}>
            <h1 style={{ fontSize: '1.45rem', margin: 0 }}>
              {this.state.isChunkError
                ? 'LearnMalayLah was just updated'
                : 'Something went wrong'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {this.state.isChunkError
                ? 'A newer version of the app is ready. Tap below to reload cleanly — all your XP, vocabulary, and lesson progress stay safely saved.'
                : `LearnMalayLah hit an unexpected display error (${this.state.message}). Your saved progress is safe.`}
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void safeReloadPreservingProgress()}
              >
                {this.state.isChunkError ? 'Update & Reload App' : 'Reload LearnMalayLah'}
              </button>
              <a href="#/learn" className="btn btn-secondary">
                Back to Dashboard
              </a>
            </div>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
              Build: {APP_VERSION_DISPLAY}
            </p>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
