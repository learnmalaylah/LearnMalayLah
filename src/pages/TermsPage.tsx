import { ArrowLeft, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_VERSION_DISPLAY } from '../config/appMeta';

export function TermsPage() {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-canvas)', paddingBottom: '48px' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="container-narrow"
          style={{
            minHeight: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <Link to="/settings" className="btn btn-secondary" style={{ minHeight: '44px', padding: '0 14px' }}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back</span>
          </Link>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            {APP_VERSION_DISPLAY}
          </span>
        </div>
      </header>

      <main className="container-narrow" style={{ paddingTop: '20px', display: 'grid', gap: '16px' }}>
        <div className="card-elevated card-padded" style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={20} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h1 style={{ fontSize: '1.35rem' }}>Terms of Use (Draft)</h1>
          </div>

          <div
            role="note"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--status-info-bg)',
              color: 'var(--status-info-ink)',
              fontSize: '0.84rem',
              lineHeight: 1.45,
            }}
          >
            <strong>Draft — Pending Owner Review:</strong> These draft terms outline expectations
            for LearnMalayLah’s Private Beta. They have not yet been reviewed by legal counsel and
            will be finalized by the project owner prior to public launch.
          </div>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>1. Private Beta &amp; Provisional Educational Content</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              LearnMalayLah is currently provided free of charge for private beta testing and
              personal language learning. Lessons, grammar notes, translations, and pre-generated
              pronunciation recordings are provisional educational materials awaiting full review
              by native Malaysian educators. While we strive for accuracy, please use the in-app
              feedback button to report any translation or audio errors.
            </p>
          </section>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>2. Guest Storage, Optional Accounts &amp; Fair Play</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Guest progress is stored locally in your browser unless you export a backup JSON file
              or optionally sign in to sync progress to the cloud. If you participate in the optional
              Weekly Leaderboard, please choose a respectful public display name (never an email
              address) and refrain from automating or tampering with XP events. You may export your
              data or delete your account at any time from Profile or Settings.
            </p>
          </section>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>3. Acceptable Use &amp; Original Content</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              You are welcome to use LearnMalayLah for personal, non-commercial study and beta
              testing. Please do not scrape, redistribute, or misrepresent LearnMalayLah’s original
              Rimau mascot artwork, curriculum materials, or audio assets as your own product.
            </p>
          </section>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>4. As-Is Beta Availability</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              LearnMalayLah is provided “as is” during Private Beta without warranties of
              uninterrupted availability. Features, lesson ordering, and offline caches may evolve
              as we incorporate tester feedback.
            </p>
          </section>

          <div style={{ paddingTop: '8px', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/privacy" className="btn btn-secondary btn-sm">
              Read Draft Privacy Policy
            </Link>
            <Link to="/settings" className="btn btn-primary btn-sm">
              Go to Settings
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
