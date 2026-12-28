import { ArrowRight, ChevronDown, Download, Moon, Smartphone, Sun } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { BrandLogo } from '../components/BrandLogo';
import { InstallAppModal } from '../components/InstallAppModal';
import { setPhonePreviewMode } from '../components/MobilePreviewShell';
import { RimauMascot } from '../components/RimauMascot';
import { APP_VERSION_DISPLAY } from '../config/appMeta';
import { useAppState } from '../context/AppStateContext';
import { isRunningAsInstalledPwa } from '../engine/pwaInstall';
import './LandingPage.css';

interface DemoExample {
  id: string;
  english: string;
  standard: string;
  standardAudioId: string;
  conversational: string;
  conversationalAudioId: string;
  note: string;
}

// Preserved inside the optional expandable preview so all landing demo clips stay tracked by audio:audit
const REGISTER_EXAMPLES: DemoExample[] = [
  {
    id: 'eat',
    english: 'I want to eat.',
    standard: 'Saya mahu makan.',
    standardAudioId: 'ms-my-saya-mahu-makan',
    conversational: 'Saya nak makan.',
    conversationalAudioId: 'ms-my-saya-nak-makan',
    note: 'Use "mahu" in formal settings and "nak" naturally at cafés, mamak stalls, and with friends.',
  },
  {
    id: 'afternoon',
    english: 'Good afternoon.',
    standard: 'Selamat petang',
    standardAudioId: 'ms-my-selamat-petang',
    conversational: 'Selamat petang',
    conversationalAudioId: 'ms-my-selamat-petang',
    note: 'Use "Selamat petang" from around 2 PM through early evening across Malaysia.',
  },
  {
    id: 'invite',
    english: "Let's go grab lunch!",
    standard: 'Mari kita makan tengah hari.',
    standardAudioId: 'ms-my-mari-kita-makan',
    conversational: 'Jom makan tengah hari!',
    conversationalAudioId: 'ms-my-jom-makan-tengah-hari',
    note: '"Jom!" is warmly Malaysian for friends and colleagues. Use "Mari kita..." in formal settings.',
  },
];

