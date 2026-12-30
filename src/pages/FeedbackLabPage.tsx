import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Moon,
  Play,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
  Trophy,
  Vibrate,
  Volume2,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { BrandLogo } from '../components/BrandLogo';
import { CelebrationParticles, type ParticlePreset } from '../components/CelebrationParticles';
import {
  LessonCelebrationSummary,
  type LessonSummaryMetrics,
} from '../components/LessonCelebrationSummary';
import {
  LessonOverlayEffects,
  type LessonOverlayEvent,
} from '../components/LessonOverlayEffects';
import { setPhonePreviewMode } from '../components/MobilePreviewShell';
import { RewardedAdModal } from '../components/RewardedAdModal';
import { RimauMascot } from '../components/RimauMascot';
import { HOUSE_TEST_ADS, type HouseTestAdId } from '../components/houseTestAds';
import { RIMAU_ANIMATION_STATES, type RimauAnimationState } from '../components/rimauStates';
import { useAppState } from '../context/AppStateContext';
import { useGamificationFeedback } from '../context/GamificationFeedbackContext';
import { getLessonById } from '../curriculum';
import { DEFAULT_COMBO_MILESTONES, type ComboMilestoneConfig } from '../engine/combo';
import {
  buildAchievementEvent,
  buildChapterCompleteEvent,
  buildDailyStreakEvent,
  buildHeartRecoveryEvent,
  buildUnitCompleteEvent,
  STREAK_MILESTONE_DAYS,
} from '../engine/gamificationCoordinator';
import { getHapticSupport, triggerHaptic, type HapticPattern } from '../engine/haptics';
import { unlockHouseAdAudio } from '../engine/houseAdAudio';
import { SimulatedRewardedAdProvider, type RewardedAdSession } from '../engine/rewardedAds';
import { SOUND_EFFECT_CATALOG, type SoundEffectId } from '../engine/soundEffects';
import { useFeedback } from '../hooks/useFeedback';

const HAPTIC_PATTERNS: { id: HapticPattern; label: string }[] = [
  { id: 'tap', label: 'Tap' },
  { id: 'select', label: 'Select' },
  { id: 'correct', label: 'Correct' },
  { id: 'incorrect', label: 'Incorrect' },
  { id: 'comboMilestone', label: 'Combo Milestone' },
  { id: 'lessonComplete', label: 'Lesson Complete' },
  { id: 'achievement', label: 'Achievement' },
];

type SummaryPreset = 'standard' | 'perfect' | 'best-combo' | 'unit';

