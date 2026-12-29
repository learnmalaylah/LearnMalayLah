import { BookOpen, Headphones, MessageCircle, WifiOff, ArrowRight, Download, Moon, Smartphone, Sun } from 'lucide-react';
import { RoadmapScenery } from '../components/RoadmapScenery';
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

      <main id="landing-main">
        <section className="welcome-hero">
          <div className="container welcome-grid">
            <div className="welcome-copy">
              <h1>{hasProgress
                ? (isMsUi ? 'Selamat kembali!' : 'Welcome back!')
                : <>Learn Malay <span>for everyday life.</span></>}</h1>
              <p>{isMsUi
                ? 'Sambung pelajaran Bahasa Inggeris anda bersama Rimau.'
                : hasProgress ? 'Join Rimau for your next lesson and review the words you’ve collected.'
                : 'From a first greeting to ordering lunch at a mamak stall, practise the words you’ll use with people around you.'}</p>
              <div className="welcome-actions">
                <Link to={hasProgress ? '/learn' : '/onboarding'} className="btn btn-primary btn-lg" id="hero-primary-cta">
                  {hasProgress ? (isMsUi ? 'Teruskan Belajar' : 'Continue Learning') : 'Start Learning'}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
            {!isInstalledPwa && (
              <button
                type="button"
                id="landing-download-app-btn"
                className="btn btn-secondary btn-lg"
                onClick={() => setInstallOpen(true)}
              >
                <Download size={18} aria-hidden="true" />
                <span>Download App</span>
              </button>
            )}
              </div>
              <small>{hasProgress
                ? (isMsUi ? 'Kemajuan disimpan pada peranti ini.' : 'Your progress is saved on this device.')
                : 'Try Unit 1 as a guest. Sign in for later units.'}</small>
            </div>
            <div className="welcome-scene">
              <RoadmapScenery sceneId="kl-arrival" />
              <RimauMascot size="lg" mood={hasProgress ? 'welcome-back' : 'waving'} priority />
            </div>
          </div>
        </section>
        <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />
        <div className="container welcome-content">
          <section className="welcome-skills">
            <h2>Choose your course</h2>
            <p>Learn Malaysian Malay with English explanations, or learn English with explanations in Bahasa Melayu. Switch courses in Profile → Settings and pick up where you left off in each one.</p>
            <div className="skill-columns">
              <div><Headphones aria-hidden="true" /><h3>Listen closely</h3>
                <p>Play a phrase at normal speed, slow it down, then follow the transcript.</p></div>
              <div><BookOpen aria-hidden="true" /><h3>Read in context</h3>
                <p>Read short passages, check unfamiliar words and answer questions about what you read.</p></div>
              <div><MessageCircle aria-hidden="true" /><h3>Practise speaking</h3>
                <p>Say a phrase aloud or type it. Online speech feedback is available to approved beta testers within daily limits.</p></div>
            </div>
          </section>
          <section className="phrase-demo">
            <div>
              <h2>A taste of everyday Malay</h2>
              <p>Would you say it the same way at a meeting and at a mamak stall? Compare the two recordings, then try the next phrase.</p>
            </div>
            <div className="card card-padded phrase-player">
                <div className="phrase-tabs" role="group" aria-label="Speech register">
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

                <div>
                  <p aria-live="polite" style={{ fontWeight: 800, fontSize: '1.12rem', color: 'var(--text-primary)' }}>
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
          </section>
          <section className="welcome-route">
            <h2>How it works</h2>
            <ol>
              <li>Choose your language and start the first unit with Rimau.</li>
              <li>Follow the map through Malaysia. Discover local food, landmarks and customs as you complete lessons.</li>
              <li>Finish a unit to earn its passport stamp. Come back to Review to practise what you’ve learned.</li>
            </ol>
            <p><WifiOff size={20} aria-hidden="true" />Before you travel, download a chapter in Profile → Settings. You can open the lessons and replay the audio offline.</p>
          </section>
          <section className="welcome-about">
            <h2>About us</h2>
            <p>We built LearnMalayLah to help people use Malaysian Malay and English in everyday life. Rimau, our Malayan tiger, guides you through short lessons inspired by places and conversations across Malaysia.</p>
            <Link className="btn btn-primary" to={hasProgress ? '/learn' : '/onboarding'}>
              {hasProgress ? (isMsUi ? 'Sambung pelajaran' : 'Return to my lessons') : 'Try Unit 1'}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </section>
        </div>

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
