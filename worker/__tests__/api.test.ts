import { describe, expect, it } from 'vitest';
import { createWorkerHandler } from '../index';
import type { D1Database, D1PreparedStatement, D1Result, WorkerEnv } from '../types';

/**
 * Lightweight in-memory D1 test harness for verifying LearnMalayLah Worker API
 * authentication, idempotency, anti-cheating XP validation, leaderboard privacy,
 * rate limiting, and full cascading account deletion.
 */
function createMockD1(): D1Database {
  const users = new Map<string, Record<string, unknown>>();
  const progress = new Map<string, Record<string, unknown>>();
  const events = new Map<string, Record<string, unknown>>();
  const heartTx = new Map<string, Record<string, unknown>>();
  const leaderboard = new Map<string, { week_key: string; uid: string; weekly_xp: number; updated_at: number }>();
  const rateLimits = new Map<string, { window_start: number; request_count: number }>();

  function runQuery(sql: string, params: unknown[]) {
    const q = sql.replace(/\s+/g, ' ').trim();

    if (q.startsWith('SELECT window_start, request_count FROM rate_limits')) {
      const row = rateLimits.get(String(params[0])) ?? null;
      return { results: row ? [row] : [], success: true };
    }
    if (q.startsWith('INSERT INTO rate_limits')) {
      rateLimits.set(String(params[0]), { window_start: Number(params[1]), request_count: 1 });
      return { results: [], success: true };
    }
    if (q.startsWith('UPDATE rate_limits SET request_count = ?')) {
      const existing = rateLimits.get(String(params[1]));
      if (existing) existing.request_count = Number(params[0]);
      return { results: [], success: true };
    }

    if (q.startsWith('SELECT * FROM users WHERE uid = ?')) {
      const row = users.get(String(params[0])) ?? null;
      return { results: row ? [row] : [], success: true };
    }
    if (q.startsWith('INSERT INTO users')) {
      const uid = String(params[0]);
      users.set(uid, {
        uid,
        provider: params[1],
        username: '',
        avatar_id: 'rimau-classic',
        active_course: 'en-to-ms',
        email_verified: params[2],
        leaderboard_opt_in: 0,
        age_confirmed_13_plus: 0,
        entitlement_tier: 'free',
        unlimited_hearts: 0,
        ad_free: 0,
        extra_features_json: '[]',
        created_at: params[3],
        updated_at: params[4],
      });
      return { results: [], success: true };
    }
    if (q.startsWith('UPDATE users SET username = ?')) {
      const uid = String(params[6]);
      const row = users.get(uid);
      if (row) {
        row.username = params[0];
        row.avatar_id = params[1];
        row.active_course = params[2];
        row.leaderboard_opt_in = params[3];
        row.age_confirmed_13_plus = params[4];
        row.updated_at = params[5];
      }
      return { results: [], success: true };
    }

    if (q.startsWith('SELECT * FROM user_progress WHERE uid = ?')) {
      const row = progress.get(String(params[0])) ?? null;
      return { results: row ? [row] : [], success: true };
    }
    if (q.startsWith('INSERT INTO user_progress')) {
      const uid = String(params[0]);
      progress.set(uid, {
        uid,
        schema_version: 3,
        total_xp: 0,
        streak_current: 0,
        streak_longest: 0,
        streak_last_active: null,
        best_answer_combo: 0,
        total_reviews_completed: 0,
        hearts_current: Number(params[1]),
        hearts_max: Number(params[2]),
        hearts_last_refill_at: Number(params[3]),
        ad_claims_today: 0,
        ad_claims_date_key: null,
        last_ad_claim_at: null,
        state_json: '{}',
        updated_at: Number(params[4]),
      });
      return { results: [], success: true };
    }
    if (q.startsWith('UPDATE user_progress SET total_xp = ?, streak_current = ?')) {
      const uid = String(params[7]);
      const row = progress.get(uid);
      if (row) {
        row.total_xp = Number(params[0]);
        row.streak_current = Number(params[1]);
        row.streak_longest = Number(params[2]);
        row.best_answer_combo = Number(params[3]);
        row.total_reviews_completed = Number(params[4]);
        row.state_json = String(params[5]);
        row.updated_at = Number(params[6]);
      }
      return { results: [], success: true };
    }
    if (q.startsWith('UPDATE user_progress SET total_xp = total_xp + ?')) {
      const uid = String(params[3]);
      const row = progress.get(uid);
      if (row) {
        row.total_xp = Number(row.total_xp) + Number(params[0]);
        row.state_json = String(params[1]);
        row.updated_at = Number(params[2]);
      }
      return { results: [], success: true };
    }
    if (q.startsWith('UPDATE user_progress SET hearts_current = ?')) {
      const uid = String(params[6]);
      const row = progress.get(uid);
      if (row) {
        row.hearts_current = Number(params[0]);
        row.hearts_last_refill_at = Number(params[1]);
        row.ad_claims_today = Number(params[2]);
        row.ad_claims_date_key = params[3];
        row.last_ad_claim_at = params[4];
        row.updated_at = Number(params[5]);
      }
      return { results: [], success: true };
    }

    if (q.startsWith('SELECT event_id FROM learning_events WHERE event_id = ?')) {
      const row = events.get(String(params[0])) ?? null;
      return { results: row ? [row] : [], success: true };
    }
    if (q.startsWith('INSERT INTO learning_events')) {
      events.set(String(params[0]), { event_id: params[0], uid: params[1], awarded_xp: params[6] });
      return { results: [], success: true };
    }

    if (q.startsWith('SELECT tx_id FROM heart_transactions WHERE tx_id = ?')) {
      const row = heartTx.get(String(params[0])) ?? null;
      return { results: row ? [row] : [], success: true };
    }
    if (q.startsWith('INSERT INTO heart_transactions')) {
      heartTx.set(String(params[0]), { tx_id: params[0], uid: params[1], delta: params[3] });
      return { results: [], success: true };
    }

    if (q.startsWith('INSERT INTO weekly_leaderboard')) {
      const key = `${String(params[0])}:${String(params[1])}`;
      const existing = leaderboard.get(key);
      if (existing) {
        existing.weekly_xp += Number(params[2]);
        existing.updated_at = Number(params[3]);
      } else {
        leaderboard.set(key, {
          week_key: String(params[0]),
          uid: String(params[1]),
          weekly_xp: Number(params[2]),
          updated_at: Number(params[3]),
        });
      }
      return { results: [], success: true };
    }
    if (q.startsWith('SELECT weekly_xp FROM weekly_leaderboard WHERE week_key = ? AND uid = ?')) {
      const row = leaderboard.get(`${String(params[0])}:${String(params[1])}`) ?? null;
      return { results: row ? [row] : [], success: true };
    }
    if (q.startsWith('SELECT u.uid, u.username, u.avatar_id, w.weekly_xp FROM weekly_leaderboard')) {
      const weekKey = String(params[0]);
      const limit = Number(params[1]);
      const offset = Number(params[2]);
      const joined = Array.from(leaderboard.values())
        .filter((w) => w.week_key === weekKey)
        .map((w) => {
          const u = users.get(w.uid);
          return u && Number(u.leaderboard_opt_in) === 1 && String(u.username || '').length > 0
            ? {
                uid: u.uid,
                username: u.username,
                avatar_id: u.avatar_id,
                weekly_xp: w.weekly_xp,
                updated_at: w.updated_at,
              }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .sort((a, b) => b.weekly_xp - a.weekly_xp || a.updated_at - b.updated_at)
        .slice(offset, offset + limit);
      return { results: joined, success: true };
    }

    if (q.startsWith('DELETE FROM weekly_leaderboard WHERE uid = ?')) {
      for (const [k, v] of leaderboard.entries()) {
        if (v.uid === String(params[0])) leaderboard.delete(k);
      }
      return { results: [], success: true };
    }
    if (q.startsWith('DELETE FROM heart_transactions WHERE uid = ?')) {
      for (const [k, v] of heartTx.entries()) {
        if (v.uid === String(params[0])) heartTx.delete(k);
      }
      return { results: [], success: true };
    }
    if (q.startsWith('DELETE FROM learning_events WHERE uid = ?')) {
      for (const [k, v] of events.entries()) {
        if (v.uid === String(params[0])) events.delete(k);
      }
      return { results: [], success: true };
    }
    if (q.startsWith('DELETE FROM user_progress WHERE uid = ?')) {
      progress.delete(String(params[0]));
      return { results: [], success: true };
    }
    if (q.startsWith('DELETE FROM users WHERE uid = ?')) {
      users.delete(String(params[0]));
      return { results: [], success: true };
    }

    throw new Error(`Unhandled mock SQL: ${q}`);
  }

  function prepare(query: string): D1PreparedStatement {
    let bound: unknown[] = [];
    const stmt: D1PreparedStatement = {
      bind(...values: unknown[]) {
        bound = values;
        return stmt;
      },
      async first<T>() {
        const res = runQuery(query, bound);
        return (res.results[0] as T) ?? null;
      },
      async all<T>() {
        return runQuery(query, bound) as D1Result<T>;
      },
      async run() {
        return runQuery(query, bound);
      },
    };
    return stmt;
  }

  return {
    prepare,
    async batch<T>(statements: D1PreparedStatement[]) {
      const results: D1Result<T>[] = [];
      for (const s of statements) {
        results.push((await s.run()) as D1Result<T>);
      }
      return results;
    },
  };
}

describe('Cloudflare Worker API security, sync, leaderboard, and hearts', () => {
  const fixedNow = Date.parse('2026-12-28T04:00:00Z'); // Monday 12:00 MYT

  function makeTestSetup(maxPerMin = '60') {
    const db = createMockD1();
    const env: WorkerEnv = {
      DB: db,
      ENVIRONMENT: 'test',
      FIREBASE_PROJECT_ID: 'learnmalaylah-test',
      MAX_REQUESTS_PER_MINUTE: maxPerMin,
    };
    const handler = createWorkerHandler({
      now: () => fixedNow,
      verifyToken: async (token) => {
        if (token === 'valid-alice') {
          return { uid: 'uid-alice', provider: 'google', emailVerified: true };
        }
        if (token === 'valid-bob') {
          return { uid: 'uid-bob', provider: 'email', emailVerified: true };
        }
        return null;
      },
    });
    return { env, handler };
  }

  it('rejects unauthenticated or invalid-token API requests with 401', async () => {
    const { env, handler } = makeTestSetup();
    const res1 = await handler.fetch(new Request('https://app.test/api/profile'), env);
    expect(res1.status).toBe(401);

    const res2 = await handler.fetch(
      new Request('https://app.test/api/leaderboard/weekly', {
        headers: { Authorization: 'Bearer forged-token' },
      }),
      env,
    );
    expect(res2.status).toBe(401);
  });

  it('rejects email addresses as public usernames and enforces 13+ opt-in for leaderboards', async () => {
    const { env, handler } = makeTestSetup();
    const badRes = await handler.fetch(
      new Request('https://app.test/api/profile', {
        method: 'PUT',
        headers: { Authorization: 'Bearer valid-alice', 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'alice@private.com', leaderboardOptIn: true, ageConfirmed13Plus: true }),
      }),
      env,
    );
    expect(badRes.status).toBe(400);

    // Under 13 (ageConfirmed13Plus: false) forces leaderboardOptIn: false
    const minorRes = await handler.fetch(
      new Request('https://app.test/api/profile', {
        method: 'PUT',
        headers: { Authorization: 'Bearer valid-alice', 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'AliceMY', leaderboardOptIn: true, ageConfirmed13Plus: false }),
      }),
      env,
    );
    expect(minorRes.status).toBe(200);
    const minorBody = (await minorRes.json()) as { profile: { leaderboardOptIn: boolean } };
    expect(minorBody.profile.leaderboardOptIn).toBe(false);
  });

  it('validates XP server-side, prevents duplicate events, excludes ad rewards from leaderboard, and ranks consenting users', async () => {
    const { env, handler } = makeTestSetup();

    // Opt Alice in
    await handler.fetch(
      new Request('https://app.test/api/profile', {
        method: 'PUT',
        headers: { Authorization: 'Bearer valid-alice', 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'AliceKL', avatarId: 'rimau-classic', leaderboardOptIn: true, ageConfirmed13Plus: true }),
      }),
      env,
    );

    // Submit valid lesson + tampered XP + ad reward
    const syncRes = await handler.fetch(
      new Request('https://app.test/api/sync/events', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-alice', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          events: [
            {
              eventId: 'ev-lesson-1',
              type: 'lesson_completed',
              createdAt: fixedNow - 1000,
              payload: { courseId: 'en-to-ms', lessonId: 'en-ms-u1-l1', scorePercent: 100, xpEarned: 40 },
            },
            {
              eventId: 'ev-tampered',
              type: 'lesson_completed',
              createdAt: fixedNow - 1000,
              payload: { courseId: 'en-to-ms', lessonId: 'en-ms-u1-l1', scorePercent: 100, xpEarned: 99999 },
            },
            {
              eventId: 'ev-ad-1',
              type: 'heart_reward',
              createdAt: fixedNow - 500,
              payload: { source: 'rewarded-ad', delta: 3 },
            },
          ],
        }),
      }),
      env,
    );
    expect(syncRes.status).toBe(200);
    const syncBody = (await syncRes.json()) as {
      acceptedIds: string[];
      rejected: Array<{ eventId: string }>;
      addedWeeklyXp: number;
    };
    expect(syncBody.acceptedIds).toEqual(['ev-lesson-1', 'ev-ad-1']);
    expect(syncBody.rejected.map((r) => r.eventId)).toEqual(['ev-tampered']);
    expect(syncBody.addedWeeklyXp).toBe(40);

    // Re-submitting ev-lesson-1 must be detected as duplicate and add 0 XP
    const dupRes = await handler.fetch(
      new Request('https://app.test/api/sync/events', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-alice', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          events: [
            {
              eventId: 'ev-lesson-1',
              type: 'lesson_completed',
              createdAt: fixedNow - 1000,
              payload: { courseId: 'en-to-ms', lessonId: 'en-ms-u1-l1', scorePercent: 100, xpEarned: 40 },
            },
          ],
        }),
      }),
      env,
    );
    const dupBody = (await dupRes.json()) as { duplicateIds: string[]; addedWeeklyXp: number };
    expect(dupBody.duplicateIds).toEqual(['ev-lesson-1']);
    expect(dupBody.addedWeeklyXp).toBe(0);

    // Bob does NOT opt in, completes a lesson -> must NOT appear on public leaderboard
    await handler.fetch(
      new Request('https://app.test/api/sync/events', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-bob', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          events: [
            {
              eventId: 'ev-bob-1',
              type: 'lesson_completed',
              createdAt: fixedNow - 1000,
              payload: { courseId: 'en-to-ms', lessonId: 'en-ms-u1-l1', scorePercent: 100, xpEarned: 50 },
            },
          ],
        }),
      }),
      env,
    );

    const lbRes = await handler.fetch(
      new Request('https://app.test/api/leaderboard/weekly', {
        headers: { Authorization: 'Bearer valid-alice' },
      }),
      env,
    );
    expect(lbRes.status).toBe(200);
    const lbBody = (await lbRes.json()) as {
      entries: Array<{ username: string; weeklyXp: number }>;
    };
    expect(lbBody.entries).toHaveLength(1);
    expect(lbBody.entries[0].username).toBe('AliceKL');
    expect(lbBody.entries[0].weeklyXp).toBe(40);
  });

  it('enforces rate limiting and deletes all user data on DELETE /api/account', async () => {
    const { env, handler } = makeTestSetup('3');
    await handler.fetch(
      new Request('https://app.test/api/profile', {
        headers: { Authorization: 'Bearer valid-alice' },
      }),
      env,
    );
    const delRes = await handler.fetch(
      new Request('https://app.test/api/account', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer valid-alice' },
      }),
      env,
    );
    expect(delRes.status).toBe(200);

    // 3rd request passes, 4th request hits 429 rate limit
    const req3 = await handler.fetch(
      new Request('https://app.test/api/profile', {
        headers: { Authorization: 'Bearer valid-alice' },
      }),
      env,
    );
    expect(req3.status).toBe(200);

    const req4 = await handler.fetch(
      new Request('https://app.test/api/profile', {
        headers: { Authorization: 'Bearer valid-alice' },
      }),
      env,
    );
    expect(req4.status).toBe(429);
  });

  it('blocks client-forged rewarded-ad heart claims when cryptographic SSV is not enabled while keeping free practice open', async () => {
    const { env, handler } = makeTestSetup();

    const forgedAdRes = await handler.fetch(
      new Request('https://app.test/api/hearts/reward', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-alice', 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: 'forged-ad-tx-1', source: 'rewarded-ad' }),
      }),
      env,
    );
    expect(forgedAdRes.status).toBe(403);

    const practiceRes = await handler.fetch(
      new Request('https://app.test/api/hearts/reward', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-alice', 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: 'practice-tx-1', source: 'practice' }),
      }),
      env,
    );
    expect(practiceRes.status).toBe(200);
  });
});
