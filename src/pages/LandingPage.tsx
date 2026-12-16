import { ArrowRight, CheckCircle2, Globe2, Moon, ShieldCheck, Smartphone, Sparkles, Sun } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { BrandLogo } from '../components/BrandLogo';
import { setPhonePreviewMode } from '../components/MobilePreviewShell';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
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

const REGISTER_EXAMPLES: DemoExample[] = [
  {
    id: 'eat',
    english: 'I want to eat.',
    standard: 'Saya mahu makan.',
    standardAudioId: 'ms-my-saya-mahu-makan',
    conversational: 'Saya nak makan.',
    conversationalAudioId: 'ms-my-saya-nak-makan',
    note: 'Both are authentic Malaysian Malay. Use "mahu" in formal writing/meetings and "nak" naturally at cafés, mamak stalls, and with friends.',
  },
  {
    id: 'afternoon',
    english: 'Good afternoon, how are you?',
    standard: 'Selamat petang, apa khabar?',
    standardAudioId: 'ms-my-selamat-petang',
    conversational: 'Selamat petang, sihat?',
    conversationalAudioId: 'ms-my-selamat-petang',
    note: 'Use "Selamat petang" from around 2 PM through early evening, and reply to "Apa khabar?" with "Khabar baik" or a friendly "Sihat!".',
  },
  {
    id: 'invite',
    english: "Let's go grab lunch!",
    standard: 'Mari kita makan tengah hari.',
    standardAudioId: 'ms-my-mari-kita-makan',
    conversational: 'Jom makan tengah hari!',
    conversationalAudioId: 'ms-my-jom-makan-tengah-hari',
    note: '"Jom!" is warmly Malaysian for friends and colleagues. Switch to "Mari kita..." in formal settings.',
  },
];

