import {
  ArrowRight,
  BookOpen,
  Compass,
  Download,
  Headphones,
  MessageCircle,
  Moon,
  Sun,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { BetaFeedbackModal } from '../components/BetaFeedbackModal';
import { BrandLogo } from '../components/BrandLogo';
import { InstallAppModal } from '../components/InstallAppModal';
import { RimauMascot } from '../components/RimauMascot';
import { APP_VERSION_DISPLAY } from '../config/appMeta';
import { useAppState } from '../context/AppStateContext';
import { useOptionalAuth } from '../context/AuthContext';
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

// Keep audio IDs in the phrase preview so all landing demo clips stay tracked by audio:audit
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

const LEARN_PILLARS = [
  {
    id: 'conversations',
    icon: MessageCircle,
    tone: 'emerald',
    title: 'Everyday conversations',
    description: 'Practical phrases for greetings, cafés, mamak stalls, and chatting with people around you.',
  },
  {
    id: 'listening',
    icon: Headphones,
    tone: 'gold',
    title: 'Listening and pronunciation',
    description: 'Hear clear Malaysian Malay and English recordings at normal or slow speed.',
  },
  {
    id: 'reading',
    icon: BookOpen,
    tone: 'teal',
    title: 'Reading and grammar',
    description: 'Short local passages and clear grammar notes you can put into practice right away.',
  },
  {
    id: 'culture',
    icon: Compass,
    tone: 'hibiscus',
    title: 'Malaysian culture and practical vocabulary',
    description: 'Essential words for local food, markets, travel, and everyday Malaysian life.',
  },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: 'Choose your language',
    description: 'Learn Malaysian Malay from English, or learn English from Bahasa Melayu.',
  },
  {
    step: '2',
    title: 'Complete short interactive lessons',
    description: 'Practice listening, reading, and everyday phrases in bite-sized sessions.',
  },
  {
    step: '3',
    title: 'Build confidence through daily practice',
    description: 'Review words before you forget them and earn Malaysian passport stamps along the way.',
  },
] as const;