export function LandingPage() {
  const { state, resolvedTheme, updateProfile } = useAppState();
  const [mode, setMode] = useState<'conversational' | 'standard'>('conversational');
  const [exampleIdx, setExampleIdx] = useState(0);
  const [installOpen, setInstallOpen] = useState(false);

  const activeExample = REGISTER_EXAMPLES[exampleIdx];
  const hasProgress =
    state.profile.onboardingCompleted || Object.keys(state.progress.lessons).length > 0;
  const isMsUi = hasProgress && state.profile.activeCourse === 'ms-to-en';
  const isInstalledPwa = isRunningAsInstalledPwa();

  return (
    <div className="landing-page">
      <a href="#landing-main" className="skip-link">
        Skip to content
      </a>

      <header className="landing-nav">
        <div className="container landing-nav-inner">
          <Link to={hasProgress ? '/learn' : '/'} className="brand-lockup">
            <BrandLogo size={34} />
            <span>LearnMalayLah</span>
          </Link>

          <div className="header-actions">
            <Link
              to="/phone"
              className="icon-btn desktop-only-btn"
              aria-label="Open interactive phone view"
              title="Phone View (390×844)"
              onClick={() => setPhonePreviewMode(true)}
            >
              <Smartphone size={18} aria-hidden="true" />
            </Link>
            <button
              type="button"
              id="landing-theme-toggle"
              className="icon-btn"
              onClick={() => updateProfile({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="landing-main" className="container-narrow" style={{ paddingTop: '24px', paddingBottom: '44px' }}>
        <section
          className="card-elevated card-padded animate-rise"
          style={{
            textAlign: 'center',
            display: 'grid',
            gap: '18px',
            padding: 'clamp(22px, 5vw, 38px) clamp(18px, 4vw, 32px)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <RimauMascot size="lg" mood={hasProgress ? 'welcome-back' : 'waving'} priority />
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            <h1 style={{ fontSize: 'clamp(1.7rem, 6vw, 2.45rem)' }}>
              {hasProgress
                ? isMsUi
                  ? 'Selamat kembali ke LearnMalayLah!'
                  : 'Welcome back to LearnMalayLah!'
                : 'Learn real Malaysian Malay, one friendly step at a time.'}
            </h1>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: 'clamp(0.95rem, 2.8vw, 1.05rem)',
                maxWidth: '46ch',
                margin: '0 auto',
              }}
            >
              {hasProgress
                ? isMsUi
                  ? 'Teruskan kembara Bahasa Inggeris anda bersama Rimau — kemajuan anda disimpan secara tempatan.'
                  : 'Pick up right where you left off on your Malaysian Adventure with Rimau.'
                : 'Short, focused lessons with authentic Malaysian pronunciation and Rimau as your guide.'}
            </p>
          </div>

          <div
            style={{
              maxWidth: '360px',
              width: '100%',
              margin: '0 auto',
              display: 'grid',
              gap: '10px',
            }}
          >
            <Link
              to={hasProgress ? '/learn' : '/onboarding'}
              className="btn btn-primary btn-lg btn-block"
              id="hero-primary-cta"
            >
              <span>
                {hasProgress
                  ? isMsUi
                    ? 'Teruskan Belajar'
                    : 'Continue Learning'
                  : 'Get Started'}
              </span>
              <ArrowRight size={19} aria-hidden="true" />
            </Link>

            {!isInstalledPwa && (
              <button
                type="button"
                id="landing-download-app-btn"
                className="btn btn-secondary btn-lg btn-block"
                onClick={() => setInstallOpen(true)}
              >
                <Download size={18} aria-hidden="true" />
                <span>Download App</span>
              </button>
            )}

            <p
              style={{
                fontSize: '0.84rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginTop: '2px',
              }}
            >
              Free • Learn offline • No account required
            </p>
          </div>
        </section>

        <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />

        {/* Secondary, expandable details so the primary landing screen stays clean & welcoming */}
        <section style={{ marginTop: '18px', display: 'grid', gap: '12px' }}>
          <details className="learn-more-details">
            <summary className="learn-more-summary">
              <span>About LearnMalayLah &amp; sample phrases</span>
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <div className="learn-more-body">
              <p>
                LearnMalayLah teaches authentic Malaysian Malay (from English) and everyday English
                (from Bahasa Melayu) with clear audio, gentle spaced review, and no punitive hearts.
              </p>

              <div
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <div className="btn-group-equal" role="tablist" aria-label="Speech register">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'standard'}
                    className={`btn btn-sm ${mode === 'standard' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setMode('standard')}
                  >
                    Standard / Formal
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'conversational'}
                    className={`btn btn-sm ${mode === 'conversational' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setMode('conversational')}
                  >
                    Everyday Malay
                  </button>
                </div>

                <div>
                  <p style={{ fontWeight: 800, fontSize: '1.12rem', color: 'var(--text-primary)' }}>
                    {mode === 'standard' ? activeExample.standard : activeExample.conversational}
                  </p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    “{activeExample.english}”
                  </p>
                  <p style={{ fontSize: '0.84rem', marginTop: '4px' }}>{activeExample.note}</p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <AudioButton
                    audioId={
                      mode === 'standard'
                        ? activeExample.standardAudioId
                        : activeExample.conversationalAudioId
                    }
                    text={
                      mode === 'standard' ? activeExample.standard : activeExample.conversational
                    }
                    lang="ms-MY"
                    compact
                    showSlow
                    label="Listen"
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setExampleIdx((i) => (i + 1) % REGISTER_EXAMPLES.length)}
                  >
                    Next ({exampleIdx + 1}/{REGISTER_EXAMPLES.length}) →
                  </button>
                </div>
              </div>
            </div>
          </details>
        </section>

        <footer className="landing-footer" style={{ paddingBottom: '12px', display: 'grid', gap: '6px' }}>
          <p>
            <strong>LearnMalayLah</strong> · Free local-first Malaysian language learning PWA ·{' '}
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{APP_VERSION_DISPLAY}</span>
          </p>
          <p style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap', fontSize: '0.8rem' }}>
            <Link to="/privacy" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>
              Privacy Policy (Draft)
            </Link>
            <Link to="/terms" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>
              Terms of Use (Draft)
            </Link>
          </p>
        </footer>
      </main>
    </div>
  );
}
