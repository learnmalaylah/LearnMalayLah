import { CheckCircle2, Download, ExternalLink, MoreVertical, PlusSquare, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  canTriggerNativeInstallPrompt,
  detectInstallPlatform,
  subscribePwaInstallState,
  triggerNativeInstallPrompt,
} from '../engine/pwaInstall';
import { BrandLogo } from './BrandLogo';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
}

function IosShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

export function InstallAppModal({ open, onClose }: InstallAppModalProps) {
  const [hasNativePrompt, setHasNativePrompt] = useState(() => canTriggerNativeInstallPrompt());
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);
  const platform = detectInstallPlatform();

  useEffect(() => {
    return subscribePwaInstallState(() => {
      setHasNativePrompt(canTriggerNativeInstallPrompt());
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleNativeInstall = async () => {
    const outcome = await triggerNativeInstallPrompt();
    if (outcome === 'accepted') {
      setInstallFeedback(
        'LearnMalayLah is installing! Once opened from your home screen, you can optionally download lessons for offline use in Settings.',
      );
    } else if (outcome === 'dismissed') {
      setInstallFeedback('Installation cancelled. You can install anytime from here or Settings.');
    } else {
      setInstallFeedback('Browser prompt is not ready right now — follow the quick manual steps below.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(10, 22, 18, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding:
          'calc(16px + env(safe-area-inset-top, 0px)) 16px calc(16px + env(safe-area-inset-bottom, 0px))',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card-elevated card-padded animate-rise"
        style={{
          width: '100%',
          maxWidth: '440px',
          maxHeight: '88dvh',
          overflowY: 'auto',
          display: 'grid',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BrandLogo size={34} />
            <div>
              <h2 id="install-modal-title" style={{ fontSize: '1.15rem' }}>
                Install LearnMalayLah
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Add to your home screen like a native app
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close installation guide"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {installFeedback && (
          <div
            role="status"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--status-info-bg)',
              color: 'var(--status-info-ink)',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            {installFeedback}
          </div>
        )}

        {hasNativePrompt && (
          <div style={{ display: 'grid', gap: '8px' }}>
            <button
              type="button"
              id="trigger-native-install-btn"
              className="btn btn-primary btn-lg btn-block"
              onClick={handleNativeInstall}
            >
              <Download size={18} aria-hidden="true" />
              <span>Install Now</span>
            </button>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
              Your browser will ask you to confirm adding LearnMalayLah.
            </p>
          </div>
        )}

        {(platform === 'ios-safari' || platform === 'ios-other') && (
          <div style={{ display: 'grid', gap: '10px' }}>
            {platform === 'ios-other' && (
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--reg-conv-bg)',
                  color: 'var(--reg-conv-ink)',
                  fontSize: '0.83rem',
                  fontWeight: 600,
                }}
              >
                Tip: On iPhone and iPad, installing works best when opened in <strong>Safari</strong>.
              </div>
            )}

            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Apple requires adding web apps manually on iPhone &amp; iPad. Follow these quick steps in{' '}
              <strong>Safari</strong>:
            </p>

            <ol
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                display: 'grid',
                gap: '8px',
                fontSize: '0.88rem',
              }}
            >
              <li className="install-step-row">
                <span className="install-step-icon"><ExternalLink size={17} aria-hidden="true" /></span>
                <span><strong>1.</strong> Open LearnMalayLah in <strong>Safari</strong>.</span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><IosShareIcon /></span>
                <span><strong>2.</strong> Tap the <strong>Share</strong> icon (or open the Safari menu).</span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><PlusSquare size={17} aria-hidden="true" /></span>
                <span><strong>3.</strong> Select <strong>Add to Home Screen</strong>.</span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><CheckCircle2 size={17} aria-hidden="true" /></span>
                <span><strong>4.</strong> Enable <strong>Open as Web App</strong> (where available).</span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><Download size={17} aria-hidden="true" /></span>
                <span><strong>5.</strong> Tap <strong>Add</strong> in the top corner.</span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><Smartphone size={17} aria-hidden="true" /></span>
                <span><strong>6.</strong> Open <strong>LearnMalayLah</strong> from your home screen.</span>
              </li>
            </ol>
          </div>
        )}

        {platform === 'android' && !hasNativePrompt && (
          <div style={{ display: 'grid', gap: '10px', fontSize: '0.88rem' }}>
            <p style={{ color: 'var(--text-secondary)' }}>
              Install LearnMalayLah on Android in Chrome or Edge:
            </p>
            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '8px' }}>
              <li className="install-step-row">
                <span className="install-step-icon"><MoreVertical size={17} aria-hidden="true" /></span>
                <span><strong>1.</strong> Tap the browser menu (<strong>⋮</strong>) at the top right.</span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><Download size={17} aria-hidden="true" /></span>
                <span><strong>2.</strong> Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><CheckCircle2 size={17} aria-hidden="true" /></span>
                <span><strong>3.</strong> Confirm <strong>Install</strong>, then open from your home screen.</span>
              </li>
            </ol>
          </div>
        )}

        {platform === 'desktop' && !hasNativePrompt && (
          <div style={{ display: 'grid', gap: '10px', fontSize: '0.88rem' }}>
            <p style={{ color: 'var(--text-secondary)' }}>
              Install LearnMalayLah on your computer:
            </p>
            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '8px' }}>
              <li className="install-step-row">
                <span className="install-step-icon"><Download size={17} aria-hidden="true" /></span>
                <span>
                  <strong>Chrome / Edge:</strong> Click the <strong>Install</strong> icon in the
                  address bar (or Menu → Save and share → Install LearnMalayLah).
                </span>
              </li>
              <li className="install-step-row">
                <span className="install-step-icon"><PlusSquare size={17} aria-hidden="true" /></span>
                <span>
                  <strong>Safari (macOS):</strong> Click <strong>File → Add to Dock…</strong>
                </span>
              </li>
            </ol>
          </div>
        )}

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-subtle)',
            fontSize: '0.81rem',
            color: 'var(--text-secondary)',
          }}
        >
          <strong>Offline lessons:</strong> Installing adds the app icon to your device. After
          opening the app, you can optionally visit <strong>Settings → Offline Learning</strong> to
          download all lessons &amp; audio for offline use.
        </div>

        <button type="button" className="btn btn-secondary btn-block" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