export function LandingPage() {
  const { state, resolvedTheme, updateProfile } = useAppState();
  const auth = useOptionalAuth();
  const [mode, setMode] = useState<'conversational' | 'standard'>('conversational');
  const [exampleIdx, setExampleIdx] = useState(0);
  const [installOpen, setInstallOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const activeExample = REGISTER_EXAMPLES[exampleIdx];
  const isSignedIn = Boolean(auth?.user);
  const hasProgress =
    isSignedIn ||
    state.profile.onboardingCompleted ||
    Object.keys(state.progress.lessons).length > 0;
  const isMsUi = hasProgress && state.profile.activeCourse === 'ms-to-en';
  const isInstalledPwa = isRunningAsInstalledPwa();

  const primaryDestination = hasProgress ? '/learn' : '/onboarding';

  const scrollToAbout = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-page">
      <a href="#landing-main" className="skip-link">
        Skip to content
      </a>

      {/* Section 1 — Navigation */}
      <header className="landing-nav">
        <div className="container landing-nav-inner">
          <Link to={hasProgress ? '/learn' : '/'} className="brand-lockup">
            <BrandLogo size={34} />
            <span>LearnMalayLah</span>
          </Link>

          <nav className="landing-nav-actions" aria-label="Landing navigation">
            {!isSignedIn && (
              <Link to="/auth?mode=signin" className="landing-nav-signin" id="landing-nav-signin">
                Sign in
              </Link>
            )}

            <Link
              to={primaryDestination}
              className="btn btn-primary btn-sm landing-nav-cta"
              id="landing-nav-start"
            >
              {hasProgress ? (isMsUi ? 'Teruskan' : 'Continue') : 'Start learning'}
            </Link>

            <button
              type="button"
              id="landing-theme-toggle"
              className="icon-btn landing-theme-btn"
              onClick={() => updateProfile({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>
          </nav>
        </div>
      </header>

      <main id="landing-main">
        {/* Section 2 — Hero */}
        <section className="landing-hero">
          <div className="container landing-hero-grid">
            <div className="landing-hero-copy">
              <h1>
                {hasProgress ? (
                  isMsUi ? (
                    'Selamat kembali!'
                  ) : (
                    'Welcome back!'
                  )
                ) : (
                  <>
                    Your next adventure{' '}
                    <span className="landing-hero-accent">starts with a word.</span>
                  </>
                )}
              </h1>

              <p className="landing-hero-subtitle">
                {hasProgress
                  ? isMsUi
                    ? 'Sambung pelajaran anda bersama Rimau dari tempat anda berhenti.'
                    : 'Pick up right where you left off with Rimau and keep building your everyday Malay.'
                  : 'Learn Malay through fun, bite-sized lessons inspired by everyday life in Malaysia.'}
              </p>

              <div className="landing-hero-actions">
                <Link
                  to={primaryDestination}
                  className="btn btn-primary btn-lg landing-hero-primary"
                  id="hero-primary-cta"
                >
                  <span>
                    {hasProgress
                      ? isMsUi
                        ? 'Teruskan Belajar'
                        : 'Continue Learning'
                      : 'Start learning for free'}
                  </span>
                  <ArrowRight size={19} aria-hidden="true" />
                </Link>

                {!hasProgress ? (
                  <p className="landing-hero-secondary">
                    Already have an account?{' '}
                    <Link to="/auth?mode=signin" id="hero-signin-link">
                      Sign in
                    </Link>
                  </p>
                ) : !isSignedIn ? (
                  <p className="landing-hero-secondary">
                    Want to sync across devices?{' '}
                    <Link to="/auth?mode=signin" id="hero-signin-link">
                      Sign in
                    </Link>
                  </p>
                ) : null}
              </div>
            </div>

            <div className="landing-hero-visual" aria-hidden="true">
              <div className="landing-rimau-aura">
                <span className="landing-greeting-bubble">
                  {hasProgress ? (isMsUi ? 'Jom sambung!' : 'Jom belajar!') : 'Selamat datang!'}
                </span>
                <div className="landing-rimau-figure">
                  <RimauMascot
                    size="lg"
                    mood={hasProgress ? 'welcome-back' : 'waving'}
                    priority
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3 — What you can learn */}
        <section className="landing-section landing-learn" aria-labelledby="landing-learn-heading">
          <div className="container landing-container">
            <div className="landing-section-header">
              <h2 id="landing-learn-heading">What you can learn</h2>
              <p>
                Practical Malaysian Malay designed for real moments — with natural audio and clear context from your very first lesson.
              </p>
            </div>

            <div className="landing-pillars-grid">
              {LEARN_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.id} className="landing-pillar">
                    <span className={`landing-pillar-icon landing-pillar-icon--${pillar.tone}`} aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <div className="landing-pillar-body">
                      <h3>{pillar.title}</h3>
                      <p>{pillar.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Genuine interactive lesson phrase preview */}
            <div className="landing-preview-band" aria-label="Interactive Malay phrase preview">
              <div className="landing-preview-intro">
                <h3>Hear real everyday Malay</h3>
                <p>
                  Compare formal and everyday Malaysian phrasing side by side, then listen at normal or slow speed.
                </p>
              </div>

              <div className="landing-phrase-card">
                <div className="landing-phrase-tabs" role="group" aria-label="Speech register">
                  <button
                    type="button"
                    aria-pressed={mode === 'standard'}
                    className={`btn btn-sm ${mode === 'standard' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setMode('standard')}
                  >
                    Standard / Formal
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === 'conversational'}
                    className={`btn btn-sm ${mode === 'conversational' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setMode('conversational')}
                  >
                    Everyday Malay
                  </button>
                </div>

                <div className="landing-phrase-body">
                  <p className="landing-phrase-main" aria-live="polite">
                    {mode === 'standard' ? activeExample.standard : activeExample.conversational}
                  </p>
                  <p className="landing-phrase-meaning">“{activeExample.english}”</p>
                  <p className="landing-phrase-note">{activeExample.note}</p>
                </div>

                <div className="landing-phrase-controls">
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
          </div>
        </section>

        {/* Section 4 — How it works */}
        <section className="landing-section landing-steps" aria-labelledby="landing-steps-heading">
          <div className="container landing-container">
            <div className="landing-section-header">
              <h2 id="landing-steps-heading">How it works</h2>
              <p>
                Three simple steps to start speaking and understanding at your own pace.
              </p>
            </div>

            <ol className="landing-steps-list">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <li key={item.step} className="landing-step-item">
                  <span className="landing-step-num" aria-hidden="true">
                    {item.step}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </li>
              ))}
            </ol>

            <div className="landing-courses-note" aria-label="Supported learning directions">
              <span>English → Malaysian Malay</span>
              <span aria-hidden="true" className="landing-dot">·</span>
              <span>Bahasa Melayu → English</span>
            </div>
          </div>
        </section>

        {/* Section 5 — About LearnMalayLah */}
        <section
          id="about"
          className="landing-section landing-about"
          aria-labelledby="landing-about-heading"
        >
          <div className="container landing-about-inner">
            <h2 id="landing-about-heading">About LearnMalayLah</h2>
            <p>
              LearnMalayLah was created to make Malay language learning accessible, enjoyable, and connected to everyday Malaysian life. Whether you are visiting Malaysia, living with local friends and family, or a Malay speaker strengthening everyday English, Rimau guides you step by step through practical words, natural audio, and offline-ready lessons.
            </p>
          </div>
        </section>

        {/* Section 6 — Final invitation */}
        <section className="landing-section landing-final" aria-labelledby="landing-final-heading">
          <div className="container landing-final-inner">
            <div className="landing-final-rimau" aria-hidden="true">
              <RimauMascot size="md" mood="cheering" />
            </div>
            <h2 id="landing-final-heading">
              {hasProgress
                ? isMsUi
                  ? 'Sedia untuk pelajaran seterusnya?'
                  : 'Ready for your next lesson?'
                : 'Ready to start your Malaysian adventure?'}
            </h2>
            <p>
              {hasProgress
                ? isMsUi
                  ? 'Rimau sedia menemani anda belajar hari ini.'
                  : 'Rimau is ready whenever you are.'
                : 'Try Unit 1 free as a guest, or create a free account to save progress across devices.'}
            </p>
            <Link
              to={primaryDestination}
              className="btn btn-primary btn-lg"
              id="landing-final-cta"
            >
              <span>
                {hasProgress
                  ? isMsUi
                    ? 'Teruskan Belajar'
                    : 'Continue Learning'
                  : 'Start Learning'}
              </span>
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container landing-footer-inner">
          <div className="landing-footer-brand">
            <BrandLogo size={26} />
            <strong>LearnMalayLah</strong>
          </div>

          <nav className="landing-footer-links" aria-label="Footer navigation">
            <a href="#about" onClick={scrollToAbout}>
              About
            </a>
            <Link to="/privacy">Privacy (Draft)</Link>
            <Link to="/terms">Terms (Draft)</Link>
            <button
              type="button"
              className="landing-footer-btn"
              onClick={() => setFeedbackOpen(true)}
            >
              Feedback
            </button>
            {!isInstalledPwa && (
              <button
                type="button"
                id="landing-download-app-btn"
                className="landing-footer-btn landing-footer-install"
                onClick={() => setInstallOpen(true)}
              >
                <Download size={14} aria-hidden="true" />
                <span>Download App</span>
              </button>
            )}
          </nav>

          <p className="landing-footer-meta">
            Free Malaysian Malay &amp; English learning PWA · <span>{APP_VERSION_DISPLAY}</span>
          </p>
        </div>
      </footer>

      <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />
      <BetaFeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        context={{ screen: 'Landing Page' }}
        isMsUi={isMsUi}
      />
    </div>
  );
}
