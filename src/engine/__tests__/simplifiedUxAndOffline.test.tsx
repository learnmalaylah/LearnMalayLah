import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../App';
import { AppStateProvider } from '../../context/AppStateContext';
import {
  AUDIO_CACHE_NAME,
  downloadCourseForOffline,
  getOfflineStatus,
  removeOfflineAssets,
} from '../offlineAssets';
import { getUnlockedVocabularyCollection } from '../vocabulary';
import {
  createVersionedBackupJson,
  inspectImportedBackupJson,
  mergeGuestStates,
} from '../../storage/backup';
import { createDefaultGuestState, validateGuestState } from '../../storage/db';

function renderAt(initialPath: string) {
  return render(
    <AppStateProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </AppStateProvider>,
  );
}

describe('Simplified Onboarding, Vocabulary Unlocking, Backup & Offline Learning', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('guides a first-time learner through 3-step onboarding and saves their language & goal', async () => {
    const user = userEvent.setup();
    renderAt('/onboarding');

    expect(
      await screen.findByRole('heading', { name: /Selamat datang to LearnMalayLah!/i }),
    ).toBeInTheDocument();

    // Screen 1 -> Screen 2
    await user.click(screen.getByRole('button', { name: /Get Started/i }));
    expect(
      screen.getByRole('heading', { name: /What language would you like to learn\?/i }),
    ).toBeInTheDocument();

    // Screen 2 -> Screen 3 (select English from Bahasa Melayu)
    await user.click(screen.getByRole('button', { name: /English.*Belajar bahasa Inggeris/i }));
    expect(
      screen.getByRole('heading', { name: /Sedia untuk belajar English!/i }),
    ).toBeInTheDocument();

    // Pick 15 min/day and start learning -> lands on Malaysian Adventure roadmap in ms-to-en
    await user.click(screen.getByRole('button', { name: /15 min \/ hari/i }));
    await user.click(screen.getByRole('button', { name: /Mula Belajar/i }));

    expect(
      await screen.findByRole('heading', { name: /Kembara Bahasa Inggeris/i }),
    ).toBeInTheDocument();

    const saved = JSON.parse(window.localStorage.getItem('learnmalaylah_guest_state_v1') || '{}');
    expect(saved.profile.onboardingCompleted).toBe(true);
    expect(saved.profile.activeCourse).toBe('ms-to-en');
    expect(saved.profile.dailyGoalMinutes).toBe(15);
  });

  it('bypasses onboarding automatically for existing learners with saved progress', async () => {
    const existing = createDefaultGuestState();
    existing.profile.onboardingCompleted = false; // older saved user without flag
    existing.profile.activeCourse = 'en-to-ms';
    existing.progress.xp = 45;
    existing.progress.lessons['en-ms-u1-l1'] = {
      lessonId: 'en-ms-u1-l1',
      courseId: 'en-to-ms',
      status: 'completed',
      bestScore: 80,
      lastScore: 80,
      attempts: 1,
      completedAt: Date.now(),
      masteredAt: Date.now(),
    };
    window.localStorage.setItem('learnmalaylah_guest_state_v1', JSON.stringify(existing));

    const migrated = validateGuestState(existing);
    expect(migrated?.profile.onboardingCompleted).toBe(true);

    renderAt('/onboarding');
    expect(await screen.findByRole('heading', { name: /Malaysian Adventure/i })).toBeInTheDocument();
  });

  it('enforces My Vocabulary unlocking rules: empty initially, ignores abandoned lessons, deduplicates, and keeps courses independent', async () => {
    const user = userEvent.setup();
    const state = createDefaultGuestState();

    // Abandoned / in_progress lesson must NOT unlock vocabulary
    state.progress.lessons['en-ms-u1-l1'] = {
      lessonId: 'en-ms-u1-l1',
      courseId: 'en-to-ms',
      status: 'in_progress',
      bestScore: 0,
      lastScore: 0,
      attempts: 1,
      completedAt: null,
      masteredAt: null,
    };

    const abandonedCheck = getUnlockedVocabularyCollection('en-to-ms', state.progress.lessons);
    expect(abandonedCheck.unlockedCount).toBe(0);
    expect(abandonedCheck.totalCourseWords).toBeGreaterThan(40);

    // Direct /reference route shows empty state and never leaks locked words
    window.localStorage.setItem('learnmalaylah_guest_state_v1', JSON.stringify(state));
    const { unmount } = renderAt('/reference');
    expect(
      await screen.findByRole('heading', { name: /Your word collection starts here/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Selamat pagi/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Course reference filter/i })).not.toBeInTheDocument();
    unmount();

    // Completing EN->MS Lesson 1 unlocks its vocabulary without unlocking MS->EN vocabulary
    state.progress.lessons['en-ms-u1-l1'] = {
      lessonId: 'en-ms-u1-l1',
      courseId: 'en-to-ms',
      status: 'completed',
      bestScore: 100,
      lastScore: 100,
      attempts: 2, // replayed — must not duplicate!
      completedAt: Date.now(),
      masteredAt: Date.now(),
    };

    const unlockedEnMs = getUnlockedVocabularyCollection('en-to-ms', state.progress.lessons);
    const unlockedMsEn = getUnlockedVocabularyCollection('ms-to-en', state.progress.lessons);
    expect(unlockedEnMs.unlockedCount).toBe(3);
    expect(unlockedMsEn.unlockedCount).toBe(0);
    expect(new Set(unlockedEnMs.unlockedEntries.map((e) => e.item.lemma)).size).toBe(3);

    window.localStorage.setItem('learnmalaylah_guest_state_v1', JSON.stringify(state));
    renderAt('/vocabulary');

    expect(
      await screen.findByText(new RegExp(`3 / ${unlockedEnMs.totalCourseWords} words collected`)),
    ).toBeInTheDocument();

    // Tap word row to reveal expanded Standard / Everyday / Example details
    const pagiTrigger = screen.getByRole('button', { name: /Selamat pagi\s*Good morning/i });
    expect(pagiTrigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(pagiTrigger);
    expect(pagiTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Standard:/i)).toBeInTheDocument();
    expect(screen.getByText(/Everyday:/i)).toBeInTheDocument();

    // Searching a locked word from Lesson 7 ("Nasi lemak") returns zero results
    await user.type(screen.getByLabelText(/Search unlocked vocabulary/i), 'Nasi lemak');
    expect(screen.getByText(/No unlocked words match/i)).toBeInTheDocument();
  });

  it('exports versioned backups, rejects corrupt JSON, and merges progress without duplicating XP or stamps', () => {
    const base = createDefaultGuestState();
    base.profile.onboardingCompleted = true;
    base.progress.xp = 120;
    base.progress.completedUnits = ['en-ms-unit-1'];
    base.progress.passportStamps['en-ms-unit-1'] = {
      stampId: 'kl-arrival-gate',
      unitId: 'en-ms-unit-1',
      courseId: 'en-to-ms',
      unitOrder: 1,
      earnedAt: 1000,
      bonusXpAwarded: 50,
    };
    base.progress.lessons['en-ms-u1-l1'] = {
      lessonId: 'en-ms-u1-l1',
      courseId: 'en-to-ms',
      status: 'mastered',
      bestScore: 100,
      lastScore: 100,
      attempts: 1,
      completedAt: 1000,
      masteredAt: 1000,
    };

    const json = createVersionedBackupJson(base);
    expect(json).not.toMatch(/GEMINI_API_KEY|AZURE_SPEECH_KEY/i);

    const parsed = inspectImportedBackupJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.summary.xp).toBe(120);
      expect(parsed.summary.completedLessonsEnMs).toBe(1);
      expect(parsed.summary.passportStampsCount).toBe(1);
    }

    // Reject corrupt and non-LearnMalayLah files safely
    expect(inspectImportedBackupJson('{not valid json').ok).toBe(false);
    expect(inspectImportedBackupJson('{"backupFormat":"other-app","backupVersion":1}').ok).toBe(false);

    // Duplicate-proof merge: merging identical + new lesson never doubles XP or passport stamps
    const incoming = createDefaultGuestState();
    incoming.progress.xp = 120;
    incoming.progress.completedUnits = ['en-ms-unit-1'];
    incoming.progress.passportStamps['en-ms-unit-1'] = { ...base.progress.passportStamps['en-ms-unit-1'] };
    incoming.progress.lessons['en-ms-u2-l6'] = {
      lessonId: 'en-ms-u2-l6',
      courseId: 'en-to-ms',
      status: 'completed',
      bestScore: 80,
      lastScore: 80,
      attempts: 1,
      completedAt: 2000,
      masteredAt: 2000,
    };

    const merged = mergeGuestStates(base, incoming);
    expect(merged.progress.xp).toBe(120); // NOT 240!
    expect(merged.progress.completedUnits).toEqual(['en-ms-unit-1']);
    expect(Object.keys(merged.progress.passportStamps)).toEqual(['en-ms-unit-1']);
    expect(Object.keys(merged.progress.lessons).sort()).toEqual(['en-ms-u1-l1', 'en-ms-u2-l6']);
  });

  it('downloads complete HTTP 200 offline audio assets, skips partial 206, resumes cleanly, and preserves progress on removal', async () => {
    const stores = new Map<string, Map<string, Response>>();
    const mockCaches = {
      open: vi.fn(async (name: string) => {
        if (!stores.has(name)) stores.set(name, new Map());
        const store = stores.get(name)!;
        return {
          match: vi.fn(async (url: string) => store.get(url)),
          put: vi.fn(async (url: string, res: Response) => {
            store.set(url, res);
          }),
        };
      }),
      delete: vi.fn(async (name: string) => stores.delete(name)),
    };

    Object.defineProperty(window, 'caches', { value: mockCaches, configurable: true });

    const fetchMock = vi.fn(async (url: string) => {
      // Simulate one partial 206 response that must NOT be cached as a complete offline file
      if (String(url).endsWith('ms-my-ya-boleh.mp3')) {
        return new Response('partial', { status: 206, headers: { 'content-length': '7' } });
      }
      return new Response('ok-audio-bytes', { status: 200, headers: { 'content-length': '14' } });
    });
    vi.stubGlobal('fetch', fetchMock);

    // Save real user progress first to verify offline removal never touches it
    const savedBefore = createDefaultGuestState();
    savedBefore.progress.xp = 95;
    window.localStorage.setItem('learnmalaylah_guest_state_v1', JSON.stringify(savedBefore));

    const firstRun = await downloadCourseForOffline();
    expect(firstRun.failed).toBe(1); // the 206 clip was rejected cleanly!
    expect(stores.get(AUDIO_CACHE_NAME)?.size).toBe(146);

    // Fix the 206 clip to return 200 and resume -> already-cached files are skipped!
    fetchMock.mockImplementation(
      async () => new Response('ok-audio-bytes', { status: 200, headers: { 'content-length': '14' } }),
    );
    const secondRun = await downloadCourseForOffline();
    expect(secondRun.ok).toBe(true);
    expect(secondRun.skippedCached).toBe(firstRun.completed);

    const status = await getOfflineStatus();
    expect(status.isComplete).toBe(true);
    expect(status.cachedAudioCount).toBe(147);
    expect(status.totalAudioCount).toBe(147);
    expect(status.cachedBytes).toBeGreaterThan(0);

    // Removing downloaded offline assets must NOT erase local progress
    await removeOfflineAssets();
    const afterRemove = await getOfflineStatus();
    expect(afterRemove.cachedAssets).toBe(0);
    const progressStillIntact = JSON.parse(
      window.localStorage.getItem('learnmalaylah_guest_state_v1') || '{}',
    );
    expect(progressStillIntact.progress.xp).toBe(95);

    vi.unstubAllGlobals();
  });
});

// Keep within unused import warning clean
void within;
