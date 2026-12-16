import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../App';
import { AppStateProvider } from '../../context/AppStateContext';
import { validateGuestState } from '../../storage/db';
import {
  createInitialComboState,
  DEFAULT_COMBO_MILESTONES,
  pickCorrectFeedbackPhrase,
  pickIncorrectFeedbackPhrase,
  recordGradedAnswerCombo,
} from '../combo';
import { getHapticSupport, registerHapticProvider, triggerHaptic } from '../haptics';
import { playSoundEffect, SOUND_EFFECT_CATALOG, stopSoundEffects } from '../soundEffects';

function installMockAudioContext() {
  const oscStop = vi.fn();
  const oscStart = vi.fn();
  const oscConnect = vi.fn();
  const gainConnect = vi.fn();

  class FakeAudioContext {
    state = 'running';
    currentTime = 0;
    destination = {};
    resume = vi.fn().mockResolvedValue(undefined);
    createOscillator = vi.fn(() => ({
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: oscConnect,
      disconnect: vi.fn(),
      start: oscStart,
      stop: oscStop,
      onended: null,
    }));
    createGain = vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
        setTargetAtTime: vi.fn(),
      },
      connect: gainConnect,
      disconnect: vi.fn(),
    }));
  }

  Object.defineProperty(window, 'AudioContext', {
    configurable: true,
    writable: true,
    value: FakeAudioContext,
  });

  return { oscStart, oscStop };
}

describe('in-lesson consecutive answer combo engine', () => {
  it('increments combo, tracks highest, triggers configurable milestones, and resets on wrong answer', () => {
    let state = createInitialComboState();

    // 1..5 consecutive correct answers
    let hit3 = null;
    let hit5 = null;
    for (let i = 1; i <= 5; i += 1) {
      const res = recordGradedAnswerCombo(state, `ex-${i}#${i}`, true);
      state = res.state;
      expect(res.wasDuplicate).toBe(false);
      if (i === 3) hit3 = res.milestoneHit;
      if (i === 5) hit5 = res.milestoneHit;
    }

    expect(state.current).toBe(5);
    expect(state.highest).toBe(5);
    expect(hit3?.threshold).toBe(3);
    expect(hit5?.threshold).toBe(5);

    // Wrong answer resets current combo but preserves highest combo
    const wrong = recordGradedAnswerCombo(state, 'ex-6#6', false);
    expect(wrong.state.current).toBe(0);
    expect(wrong.state.highest).toBe(5);
    expect(wrong.milestoneHit).toBeNull();
  });

  it('blocks duplicate submission keys from artificially increasing combo', () => {
    let state = createInitialComboState();
    const first = recordGradedAnswerCombo(state, 'ex-1#0', true);
    state = first.state;
    expect(state.current).toBe(1);

    const dup = recordGradedAnswerCombo(state, 'ex-1#0', true);
    expect(dup.wasDuplicate).toBe(true);
    expect(dup.changed).toBe(false);
    expect(dup.state.current).toBe(1);
    expect(dup.state.highest).toBe(1);
  });

  it('supports custom configurable milestone thresholds and friendly Malaysian praise', () => {
    expect(DEFAULT_COMBO_MILESTONES.map((m) => m.threshold)).toEqual([3, 5, 10, 15, 20]);
    const custom = [{ threshold: 2, tier: 'small' as const, malayTitle: 'Hebat!', englishSubtitle: '2x!' }];
    let state = createInitialComboState();
    state = recordGradedAnswerCombo(state, 'a#0', true, custom).state;
    const second = recordGradedAnswerCombo(state, 'b#1', true, custom);
    expect(second.milestoneHit?.threshold).toBe(2);

    const praise = pickCorrectFeedbackPhrase(0, false);
    expect(praise.malay).toMatch(/Bagus!|Hebat!|Terbaik!|Pandai!|Syabas!|Jom teruskan!/);
    const gentle = pickIncorrectFeedbackPhrase(0);
    expect(gentle.malay).toContain('Tak apa');
  });
});

describe('original sound effects & educational speech priority', () => {
  afterEach(() => {
    stopSoundEffects();
  });

  it('plays all 13 original sound effects when enabled and respects disabled / muted settings', () => {
    installMockAudioContext();
    expect(SOUND_EFFECT_CATALOG.length).toBe(13);

    for (const item of SOUND_EFFECT_CATALOG) {
      expect(playSoundEffect(item.id, { enabled: true, volume: 0.7 })).toBe(true);
    }

    expect(playSoundEffect('correct', { enabled: false, volume: 0.7 })).toBe(false);
    expect(playSoundEffect('correct', { enabled: true, volume: 0 })).toBe(false);
  });

  it('suppresses decorative fanfare when Kore/Aoede pronunciation speech is active', () => {
    installMockAudioContext();
    expect(playSoundEffect('lessonComplete', { enabled: true, volume: 0.8, isSpeechPlaying: true })).toBe(false);
    expect(playSoundEffect('perfectLesson', { enabled: true, volume: 0.8, isSpeechPlaying: true })).toBe(false);
    expect(playSoundEffect('comboMilestone', { enabled: true, volume: 0.8, isSpeechPlaying: true })).toBe(false);
    // Short subtle UI tap still ducks cleanly
    expect(playSoundEffect('tap', { enabled: true, volume: 0.8, isSpeechPlaying: true })).toBe(true);
  });
});