export default function FeedbackLabPage() {
  const { state, resolvedTheme, effectiveReducedMotion, updateProfile } = useAppState();
  const { triggerCelebration, unlockAudio } = useGamificationFeedback();
  const { playSfx, vibrate } = useFeedback();
  const hapticInfo = getHapticSupport();

  const [answerDemo, setAnswerDemo] = useState<'none' | 'correct' | 'incorrect'>('none');
  const [answerBurstKey, setAnswerBurstKey] = useState(0);
  const [labOverlay, setLabOverlay] = useState<LessonOverlayEvent | null>(null);

  const [selectedRimauMood, setSelectedRimauMood] = useState<RimauAnimationState>('waving');
  const [rimauReplayKey, setRimauReplayKey] = useState(0);

  const [demoCombo, setDemoCombo] = useState(0);
  const [demoMilestone, setDemoMilestone] = useState<ComboMilestoneConfig | null>(null);
  const [comboBurstKey, setComboBurstKey] = useState(0);
  const [comboPreset, setComboPreset] = useState<ParticlePreset>('sparkle');

  const [xpCounter, setXpCounter] = useState(0);
  const [streakBannerCount, setStreakBannerCount] = useState(3);
  const [streakAnimKey, setStreakAnimKey] = useState(0);
  const [achievementAnimKey, setAchievementAnimKey] = useState(0);

  const [summaryPreset, setSummaryPreset] = useState<SummaryPreset>('perfect');
  const [summaryReplayKey, setSummaryReplayKey] = useState(0);

  const [lastSfxPlayed, setLastSfxPlayed] = useState<string>('None yet');
  const [lastHapticResult, setLastHapticResult] = useState<string>('Tap a pattern to test');
  const [previewAd, setPreviewAd] = useState<{ id: HouseTestAdId; session: RewardedAdSession } | null>(null);
  const [lastAdPreviewStatus, setLastAdPreviewStatus] = useState<string>('Tap any creative to preview full-screen');

  const launchLabHouseAd = (id: HouseTestAdId) => {
    unlockHouseAdAudio();
    const provider = new SimulatedRewardedAdProvider(3);
    setPreviewAd({ id, session: provider.createSession() });
  };

  const sampleLesson = getLessonById('en-to-ms', 'en-ms-u1-l1');
  const sampleMissed = sampleLesson ? sampleLesson.exercises.slice(0, 2) : [];

  const triggerAnswerDemo = (kind: 'correct' | 'incorrect') => {
    const nextId = answerBurstKey + 1;
    setAnswerDemo(kind);
    setAnswerBurstKey(nextId);
    if (kind === 'correct') {
      setLabOverlay({
        id: nextId * 10 + 1,
        kind: 'correct',
        xpDelta: 5,
        particlePreset: 'sparkle',
        rimauMood: 'correct',
        rimauSpeech: 'Bagus!',
      });
      playSfx('correct');
      vibrate('correct');
    } else {
      setLabOverlay({
        id: nextId * 10 + 2,
        kind: 'incorrect',
        xpDelta: 0,
        particlePreset: null,
        rimauMood: 'incorrect',
        rimauSpeech: 'Tak apa! Cuba lagi.',
      });
      playSfx('incorrect');
      vibrate('incorrect');
    }
  };

  const triggerRimauState = (mood: RimauAnimationState) => {
    setSelectedRimauMood(mood);
    setRimauReplayKey((k) => k + 1);
    if (mood === 'correct' || mood === 'thumbs-up') playSfx('correct');
    else if (mood === 'incorrect') playSfx('incorrect');
    else if (mood === 'combo') playSfx('comboMilestone', 5);
    else if (mood === 'perfect') playSfx('perfectLesson');
    else if (mood === 'streak') playSfx('streakIncreased');
    else if (mood === 'achievement') playSfx('achievementUnlocked');
    else if (mood === 'jumping' || mood === 'cheering') playSfx('tigerCelebrate');
    else playSfx('tap');
  };

  const triggerComboMilestone = (threshold: number) => {
    const found = DEFAULT_COMBO_MILESTONES.find((m) => m.threshold === threshold) ?? null;
    const nextKey = comboBurstKey + 1;
    setDemoCombo(threshold);
    setDemoMilestone(found);
    setComboBurstKey(nextKey);
    const preset: ParticlePreset =
      threshold >= 20 ? 'tiger' : threshold >= 10 ? 'gold' : threshold >= 5 ? 'flame' : 'sparkle';
    setComboPreset(preset);
    setLabOverlay({
      id: nextKey * 100 + threshold,
      kind: 'milestone',
      xpDelta: 5,
      milestone: found,
      particlePreset: preset,
      rimauMood:
        threshold >= 20
          ? 'perfect'
          : threshold >= 15
            ? 'jumping'
            : threshold >= 10
              ? 'cheering'
              : threshold >= 5
                ? 'combo'
                : 'thumbs-up',
      rimauSpeech: found?.malayTitle,
    });
    playSfx('comboMilestone', threshold);
    vibrate('comboMilestone');
    if (threshold >= 15) {
      window.setTimeout(() => playSfx('tigerCelebrate'), 340);
    }
  };

  const triggerXpPulse = () => {
    setXpCounter((prev) => prev + 15);
    playSfx('xpEarned');
    vibrate('correct');
  };

  const triggerStreakDemo = () => {
    setStreakBannerCount((c) => c + 1);
    setStreakAnimKey((k) => k + 1);
    playSfx('streakIncreased');
    vibrate('comboMilestone');
  };

  const triggerAchievementDemo = () => {
    setAchievementAnimKey((k) => k + 1);
    playSfx('achievementUnlocked');
    vibrate('achievement');
  };

  const playSoundboardItem = (id: SoundEffectId, label: string) => {
    const ok = playSfx(id, id === 'comboIncrease' ? Math.max(2, demoCombo || 4) : 1);
    setLastSfxPlayed(
      ok
        ? `Played "${label}" (${Math.round(state.profile.sfxVolume * 100)}% vol)`
        : state.profile.sfxEnabled
          ? `Suppressed or ducked "${label}" (speech active or browser audio locked)`
          : 'Sound effects are turned off in Settings.',
    );
  };

  const testHapticPattern = (pattern: HapticPattern, label: string) => {
    const fired = triggerHaptic(pattern, state.profile.hapticsEnabled);
    setLastHapticResult(
      fired
        ? `Triggered "${label}" vibration pattern on device.`
        : !state.profile.hapticsEnabled
          ? 'Vibration is turned off in Settings.'
          : 'Vibration API unavailable on this browser/device (gracefully ignored).',
    );
  };

  const summaryMetrics: LessonSummaryMetrics = {
    lessonTitle: 'Greetings & Politeness',
    courseId: 'en-to-ms',
    scorePercent: summaryPreset === 'perfect' ? 100 : summaryPreset === 'unit' ? 92 : 86,
    correctCount: summaryPreset === 'perfect' ? 7 : 6,
    totalExercises: 7,
    xpEarned: summaryPreset === 'perfect' ? 60 : summaryPreset === 'unit' ? 50 : 45,
    bestCombo: summaryPreset === 'best-combo' ? 10 : summaryPreset === 'perfect' ? 7 : 5,
    elapsedSeconds: 142,
    newVocabCount: 5,
    isPerfect: summaryPreset === 'perfect',
    isNewBestCombo: summaryPreset === 'best-combo',
    streakIncreased: summaryPreset === 'perfect' || summaryPreset === 'standard',
    newStreakCount: Math.max(1, state.progress.streak.current || 4),
    dailyGoalReachedNow: summaryPreset === 'standard',
    unitCompletedNow: summaryPreset === 'unit',
    completedUnitOrder: summaryPreset === 'unit' ? 1 : undefined,
    unitBonusXpAwarded: summaryPreset === 'unit' ? 50 : 0,
    unlockedNextUnitOrder: summaryPreset === 'unit' ? 2 : undefined,
    newlyUnlockedAchievements: summaryPreset === 'perfect' ? ['first-lesson', 'mastery-focus'] : [],
    missedExercises: summaryPreset === 'standard' ? sampleMissed : [],
  };

  const activeRimauMeta =
    RIMAU_ANIMATION_STATES.find((s) => s.id === selectedRimauMood) ?? RIMAU_ANIMATION_STATES[0];

  return (
    <div style={{ minHeight: '100dvh', paddingBottom: '56px' }}>
      <LessonOverlayEffects event={labOverlay} />
      <header className="app-header">
        <div className="container app-header-inner">
          <Link to="/" className="brand-lockup" aria-label="LearnMalayLah Home">
            <BrandLogo size={34} />
            <span>LearnMalayLah</span>
          </Link>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm desktop-only-btn"
              onClick={() => setPhonePreviewMode(true)}
              title="Preview Lab in 390×844 phone viewport"
            >
              <Smartphone size={15} aria-hidden="true" />
              <span>Phone View</span>
            </button>
            <Link to="/learn" className="btn btn-ghost btn-sm">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Learn</span>
            </Link>
            <button
              type="button"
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

      <main
        className="container-narrow animate-rise"
        style={{ paddingTop: '20px', display: 'grid', gap: '16px' }}
      >
        {/* Intro & Quick Preference Bar */}
        <section className="card-elevated card-padded" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <span className="badge badge-culture">Dev-Only Lab</span>
            <span className="badge badge-standard">15 Rimau States · 13 Original SFX</span>
            <span className="badge badge-neutral">
              Motion: {effectiveReducedMotion ? 'Reduced' : 'Full'}
            </span>
          </div>
          <div>
            <h1 style={{ fontSize: 'clamp(1.4rem, 4.8vw, 1.85rem)', marginBottom: '4px' }}>
              Animation &amp; Feedback Lab
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Test every answer reaction, Rimau animation state, combo milestone, celebration screen,
              synthesized sound effect, and vibration pattern without changing saved lesson progress.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${state.profile.sfxEnabled ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => updateProfile({ sfxEnabled: !state.profile.sfxEnabled })}
            >
              SFX: {state.profile.sfxEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${state.profile.mascotAnimationsEnabled ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() =>
                updateProfile({ mascotAnimationsEnabled: !state.profile.mascotAnimationsEnabled })
              }
            >
              Mascot Anim: {state.profile.mascotAnimationsEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${state.profile.celebrationsEnabled ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() =>
                updateProfile({ celebrationsEnabled: !state.profile.celebrationsEnabled })
              }
            >
              Particles: {state.profile.celebrationsEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${effectiveReducedMotion ? 'btn-gold' : 'btn-secondary'}`}
              onClick={() =>
                updateProfile({ reducedMotion: effectiveReducedMotion ? 'off' : 'on' })
              }
            >
              Reduced Motion: {effectiveReducedMotion ? 'On' : 'Off'}
            </button>
          </div>
        </section>

        {/* 0. Full-Screen Animated House Test Ads Showcase */}
        <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.12rem', margin: 0 }}>0. Full-Screen Animated House Test Ads (5s)</h2>
            <span className="badge badge-conversational">4 Original Rimau Creatives</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Preview all 4 Private Beta house test advertisements full-screen without altering real heart balances or loading commercial ad SDKs.
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {HOUSE_TEST_ADS.map((ad) => (
              <button
                key={ad.id}
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => launchLabHouseAd(ad.id)}
              >
                <Play size={14} aria-hidden="true" />
                <span>{ad.title}</span>
              </button>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }} role="status">
            {lastAdPreviewStatus}
          </p>
        </section>

        {previewAd && (
          <RewardedAdModal
            key={previewAd.session.transactionId}
            session={previewAd.session}
            forcedAdId={previewAd.id}
            reducedMotion={effectiveReducedMotion}
            soundEnabled={state.profile.sfxEnabled}
            onPlaySfx={playSfx}
            onComplete={(txId) => {
              setPreviewAd(null);
              setLastAdPreviewStatus(`Completed "${previewAd.id}" preview (demo tx ${txId}, +3 demo hearts verified).`);
            }}
            onCancel={(reason) => {
              setPreviewAd(null);
              setLastAdPreviewStatus(reason ?? `Skipped "${previewAd.id}" early (0 hearts awarded).`);
            }}
          />
        )}

        {/* 1. Correct & Incorrect Answer Feedback */}
        <section
          className="card card-padded"
          style={{ display: 'grid', gap: '12px', position: 'relative', overflow: 'hidden' }}
        >
          {answerDemo === 'correct' && (
            <CelebrationParticles preset="sparkle" burstKey={answerBurstKey} active />
          )}
          <h2 style={{ fontSize: '1.12rem' }}>1. Answer Feedback States</h2>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => triggerAnswerDemo('correct')}
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Trigger Correct Answer</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => triggerAnswerDemo('incorrect')}
            >
              <AlertCircle size={15} aria-hidden="true" />
              <span>Trigger Incorrect Answer</span>
            </button>
          </div>

          {answerDemo === 'correct' && (
            <div key={`ans-ok-${answerBurstKey}`} className="feedback-panel success" role="status">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
                  <CheckCircle2 size={20} className="feedback-check-icon" aria-hidden="true" />
                  <span>Bagus! Correct! — Great job!</span>
                </div>
                <span className="xp-float-chip">
                  <Zap size={12} aria-hidden="true" />
                  <span>+5 XP</span>
                </span>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                “Selamat pagi” means “Good morning” in Malaysian Malay.
              </p>
              <RimauMascot
                size="xs"
                mood="correct"
                animationKey={`ok-rx-${answerBurstKey}`}
                speech="Hebat! Keep that rhythm going!"
              />
            </div>
          )}

          {answerDemo === 'incorrect' && (
            <div key={`ans-err-${answerBurstKey}`} className="feedback-panel error" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
                <AlertCircle size={20} aria-hidden="true" />
                <span>Tak apa! Cuba lagi. (No worries — every try builds memory.)</span>
              </div>
              <p style={{ fontSize: '0.9rem' }}>
                <strong>Correct answer:</strong> Selamat pagi
              </p>
              <RimauMascot
                size="xs"
                mood="incorrect"
                animationKey={`err-rx-${answerBurstKey}`}
                speech="Tak apa! Cuba lagi — no hearts lost, we'll revisit this gently."
              />
            </div>
          )}
        </section>

        {/* 2. All 15 Rimau Character Animation States */}
        <section className="card card-padded" style={{ display: 'grid', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <h2 style={{ fontSize: '1.12rem' }}>2. Rimau 15-State Character Animations</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => triggerRimauState(selectedRimauMood)}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Replay State</span>
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '16px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-subtle)',
            }}
          >
            <RimauMascot
              size="md"
              mood={selectedRimauMood}
              animationKey={`${selectedRimauMood}-${rimauReplayKey}`}
              speech={activeRimauMeta.sampleCaption}
              caption={`Active state: ${activeRimauMeta.label} (${activeRimauMeta.id})`}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {RIMAU_ANIMATION_STATES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`btn btn-sm ${selectedRimauMood === item.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => triggerRimauState(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* 3. Consecutive Answer Combos */}
        <section
          className="card card-padded"
          style={{ display: 'grid', gap: '12px', position: 'relative', overflow: 'hidden' }}
        >
          {demoCombo >= 3 && (
            <CelebrationParticles preset={comboPreset} burstKey={comboBurstKey} active />
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <h2 style={{ fontSize: '1.12rem' }}>3. Consecutive Answer Combos</h2>
            {demoCombo > 0 && (
              <span
                key={`lab-combo-${demoCombo}-${comboBurstKey}`}
                className={`lesson-combo-pill ${
                  demoCombo >= 20
                    ? 'tier-tiger'
                    : demoCombo >= 10
                      ? 'tier-gold'
                      : demoCombo >= 5
                        ? 'tier-flame'
                        : ''
                }`}
              >
                <Flame size={13} aria-hidden="true" />
                <span>{demoCombo}× Combo</span>
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {DEFAULT_COMBO_MILESTONES.map((m) => (
              <button
                key={m.threshold}
                type="button"
                className={`btn btn-sm ${demoCombo === m.threshold ? 'btn-gold' : 'btn-secondary'}`}
                onClick={() => triggerComboMilestone(m.threshold)}
              >
                {m.threshold}× Combo
              </button>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setDemoCombo(0);
                setDemoMilestone(null);
              }}
            >
              Reset
            </button>
          </div>

          {demoMilestone && (
            <div key={`ms-${comboBurstKey}`} className="combo-milestone-banner" role="status">
              <RimauMascot
                size="xs"
                mood={
                  demoCombo >= 20
                    ? 'perfect'
                    : demoCombo >= 15
                      ? 'jumping'
                      : demoCombo >= 10
                        ? 'cheering'
                        : demoCombo >= 5
                          ? 'combo'
                          : 'thumbs-up'
                }
                animationKey={`combo-rimau-${comboBurstKey}`}
              />
              <div>
                <div style={{ fontWeight: 800 }}>{demoMilestone.malayTitle}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {demoMilestone.englishSubtitle}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 4. XP, Daily Streak & Achievement Animations */}
        <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
          <h2 style={{ fontSize: '1.12rem' }}>4. XP, Streak &amp; Achievement Celebrations</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={triggerXpPulse}>
              <Zap size={15} aria-hidden="true" />
              <span>+15 XP ({xpCounter} XP)</span>
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={triggerStreakDemo}>
              <Flame size={15} aria-hidden="true" />
              <span>Streak +1 ({streakBannerCount}d)</span>
            </button>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={triggerAchievementDemo}
            >
              <Award size={15} aria-hidden="true" />
              <span>Unlock Achievement</span>
            </button>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            {streakAnimKey > 0 && (
              <div
                key={`streak-${streakAnimKey}`}
                className="summary-highlight-pill summary-pill-streak animate-rise"
              >
                <RimauMascot size="xs" mood="streak" animationKey={`s-${streakAnimKey}`} />
                <span>
                  <strong>{streakBannerCount}-day streak!</strong> Teruskan momentum harian anda!
                </span>
              </div>
            )}

            {achievementAnimKey > 0 && (
              <div
                key={`ach-${achievementAnimKey}`}
                className="summary-highlight-pill summary-pill-achievement animate-rise"
              >
                <RimauMascot size="xs" mood="achievement" animationKey={`a-${achievementAnimKey}`} />
                <span>
                  <strong>Achievement Unlocked:</strong> Sharp Focus (Fokus Hebat)
                </span>
              </div>
            )}
          </div>
        </section>

        {/* 5. Lesson Completion & Perfect Lesson Celebrations */}
        <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
          <h2 style={{ fontSize: '1.12rem' }}>5. Lesson Completion Celebrations</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(
              [
                { id: 'standard', label: 'Standard + Mistakes', icon: Sparkles },
                { id: 'perfect', label: 'Perfect Lesson (100%)', icon: Crown },
                { id: 'best-combo', label: 'New Best Combo', icon: Flame },
                { id: 'unit', label: 'Unit Completed', icon: Trophy },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`btn btn-sm ${summaryPreset === id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setSummaryPreset(id);
                  setSummaryReplayKey((k) => k + 1);
                  if (id === 'perfect') playSfx('perfectLesson');
                  else if (id === 'unit') playSfx('unitComplete');
                  else if (id === 'best-combo') playSfx('comboMilestone', 10);
                  else playSfx('lessonComplete');
                }}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <LessonCelebrationSummary
            key={`${summaryPreset}-${summaryReplayKey}`}
            metrics={summaryMetrics}
            previewMode
            onPracticeAgain={() => {
              setSummaryReplayKey((k) => k + 1);
              playSfx(summaryPreset === 'perfect' ? 'perfectLesson' : 'lessonComplete');
            }}
          />
        </section>

        {/* 6. Original Sound Effect Soundboard & Speech Priority */}
        <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <h2 style={{ fontSize: '1.12rem' }}>6. Original Sound Effects (13 Web Audio Clips)</h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {lastSfxPlayed}
            </span>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <strong>Speech Priority Check:</strong> Start Kore audio, then tap any celebration SFX
              — speech stays clear without overlap.
            </span>
            <AudioButton
              audioId="ms-my-apa-khabar-khabar-baik"
              text="Apa khabar? Khabar baik."
              lang="ms-MY"
              compact
              label="Play Kore Speech"
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
              gap: '8px',
            }}
          >
            {SOUND_EFFECT_CATALOG.map((sfx) => (
              <button
                key={sfx.id}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', padding: '10px 12px' }}
                onClick={() => playSoundboardItem(sfx.id, sfx.label)}
              >
                <Play size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span style={{ display: 'grid', gap: '1px' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>{sfx.label}</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                    {sfx.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 7. Haptic Feedback Tester */}
        <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Vibrate size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h2 style={{ fontSize: '1.12rem' }}>7. Haptic Feedback Tester</h2>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            <strong>Status:</strong> {hapticInfo.supported ? 'API Detected' : 'Not Supported'} —{' '}
            {hapticInfo.note}
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {HAPTIC_PATTERNS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => testHapticPattern(p.id, p.label)}
              >
                <Volume2 size={13} aria-hidden="true" />
                <span>{p.label}</span>
              </button>
            ))}
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }} role="status">
            {lastHapticResult}
          </p>
        </section>

        {/* 8. Gamification Showcase (Safe Preview — zero changes to learner progress) */}
        <section
          className="card card-padded"
          id="gamification-showcase"
          style={{ display: 'grid', gap: '14px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Trophy size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h2 style={{ fontSize: '1.12rem', margin: 0 }}>
              8. Gamification Showcase V3 (Safe Preview Mode)
            </h2>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
            Preview every Celebration Experience V3 streak tier, heart recovery animation, Malaysian
            destination passport stamp, Chapter 1–5 mastery seal, achievement unlock, and multi-event
            sequence with synchronized voice-over and original music — without modifying real learner progress.
          </p>

          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '0.86rem' }}>Daily Streak Tiers &amp; Milestones</strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildDailyStreakEvent({ previousStreak: 0, newStreak: 1, previewMode: true }),
                  );
                }}
              >
                <Flame size={14} aria-hidden="true" />
                <span>Day 1 (Welcome)</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildDailyStreakEvent({ previousStreak: 1, newStreak: 2, previewMode: true }),
                  );
                }}
              >
                <Flame size={14} aria-hidden="true" />
                <span>Day 2 (Regular)</span>
              </button>
              {STREAK_MILESTONE_DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    unlockAudio();
                    triggerCelebration(
                      buildDailyStreakEvent({
                        previousStreak: Math.max(0, day - 1),
                        newStreak: day,
                        previewMode: true,
                      }),
                    );
                  }}
                >
                  <Crown size={14} aria-hidden="true" />
                  <span>{day}-Day Milestone</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '0.86rem' }}>Heart Recovery Animations</strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildHeartRecoveryEvent({
                      kind: 'heart-ad-reward',
                      transactionId: `preview-ad-${Date.now()}`,
                      heartsAdded: 3,
                      newBalance: 5,
                      maxHearts: 5,
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>Ad Reward Catch (+3 ❤️)</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildHeartRecoveryEvent({
                      kind: 'heart-free-gift',
                      transactionId: `preview-gift-${Date.now()}`,
                      heartsAdded: 2,
                      newBalance: 4,
                      maxHearts: 5,
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>Free Heart Gift (+2 ❤️)</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildHeartRecoveryEvent({
                      kind: 'heart-combo-recovery',
                      transactionId: `preview-combo-${Date.now()}`,
                      heartsAdded: 1,
                      comboCount: 3,
                      newBalance: 5,
                      maxHearts: 5,
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Zap size={14} aria-hidden="true" />
                <span>3-in-a-Row Combo Heart (+1 ❤️)</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '0.86rem' }}>
              Unit Destination &amp; Passport Stamping (V3)
            </strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { unitOrder: 1, label: 'Unit 1 · KL Arrival', next: 2 },
                { unitOrder: 2, label: 'Unit 2 · Mamak & Pasar', next: 3 },
                { unitOrder: 4, label: 'Unit 4 · Penang Heritage', next: 5 },
                { unitOrder: 10, label: 'Unit 10 · Mount Kinabalu', next: 11 },
              ].map((u) => (
                <button
                  key={u.unitOrder}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    unlockAudio();
                    triggerCelebration(
                      buildUnitCompleteEvent({
                        unitOrder: u.unitOrder,
                        courseId: 'en-to-ms',
                        bonusXp: 50,
                        lessonsCompleted: 12,
                        totalLessons: 12,
                        unlockedNextUnitOrder: u.next,
                        previewMode: true,
                      }),
                    );
                  }}
                >
                  <Award size={14} aria-hidden="true" />
                  <span>{u.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '0.86rem' }}>
              Chapter Completion &amp; Mastery Seals (Chapters 1–5 Ready)
            </strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[1, 2, 3].map((chOrder) => (
                <button
                  key={chOrder}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    unlockAudio();
                    triggerCelebration(
                      buildChapterCompleteEvent({
                        chapterOrder: chOrder,
                        courseId: 'en-to-ms',
                        unitsCompleted: 10,
                        lessonsCompleted: chOrder === 1 ? 157 : 155,
                        totalXp: chOrder * 2500,
                        previewMode: true,
                      }),
                    );
                  }}
                >
                  <Trophy size={14} aria-hidden="true" />
                  <span>
                    Chapter {chOrder} {chOrder === 3 ? '(Future Ready)' : 'Mastery Seal'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            <strong style={{ fontSize: '0.86rem' }}>Achievement Unlocks &amp; Coherent Queue</strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildAchievementEvent({
                      achievementId: 'first-lesson',
                      category: 'first-lesson',
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Award size={14} aria-hidden="true" />
                <span>First Lesson</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildAchievementEvent({
                      achievementId: 'first-speaking-success',
                      category: 'first-speaking',
                      title: 'First Speaking Success!',
                      malaySubtitle: 'Yakin Bertutur',
                      description: 'You spoke aloud and passed your first interactive speaking exercise!',
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>First Speaking</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildAchievementEvent({
                      achievementId: 'first-perfect-lesson',
                      category: 'first-perfect',
                      title: 'First Perfect Lesson!',
                      malaySubtitle: 'Sempurna 100%',
                      description: 'Every single answer right on the first try — flawless focus!',
                      metricValue: '100%',
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Crown size={14} aria-hidden="true" />
                <span>First Perfect</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildAchievementEvent({
                      achievementId: 'xp-milestone-500',
                      category: 'xp-milestone',
                      title: '500 XP Milestone!',
                      malaySubtitle: 'Pencapaian XP Hebat',
                      description: 'You crossed 500 total XP through steady daily practice.',
                      metricValue: '500 XP',
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Zap size={14} aria-hidden="true" />
                <span>500 XP Milestone</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildAchievementEvent({
                      achievementId: 'combo-milestone-10',
                      category: 'combo-milestone',
                      title: '10× Answer Combo!',
                      malaySubtitle: 'Rentetan Jawapan Hebat',
                      description: '10 consecutive correct answers without a miss!',
                      metricValue: '10×',
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Flame size={14} aria-hidden="true" />
                <span>10× Combo</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildAchievementEvent({
                      achievementId: 'passport-collection-5',
                      category: 'passport-collection',
                      title: '5 Passport Stamps Collected!',
                      malaySubtitle: 'Peneroka Malaysia',
                      description: 'Your Malaysian Travel Passport now holds 5 destination stamps!',
                      metricValue: '5 Stamps',
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Award size={14} aria-hidden="true" />
                <span>Passport Collection</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  unlockAudio();
                  triggerCelebration(
                    buildUnitCompleteEvent({
                      unitOrder: 1,
                      courseId: 'en-to-ms',
                      bonusXp: 50,
                      lessonsCompleted: 12,
                      totalLessons: 12,
                      unlockedNextUnitOrder: 2,
                      previewMode: true,
                    }),
                  );
                  triggerCelebration(
                    buildDailyStreakEvent({ previousStreak: 6, newStreak: 7, previewMode: true }),
                  );
                  triggerCelebration(
                    buildAchievementEvent({
                      achievementId: 'first-perfect-lesson',
                      category: 'first-perfect',
                      title: 'First Perfect Lesson!',
                      malaySubtitle: 'Sempurna 100%',
                      metricValue: '100%',
                      previewMode: true,
                    }),
                  );
                }}
              >
                <Trophy size={14} aria-hidden="true" />
                <span>Play 3-Step Coherent Sequence</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
