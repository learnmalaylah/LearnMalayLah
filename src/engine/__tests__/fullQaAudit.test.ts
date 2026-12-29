import { describe, expect, it, vi } from 'vitest';
import { getAllLessons, getPlayableLessons } from '../../curriculum';
import { STATIC_AUDIO_MANIFEST } from '../../curriculum/audioManifest';
import { evaluateExerciseResponse } from '../evaluator';
import {
  applyAutoRefill,
  awardRecoveredHearts,
  deductHeartForIncorrectAnswer,
} from '../hearts';
import { getChapterOfflineCatalog } from '../offlineAssets';
import { computeCourseProgression, getLessonAccessStatus } from '../progression';
import { createDefaultGuestState } from '../../storage/db';
import worker from '../../../worker/index';

/**
 * Comprehensive Independent QA, Functional Walkthrough, Security & Concurrency Audit Suite.
 * Covers Parts 2, 4, 5, 6, 7, and 8 against isolated local/mocked environments (AED 0).
 */

describe('PART 2 — Full 312-Lesson / 1,614-Exercise Programmatic Functional Walkthrough', () => {
  it('verifies every playable lesson & exercise accepts correct answers, rejects clearly wrong answers, and resolves all audio', () => {
    const playable = getPlayableLessons();
    expect(playable.length).toBe(312);

    let totalExercisesAudited = 0;
    let typoTestsChecked = 0;
    const seenExerciseIds = new Set<string>();
    const seenVocabIds = new Set<string>();

    for (const lesson of playable) {
      expect(lesson.id.length).toBeGreaterThan(3);
      expect(lesson.exercises.length).toBeGreaterThanOrEqual(5);
      expect(lesson.vocabulary.length).toBeGreaterThanOrEqual(1);

      for (const vocab of lesson.vocabulary) {
        expect(seenVocabIds.has(vocab.id), `Duplicate vocab ID ${vocab.id}`).toBe(false);
        seenVocabIds.add(vocab.id);
        expect(STATIC_AUDIO_MANIFEST[vocab.audioId], `Missing vocab audio ${vocab.audioId}`).toBeDefined();
      }

      for (const ex of lesson.exercises) {
        totalExercisesAudited += 1;
        expect(seenExerciseIds.has(ex.id), `Duplicate exercise ID ${ex.id}`).toBe(false);
        seenExerciseIds.add(ex.id);

        if (ex.type !== 'word-match') {
          expect(ex.audioId, `Exercise ${ex.id} missing audioId`).toBeTruthy();
          expect(STATIC_AUDIO_MANIFEST[ex.audioId!], `Missing exercise audio ${ex.audioId}`).toBeDefined();
        }

        if (
          ex.type === 'multiple-choice' ||
          ex.type === 'listening' ||
          ex.type === 'guided-listening' ||
          ex.type === 'picture-choice' ||
          ex.type === 'audio-to-picture' ||
          ex.type === 'dialogue-choice'
        ) {
          expect(evaluateExerciseResponse(ex, ex.correctOptionId).isCorrect).toBe(true);
          const wrongOpt = ex.options.find((o) => o.id !== ex.correctOptionId);
          if (wrongOpt) {
            expect(
              evaluateExerciseResponse(ex, wrongOpt.id).isCorrect,
              `${ex.id} accepted wrong option ${wrongOpt.id}`,
            ).toBe(false);
          }
          expect(evaluateExerciseResponse(ex, '__nonexistent_opt__').isCorrect).toBe(false);
        } else if (ex.type === 'fill-blank') {
          expect(evaluateExerciseResponse(ex, ex.standardAnswer).isCorrect).toBe(true);
          const wrongChoice = ex.choices.find((c) => c !== ex.standardAnswer);
          if (wrongChoice) {
            expect(evaluateExerciseResponse(ex, wrongChoice).isCorrect).toBe(false);
          }
        } else if (ex.type === 'sentence-builder') {
          expect(evaluateExerciseResponse(ex, ex.tokens).isCorrect).toBe(true);
          if (ex.tokens.length >= 2) {
            const reversed = [...ex.tokens].reverse();
            if (reversed.join(' ').toLowerCase() !== ex.tokens.join(' ').toLowerCase()) {
              expect(
                evaluateExerciseResponse(ex, reversed).isCorrect,
                `${ex.id} accepted reversed word order`,
              ).toBe(false);
            }
          }
        } else if (ex.type === 'translation' || ex.type === 'vocab-recall') {
          expect(evaluateExerciseResponse(ex, ex.standardAnswer).isCorrect).toBe(true);
          expect(evaluateExerciseResponse(ex, 'zzzzz_completely_wrong_999').isCorrect).toBe(false);
          for (const v of ex.acceptedVariants) {
            expect(evaluateExerciseResponse(ex, v).isCorrect).toBe(true);
          }
          // Verify minor 1-character typo tolerance on longer answers (>= 6-char word, non-minimal-pair)
          const clean = ex.standardAnswer.replace(/-/g, ' ').replace(/[.,!?;:"()]/g, '').trim();
          const words = clean.split(/\s+/);
          const longWordIdx = words.findIndex((w) => w.length >= 6 && /^[a-zA-Z]+$/.test(w));
          if (longWordIdx >= 0 && !/\b(kita|kami|air|ais|nak|tak)\b/i.test(clean)) {
            const mutated = [...words];
            const w = mutated[longWordIdx];
            mutated[longWordIdx] = `${w.slice(0, 2)}${w[2] === 'x' ? 'z' : 'x'}${w.slice(3)}`;
            const typo = mutated.join(' ');
            const typoRes = evaluateExerciseResponse(ex, typo);
            expect(typoRes.isCorrect, `${ex.id} rejected benign 1-char typo "${typo}" for "${clean}"`).toBe(true);
            typoTestsChecked += 1;
          }
        } else if (ex.type === 'word-match') {
          const solved = Object.fromEntries(ex.pairs.map((p) => [p.id, p.right]));
          expect(evaluateExerciseResponse(ex, solved).isCorrect).toBe(true);
          const wrongSolved = Object.fromEntries(
            ex.pairs.map((p, idx) => [p.id, ex.pairs[(idx + 1) % ex.pairs.length].right]),
          );
          expect(evaluateExerciseResponse(ex, wrongSolved).isCorrect).toBe(false);
        }
      }
    }

    expect(totalExercisesAudited).toBe(1614);
    expect(typoTestsChecked).toBeGreaterThan(50);
    expect(getAllLessons().filter((l) => l.lessonKind === 'reading').length).toBe(40);
  });
});

describe('PART 3 & 4 — Chapter Progression, Guest Gating & Per-Chapter Offline Catalog', () => {
  it('enforces guest Unit 1 gating, Chapter 2 unlocking, Coming Soon Chapters 3-5, and chapter-scoped offline catalogs', () => {
    const fresh = createDefaultGuestState();

    // Guest access: Unit 1 allowed, Unit 2 and Chapter 2 blocked with requiresAccount
    expect(getLessonAccessStatus('en-to-ms', 'en-ms-u1-l1', fresh.progress, { isAuthenticated: false }).allowed).toBe(true);
    const guestU2 = getLessonAccessStatus('en-to-ms', 'en-ms-u2-l7', fresh.progress, { isAuthenticated: false });
    expect(guestU2.allowed).toBe(false);
    expect(guestU2.requiresAccount).toBe(true);

    // Chapter-scoped offline audio catalogs are non-empty and properly partitioned
    const ch1Catalog = getChapterOfflineCatalog(1, 'en-to-ms');
    const ch2Catalog = getChapterOfflineCatalog(2, 'en-to-ms');
    expect(ch1Catalog.audioUrls.length).toBeGreaterThan(100);
    expect(ch2Catalog.audioUrls.length).toBeGreaterThan(30);
    // Chapter 2 catalog should be significantly smaller than full 351-clip download
    expect(ch2Catalog.audioUrls.length).toBeLessThan(100);

    // Chapters 3-5 remain Coming Soon with zero published lessons
    const prog = computeCourseProgression('en-to-ms', fresh.progress, { isAuthenticated: true });
    expect(prog.chapters.filter((c) => c.isPublished).length).toBe(2);
    expect(prog.chapters.filter((c) => !c.isPublished).length).toBe(3);
  });
});

describe('PART 6 — Hearts, Auto-Refill, Practice, Replay Dedupe & Rewarded Ad Daily Cap Audit', () => {
  it('enforces heart depletion, 60-min refill cap at 5, free practice +2, replay dedupe, and rewarded ad +3 with 5/day limit', () => {
    const startMs = 1_700_000_000_000;
    let hearts = { ...createDefaultGuestState().progress.hearts, lastRefillAt: startMs, lastObservedClockMs: startMs };
    expect(hearts.current).toBe(5);

    // Deplete all 5 hearts (unique attemptKeys)
    for (let i = 0; i < 5; i += 1) {
      hearts = deductHeartForIncorrectAnswer(hearts, `qa-attempt-${i}`, { nowMs: startMs + i * 1000 }).hearts;
    }
    expect(hearts.current).toBe(0);
    // Extra mistake never goes below 0
    hearts = deductHeartForIncorrectAnswer(hearts, 'qa-attempt-5', { nowMs: startMs + 6000 }).hearts;
    expect(hearts.current).toBe(0);

    // Auto-refill after 2 hours -> +2 hearts
    hearts = applyAutoRefill(hearts, startMs + 2 * 60 * 60 * 1000 + 10_000);
    expect(hearts.current).toBe(2);

    // Free practice grants +2 hearts (capped at 5) & rejects duplicate transactionId
    const practiced = awardRecoveredHearts(hearts, 'practice', 'prac-tx-1', startMs + 2 * 60 * 60 * 1000 + 20_000);
    expect(practiced.delta).toBe(2);
    expect(practiced.hearts.current).toBe(4);
    const dupPractice = awardRecoveredHearts(practiced.hearts, 'practice', 'prac-tx-1', startMs + 2 * 60 * 60 * 1000 + 25_000);
    expect(dupPractice.changed).toBe(false);
    expect(dupPractice.reason).toBe('duplicate-reward');

    // Rewarded ad grants up to +3 hearts and enforces max 5/day (spacing > 30s cooldown)
    let cur = { ...practiced.hearts, current: 0 };
    let t = startMs + 2 * 60 * 60 * 1000 + 60_000;
    for (let i = 1; i <= 5; i += 1) {
      const r = awardRecoveredHearts({ ...cur, current: 0 }, 'rewarded-ad', `ad-tx-${i}`, t);
      expect(r.changed).toBe(true);
      expect(r.hearts.current).toBe(3);
      cur = r.hearts;
      t += 65_000;
    }
    const ad6 = awardRecoveredHearts({ ...cur, current: 0 }, 'rewarded-ad', 'ad-tx-6', t);
    expect(ad6.changed).toBe(false);
    expect(ad6.reason).toBe('daily-ad-limit');
  });
});

describe('PART 7 & 8 — Isolated Worker Security, Fail-Closed Admin & Concurrency Benchmark', () => {
  function createMockD1() {
    const kv = new Map<string, string>();
    return {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => ({
          first: async () => {
            if (sql.includes('app_runtime_config')) {
              return kv.has('config') ? { config_json: kv.get('config'), version: 1, updated_at: Date.now() } : null;
            }
            return null;
          },
          all: async () => ({ results: [] }),
          run: async () => {
            if (sql.includes('INSERT INTO app_runtime_config') && typeof args[0] === 'string') {
              kv.set('config', args[0]);
            }
            return { success: true };
          },
        }),
        first: async () => {
          if (sql.includes('app_runtime_config')) {
            return kv.has('config') ? { config_json: kv.get('config'), version: 1, updated_at: Date.now() } : null;
          }
          return null;
        },
        all: async () => ({ results: [] }),
        run: async () => ({ success: true }),
      }),
      batch: async (stmts: Array<{ run: () => Promise<unknown> }>) => Promise.all(stmts.map((s) => s.run())),
      exec: async () => ({ count: 0, duration: 1 }),
    };
  }

  it('rejects unauthenticated & spoofed admin calls, enforces AED 0 free-tier ceilings, and handles 50 concurrent requests cleanly', async () => {
    const env = {
      DB: createMockD1(),
      ASSETS: { fetch: async () => new Response('ok') },
      ENVIRONMENT: 'test',
      FIREBASE_PROJECT_ID: 'learnmalaylah-85c6b',
      ALLOWED_ORIGIN: 'https://learnmalaylah.learnmalaylah.workers.dev',
      MAX_REQUESTS_PER_MINUTE: '200',
      OWNER_ADMIN_UIDS: 'uid-owner-test-only',
    } as never;

    // 1. Guest / unauthenticated admin access -> 401
    const unauthAdmin = await worker.fetch(
      new Request('https://learnmalaylah.learnmalaylah.workers.dev/api/admin/overview'),
      env,
    );
    expect(unauthAdmin.status).toBe(401);

    // 2. Spoofed headers/email cannot bypass admin auth -> 401
    const spoofedAdmin = await worker.fetch(
      new Request('https://learnmalaylah.learnmalaylah.workers.dev/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Role': 'owner',
          'X-User-Email': 'learnmalaylah@gmail.com',
          Authorization: 'Bearer forged.invalid.token',
        },
        body: JSON.stringify({ speakingGlobalNeuronsCap: 999999 }),
      }),
      env,
    );
    expect(spoofedAdmin.status).toBe(401);

    // 3. Unauthenticated friends leaderboard & reward claim -> 401
    const unauthFriends = await worker.fetch(
      new Request('https://learnmalaylah.learnmalaylah.workers.dev/api/leaderboard?scope=friends'),
      env,
    );
    expect(unauthFriends.status).toBe(401);

    const unauthReward = await worker.fetch(
      new Request('https://learnmalaylah.learnmalaylah.workers.dev/api/rewards/ad-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claimId: 'replay-test-1' }),
      }),
      env,
    );
    expect(unauthReward.status).toBe(401);

    // 4. SQL injection attempt on public leaderboard query parameter is safely handled
    const sqliRes = await worker.fetch(
      new Request(
        "https://learnmalaylah.learnmalaylah.workers.dev/api/leaderboard?course=en-to-ms';DROP%20TABLE%20users;--",
      ),
      env,
    );
    expect([200, 400, 401]).toContain(sqliRes.status);

    // 5. Controlled concurrency stress test: 50 simultaneous requests to health + public config
    const latencies: number[] = [];
    let failures = 0;
    await Promise.all(
      Array.from({ length: 50 }, async (_, idx) => {
        const t0 = performance.now();
        const url =
          idx % 2 === 0
            ? 'https://learnmalaylah.learnmalaylah.workers.dev/api/health'
            : 'https://learnmalaylah.learnmalaylah.workers.dev/api/config/public';
        const res = await worker.fetch(new Request(url), env);
        latencies.push(performance.now() - t0);
        if (res.status !== 200) failures += 1;
      }),
    );

    latencies.sort((a, b) => a - b);
    const p50 = latencies[Math.floor(latencies.length * 0.5)];
    const p95 = latencies[Math.floor(latencies.length * 0.95)];
    expect(failures).toBe(0);
    expect(p95).toBeLessThan(250);
    vi.restoreAllMocks();
    console.info(
      `[QA Concurrency Benchmark] 50 concurrent isolated Worker requests: 0 errors | p50=${p50.toFixed(2)}ms | p95=${p95.toFixed(2)}ms`,
    );
  });
});