describe('haptic feedback abstraction & unsupported device resilience', () => {
  afterEach(() => {
    registerHapticProvider(null);
  });

  it('gracefully does nothing on browsers without navigator.vibrate and supports custom native bridge', () => {
    const origVibrate = navigator.vibrate;
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: undefined,
    });

    expect(getHapticSupport().supported).toBe(false);
    expect(triggerHaptic('correct', true)).toBe(false);

    const nativeTrigger = vi.fn(() => true);
    registerHapticProvider({
      name: 'mock-native-haptics',
      isSupported: () => true,
      trigger: nativeTrigger,
    });

    expect(getHapticSupport().supported).toBe(true);
    expect(triggerHaptic('comboMilestone', false)).toBe(false);
    expect(triggerHaptic('comboMilestone', true)).toBe(true);
    expect(nativeTrigger).toHaveBeenCalledWith('comboMilestone');

    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: origVibrate,
    });
  });
});

describe('guest state backwards compatibility, settings persistence, and reduced motion', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('hydrates legacy saved guest state cleanly with safe defaults for new feedback preferences', () => {
    const legacySaved = {
      schemaVersion: 1,
      updatedAt: 1700000000000,
      profile: {
        onboardingCompleted: true,
        activeCourse: 'en-to-ms',
        learningGoal: 'living-in-malaysia',
        experienceLevel: 'brand-new',
        dailyGoalMinutes: 10,
        theme: 'dark',
        audioEnabled: true,
        speechRate: 0.92,
        streakEnabled: true,
      },
      progress: {
        xp: 120,
        streak: { current: 4, longest: 4, lastActiveDate: '2026-12-15' },
        dailyMinutes: { '2026-12-15': 10 },
        lessons: {},
        reviewItems: {},
        achievements: ['first-lesson'],
        totalReviewsCompleted: 2,
      },
    };

    const validated = validateGuestState(legacySaved);
    expect(validated).not.toBeNull();
    expect(validated?.progress.xp).toBe(120);
    expect(validated?.progress.streak.current).toBe(4);
    expect(validated?.progress.bestAnswerCombo).toBe(0);
    expect(validated?.profile.sfxEnabled).toBe(true);
    expect(validated?.profile.sfxVolume).toBe(0.7);
    expect(validated?.profile.hapticsEnabled).toBe(true);
    expect(validated?.profile.mascotAnimationsEnabled).toBe(true);
    expect(validated?.profile.celebrationsEnabled).toBe(true);
    expect(validated?.profile.reducedMotion).toBe('system');
  });

  it('persists new Settings toggles and reflects reduced motion on the document root', async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/settings']}>
          <AppRoutes />
        </MemoryRouter>
      </AppStateProvider>,
    );

    const sfxToggle = await screen.findByLabelText(/Sound effects on or off/i);
    expect(sfxToggle).toBeChecked();
    await user.click(sfxToggle);
    expect(sfxToggle).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: /On \(Calm\)/i }));
    expect(document.documentElement.getAttribute('data-reduced-motion')).toBe('true');

    const persisted = JSON.parse(
      window.localStorage.getItem('learnmalaylah_guest_state_v1') || '{}',
    );
    expect(persisted.profile.sfxEnabled).toBe(false);
    expect(persisted.profile.reducedMotion).toBe('on');
  });

  it('configures celebration overlay durations within mobile UX bounds and keeps error corrections persistent until Continue', async () => {
    const { DEFAULT_CELEBRATION_TIMINGS, getComboOverlayDurationMs } = await import(
      '../celebrationConfig'
    );

    expect(DEFAULT_CELEBRATION_TIMINGS.checkmarkMs).toBeGreaterThanOrEqual(300);
    expect(DEFAULT_CELEBRATION_TIMINGS.checkmarkMs).toBeLessThanOrEqual(500);
    expect(DEFAULT_CELEBRATION_TIMINGS.floatingXpMs).toBeGreaterThanOrEqual(600);
    expect(DEFAULT_CELEBRATION_TIMINGS.floatingXpMs).toBeLessThanOrEqual(900);
    expect(getComboOverlayDurationMs(3)).toBe(1000);
    expect(getComboOverlayDurationMs(5)).toBe(1200);
    expect(getComboOverlayDurationMs(10)).toBe(1500);
    expect(getComboOverlayDurationMs(20)).toBeLessThanOrEqual(2000);

    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u1-l1']}>
          <AppRoutes />
        </MemoryRouter>
      </AppStateProvider>,
    );

    await user.click(await screen.findByRole('button', { name: /Begin Exercises/i }));
    // Choose an incorrect answer on Question 1
    await user.click(screen.getByRole('radio', { name: /Selamat malam/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));

    // Correction stays visible in compact bottom dock until Continue is clicked
    const statusDock = screen.getByRole('status');
    expect(statusDock).toHaveTextContent(/Correct answer:/i);
    expect(statusDock).toHaveTextContent(/Selamat pagi/i);
    expect(screen.getByRole('button', { name: /Continue/i })).toBeEnabled();
  });
});
