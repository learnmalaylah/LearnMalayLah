import { ArrowRight, CheckCircle2, Globe2, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import rimauMascotImg from '../assets/rimau-mascot.jpg';
import { AudioButton } from '../components/AudioButton';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import './LandingPage.css';

interface DemoExample {
  id: string;
  english: string;
  standard: string;
  conversational: string;
  note: string;
}

const REGISTER_EXAMPLES: DemoExample[] = [
  {
    id: 'eat',
    english: 'I want to eat.',
    standard: 'Saya mahu makan.',
    conversational: 'Saya nak makan.',
    note: 'Both are authentic Malaysian Malay. Use "mahu" in formal writing/meetings and "nak" naturally at cafés, mamak stalls, and with friends.',
  },
  {
    id: 'afternoon',
    english: 'Good afternoon, how are you?',
    standard: 'Selamat petang, apa khabar?',
    conversational: 'Selamat petang, sihat?',
    note: 'Malaysians say "Selamat petang" and spell it "khabar" (DBP) — never Indonesian "Selamat sore" or "kabar".',
  },
  {
    id: 'invite',
    english: "Let's go grab lunch!",
    standard: 'Mari kita makan tengah hari.',
    conversational: 'Jom makan tengah hari!',
    note: '"Jom!" is warmly Malaysian for friends and colleagues. Switch to "Mari kita..." in formal speeches.',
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
            <img
              src={rimauMascotImg}
              alt=""
              className="brand-avatar"
              width={38}
              height={38}
            />
            <span>LearnMalayLah</span>
          </Link>

          <div className="header-actions">
            {hasProgress ? (
              <Link
                to="/learn"
                className="btn btn-primary btn-sm"
                id="nav-continue-btn"
                style={{ whiteSpace: 'nowrap' }}
              >
                Continue
              </Link>
            ) : (
              <Link to="/learn" className="btn btn-ghost btn-sm" id="nav-dashboard-link">
                Dashboard
              </Link>
            )}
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
              <p className="hero-kicker">Malaysian Bahasa Melayu · Not Indonesian</p>
              <h1 className="hero-title">
                Formal Malay when you need it. Natural Malaysian Malay when you live it.
              </h1>
              <p className="hero-subtitle">
                Learn what Malaysian textbooks teach, what locals actually say at mamak stalls and
                offices, and exactly when to switch registers — with Rimau as your pocket guide.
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
                  No punitive hearts
                </span>
              </div>
            </div>

            <div className="hero-visual-panel animate-rise">
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <RimauMascot
                  size="lg"
                  speech="Selamat datang! I'm Rimau — I'll show you textbook Malay alongside what Malaysians actually say."
                />
              </div>

              <div className="card-elevated register-demo-card" aria-label="Interactive register preview">
                <div className="register-demo-header">
                  <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Register Switcher Preview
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
                      Everyday Malaysian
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
                    gap: '10px',
                    marginTop: '14px',
                    flexWrap: 'wrap',
                  }}
                >
                  <AudioButton
                    text={mode === 'standard' ? activeExample.standard : activeExample.conversational}
                    lang="ms-MY"
                    compact
                    label="Preview Audio"
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setExampleIdx((i) => (i + 1) % REGISTER_EXAMPLES.length)}
                  >
                    Next example ({exampleIdx + 1}/{REGISTER_EXAMPLES.length}) →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section-block">
          <div className="container">
            <h2 className="section-heading">Choose your course direction</h2>
            <p className="section-lead">
              Start immediately in either direction — switch anytime without losing your progress.
            </p>

            <div className="direction-grid">
              <article className="card direction-card">
                <div>
                  <span className="badge badge-standard" style={{ marginBottom: '12px' }}>
                    English → Malaysian Malay
                  </span>
                  <h3 style={{ fontSize: '1.35rem', marginBottom: '8px' }}>
                    First Week in Malaysia
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                    Built for expats, international students, foreign partners, and travelers.
                    Master greetings, introductions, formal <em>mahu</em> vs natural <em>nak</em>,
                    and real Malaysian etiquette.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    id="start-en-ms-btn"
                    className="btn btn-primary"
                    onClick={() => startDirection('en-to-ms')}
                  >
                    Start English → Malay
                  </button>
                  <Link to="/lesson/en-to-ms/en-ms-u1-l1" className="btn btn-secondary">
                    Play Lesson 1
                  </Link>
                </div>
              </article>

              <article className="card direction-card">
                <div>
                  <span className="badge badge-conversational" style={{ marginBottom: '12px' }}>
                    Bahasa Melayu → Bahasa Inggeris
                  </span>
                  <h3 style={{ fontSize: '1.35rem', marginBottom: '8px' }}>
                    Asas Bahasa Inggeris Harian
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                    Direka khas untuk penutur Bahasa Melayu Malaysia membina keyakinan bertutur
                    Bahasa Inggeris harian &amp; profesional — lengkap dengan panduan sopan vs
                    santai.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    id="start-ms-en-btn"
                    className="btn btn-gold"
                    onClick={() => startDirection('ms-to-en')}
                  >
                    Mula BM → English
                  </button>
                  <Link to="/lesson/ms-to-en/ms-en-u1-l1" className="btn btn-secondary">
                    Cuba Pelajaran 1
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="section-block">
          <div className="container">
            <h2 className="section-heading">Why learners choose LearnMalayLah</h2>
            <p className="section-lead">
              Designed around real retrieval science and honest Malaysian language nuance — never
              punishing experimentation.
            </p>

            <div className="pillars-grid">
              <article className="card pillar-card">
                <span className="pillar-icon" aria-hidden="true">
                  <Globe2 size={20} />
                </span>
                <h3 style={{ fontSize: '1.12rem' }}>Explicitly Malaysian, Never Indonesian</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                  Anchored to Dewan Bahasa dan Pustaka (DBP) standards alongside everyday Malaysian
                  speech — with clear notes where Indonesian differs.
                </p>
              </article>

              <article className="card pillar-card">
                <span className="pillar-icon" aria-hidden="true">
                  <Sparkles size={20} />
                </span>
                <h3 style={{ fontSize: '1.12rem' }}>Mastery Over Anxiety</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                  No hearts locking you out for mistakes. Practice freely with accepted natural
                  answer variants, clear explanations, and spaced-repetition review.
                </p>
              </article>

              <article className="card pillar-card">
                <span className="pillar-icon" aria-hidden="true">
                  <ShieldCheck size={20} />
                </span>
                <h3 style={{ fontSize: '1.12rem' }}>Private Local-First Guest Mode</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                  Your progress saves automatically in your browser (IndexedDB) with zero account
                  required and one-click JSON backup export.
                </p>
              </article>
            </div>
          </div>
        </section>

        <footer className="container landing-footer">
          <p>
            <strong>LearnMalayLah</strong> · Free local-first PWA prototype.
          </p>
          <p>
            Transparency note: Draft Malaysian Malay curriculum items are marked provisional pending
            native Malaysian educator review. Audio previews currently use your browser&apos;s
            built-in speech engine until native Malaysian recordings are added.
          </p>
        </footer>
      </main>
    </div>
  );
}