export function LandingPage() {
  const { state, resolvedTheme, updateProfile, setActiveCourse } = useAppState();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'conversational' | 'standard'>('conversational');
  const [exampleIdx, setExampleIdx] = useState(0);

  const activeExample = REGISTER_EXAMPLES[exampleIdx];
  const hasProgress =
    state.profile.onboardingCompleted || Object.keys(state.progress.lessons).length > 0;

  const startDirection = (direction: 'en-to-ms' | 'ms-to-en') => {
    setActiveCourse(direction);
    if (state.profile.onboardingCompleted) {
      navigate('/learn');
    } else {
      navigate('/onboarding');
    }
  };

  return (
    <div className="landing-page">
      <a href="#landing-main" className="skip-link">
        Skip to content
      </a>

      <header className="landing-nav">
        <div className="container landing-nav-inner">
          <Link to="/" className="brand-lockup">
            <BrandLogo size={34} />
            <span>LearnMalayLah</span>
          </Link>

          <div className="header-actions">
            {hasProgress ? (
              <Link
                to="/learn"
                className="btn btn-primary btn-sm"
                id="nav-continue-btn"
                style={{ whiteSpace: 'nowrap', padding: '6px 12px' }}
              >
                Continue
              </Link>
            ) : (
              <Link
                to="/learn"
                className="btn btn-ghost btn-sm"
                id="nav-dashboard-link"
                style={{ padding: '6px 10px' }}
              >
                Learn
              </Link>
            )}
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

      <main id="landing-main">
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="animate-rise">
              <p className="hero-kicker">Authentic Malaysian Bahasa Melayu</p>
              <h1 className="hero-title">
                Formal Malay when you need it. Natural Malaysian Malay when you live it.
              </h1>
              <p className="hero-subtitle">
                Learn what Malaysian textbooks teach, what locals actually say at mamak stalls and
                offices, and when to switch registers — with Rimau as your guide.
              </p>

              <div className="hero-cta-row">
                <Link
                  to={hasProgress ? '/learn' : '/onboarding'}
                  className="btn btn-primary btn-lg"
                  id="hero-primary-cta"
                >
                  <span>{hasProgress ? 'Continue Learning' : 'Start Free as Guest'}</span>
                  <ArrowRight size={19} aria-hidden="true" />
                </Link>
                <Link
                  to="/lesson/en-to-ms/en-ms-u1-l1"
                  className="btn btn-secondary btn-lg"
                  id="hero-try-lesson-cta"
                >
                  Try 5-Minute Lesson 1
                </Link>
              </div>

              <div className="hero-reassurance">
                <span>
                  <CheckCircle2
                    size={15}
                    aria-hidden="true"
                    style={{ verticalAlign: '-2px', marginRight: '5px', color: 'var(--brand-primary)' }}
                  />
                  No sign-up required
                </span>
                <span>
                  <CheckCircle2
                    size={15}
                    aria-hidden="true"
                    style={{ verticalAlign: '-2px', marginRight: '5px', color: 'var(--brand-primary)' }}
                  />
                  Offline-ready PWA
                </span>
                <span>
                  <CheckCircle2
                    size={15}
                    aria-hidden="true"
                    style={{ verticalAlign: '-2px', marginRight: '5px', color: 'var(--brand-primary)' }}
                  />
                  No hearts or lockouts
                </span>
              </div>
            </div>

            <div className="hero-visual-panel animate-rise">
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <RimauMascot
                  size="md"
                  mood="waving"
                  priority
                  speech="Selamat datang! I'm Rimau — I'll show you textbook Malay alongside what Malaysians actually say."
                />
              </div>

              <div className="card-elevated register-demo-card" aria-label="Interactive register preview">
                <div className="register-demo-header">
                  <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Try Register Switching
                  </span>
                  <div className="register-demo-tabs" role="tablist" aria-label="Speech register">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'standard'}
                      className={`register-tab-btn ${mode === 'standard' ? 'active' : ''}`}
                      onClick={() => setMode('standard')}
                    >
                      Standard / Formal
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'conversational'}
                      className={`register-tab-btn ${mode === 'conversational' ? 'active' : ''}`}
                      onClick={() => setMode('conversational')}
                    >
                      Everyday Malay
                    </button>
                  </div>
                </div>

                <p className="register-demo-phrase">
                  {mode === 'standard' ? activeExample.standard : activeExample.conversational}
                </p>
                <p className="register-demo-meaning">“{activeExample.english}”</p>
                <p className="register-demo-note">{activeExample.note}</p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginTop: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <AudioButton
                    audioId={
                      mode === 'standard'
                        ? activeExample.standardAudioId
                        : activeExample.conversationalAudioId
                    }
                    text={mode === 'standard' ? activeExample.standard : activeExample.conversational}
                    lang="ms-MY"
                    compact
                    label="Listen"
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setExampleIdx((i) => (i + 1) % REGISTER_EXAMPLES.length)}
                  >
                    Next ({exampleIdx + 1}/{REGISTER_EXAMPLES.length}) →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section-block">
          <div className="container">
            <h2 className="section-heading">Choose your course</h2>
            <p className="section-lead">
              Switch between English → Malay and Malay → English anytime without losing progress.
            </p>

            <div className="direction-grid">
              <article className="card direction-card">
                <div>
                  <span className="badge badge-standard" style={{ marginBottom: '10px' }}>
                    English → Malaysian Malay
                  </span>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '6px' }}>
                    First Week in Malaysia
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Master warm greetings, introductions, formal <em>mahu</em> vs everyday{' '}
                    <em>nak</em>, and natural Malaysian etiquette.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    id="start-en-ms-btn"
                    className="btn btn-primary btn-sm"
                    onClick={() => startDirection('en-to-ms')}
                  >
                    Start English → Malay
                  </button>
                  <Link to="/lesson/en-to-ms/en-ms-u1-l1" className="btn btn-secondary btn-sm">
                    Play Lesson 1
                  </Link>
                </div>
              </article>

              <article className="card direction-card">
                <div>
                  <span className="badge badge-conversational" style={{ marginBottom: '10px' }}>
                    Bahasa Melayu → Bahasa Inggeris
                  </span>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '6px' }}>
                    Asas Bahasa Inggeris Harian
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Bina keyakinan bertutur Bahasa Inggeris harian &amp; sopan dengan penerangan
                    jelas dalam Bahasa Melayu.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    id="start-ms-en-btn"
                    className="btn btn-gold btn-sm"
                    onClick={() => startDirection('ms-to-en')}
                  >
                    Mula BM → English
                  </button>
                  <Link to="/lesson/ms-to-en/ms-en-u1-l1" className="btn btn-secondary btn-sm">
                    Cuba Pelajaran 1
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="section-block">
          <div className="container">
            <h2 className="section-heading">Why LearnMalayLah</h2>

            <div className="pillars-grid">
              <article className="card pillar-card">
                <span className="pillar-icon" aria-hidden="true">
                  <Globe2 size={20} />
                </span>
                <h3 style={{ fontSize: '1.08rem' }}>Authentic Malaysian Malay</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Grounded in Dewan Bahasa dan Pustaka (DBP) standards alongside everyday speech
                  heard at mamak stalls, offices, and neighbourhoods.
                </p>
              </article>

              <article className="card pillar-card">
                <span className="pillar-icon" aria-hidden="true">
                  <Sparkles size={20} />
                </span>
                <h3 style={{ fontSize: '1.08rem' }}>Mastery Without Pressure</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  No hearts locking you out for mistakes. Practice freely with accepted natural
                  variants, clear tips, and spaced review.
                </p>
              </article>

              <article className="card pillar-card">
                <span className="pillar-icon" aria-hidden="true">
                  <ShieldCheck size={20} />
                </span>
                <h3 style={{ fontSize: '1.08rem' }}>Private Local-First Guest Mode</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Progress saves automatically on your device with zero sign-up required and
                  one-tap JSON backup export.
                </p>
              </article>
            </div>
          </div>
        </section>

        <footer className="container landing-footer">
          <p>
            <strong>LearnMalayLah</strong> · Free local-first Malaysian language learning PWA.
          </p>
          <p>
            Early preview build — view curriculum review and audio status anytime in Settings.
          </p>
        </footer>
      </main>
    </div>
  );
}
