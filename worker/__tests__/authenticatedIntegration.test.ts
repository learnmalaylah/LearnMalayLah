// @vitest-environment node
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire('node:sqlite') as typeof import('node:sqlite');
import { createWorkerHandler } from '../index';
import type {
  D1Database,
  D1PreparedStatement,
  D1Result,
  VerifiedAuthUser,
  WorkerEnv,
} from '../types';

/**
 * Real SQLite-backed D1 adapter for isolated authenticated integration tests.
 * Executes actual production SQL migrations (`0001_initial_schema.sql` +
 * `0003_owner_admin_platform.sql`) against an ephemeral in-memory SQLite database.
 */
function createSqliteD1(): D1Database {
  const sqlite = new DatabaseSync(':memory:');
  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  const m1 = fs.readFileSync(path.join(migrationsDir, '0001_initial_schema.sql'), 'utf8');
  const m3 = fs.readFileSync(path.join(migrationsDir, '0003_owner_admin_platform.sql'), 'utf8');
  sqlite.exec(m1);
  sqlite.exec(m3);

  function executeStatement(sql: string, params: unknown[]): D1Result<Record<string, unknown>> {
    const trimmed = sql.trim();
    const stmt = sqlite.prepare(trimmed);
    const bound = params.map((p) => (p === undefined ? null : p)) as Array<
      string | number | Uint8Array | null
    >;
    if (/^(SELECT|PRAGMA|WITH)\b/i.test(trimmed)) {
      const rows = stmt.all(...bound) as Array<Record<string, unknown>>;
      return { results: rows, success: true };
    }
    stmt.run(...bound);
    return { results: [], success: true };
  }

  function makePrepared(sql: string, boundParams: unknown[] = []): D1PreparedStatement {
    return {
      bind(...values: unknown[]) {
        return makePrepared(sql, values);
      },
      async first<T = Record<string, unknown>>() {
        const res = executeStatement(sql, boundParams);
        return (res.results[0] as T | undefined) ?? null;
      },
      async run<T = Record<string, unknown>>() {
        return executeStatement(sql, boundParams) as D1Result<T>;
      },
      async all<T = Record<string, unknown>>() {
        return executeStatement(sql, boundParams) as D1Result<T>;
      },
    };
  }

  return {
    prepare(query: string) {
      return makePrepared(query, []);
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]) {
      const out: D1Result<T>[] = [];
      for (const s of statements) {
        out.push(await s.run<T>());
      }
      return out;
    },
  };
}

describe('Authenticated Worker Integration Tests (Isolated Ephemeral SQLite)', () => {
  const TOKENS: Record<string, VerifiedAuthUser> = {
    'tok-temp-alice': { uid: 'uid-temp-alice', provider: 'email', emailVerified: true },
    'tok-temp-bob': { uid: 'uid-temp-bob', provider: 'google', emailVerified: true },
    'tok-temp-charlie': { uid: 'uid-temp-charlie', provider: 'email', emailVerified: true },
    'tok-temp-owner': { uid: 'uid-temp-owner', provider: 'google', emailVerified: true },
  };

  function setupHarness() {
    const db = createSqliteD1();
    const env: WorkerEnv = {
      DB: db,
      FIREBASE_PROJECT_ID: 'learnmalaylah-test-isolated',
      OWNER_ADMIN_UIDS: 'uid-temp-owner',
    };
    const handler = createWorkerHandler({
      verifyToken: async (token) => TOKENS[token] ?? null,
    });

    async function api(
      pathname: string,
      options: { method?: string; token?: string; body?: unknown } = {},
    ) {
      const headers: Record<string, string> = {
        Origin: 'https://learnmalaylah.learnmalaylah.workers.dev',
      };
      if (options.token) headers.Authorization = `Bearer ${options.token}`;
      if (options.body !== undefined) headers['Content-Type'] = 'application/json';
      const req = new Request(`https://learnmalaylah.learnmalaylah.workers.dev${pathname}`, {
        method: options.method ?? 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
      const res = await handler.fetch(req, env);
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      return { status: res.status, data };
    }

    return { api, db, env };
  }

  it('syncs progress, completes friends request/accept/leaderboard/block, and deletes temporary account cleanly', async () => {
    const { api } = setupHarness();

    // 1. Provision Alice, Bob, and Charlie via GET /api/profile + profile setup
    expect((await api('/api/profile', { token: 'tok-temp-alice' })).status).toBe(200);
    expect((await api('/api/profile', { token: 'tok-temp-bob' })).status).toBe(200);
    expect((await api('/api/profile', { token: 'tok-temp-charlie' })).status).toBe(200);

    expect(
      (
        await api('/api/profile', {
          method: 'PUT',
          token: 'tok-temp-alice',
          body: {
            username: 'TempAlice',
            avatarId: 'rimau-classic',
            activeCourse: 'en-to-ms',
            leaderboardOptIn: true,
            ageConfirmed13Plus: true,
          },
        })
      ).status,
    ).toBe(200);

    expect(
      (
        await api('/api/profile', {
          method: 'PUT',
          token: 'tok-temp-bob',
          body: {
            username: 'TempBob',
            avatarId: 'rimau-classic',
            activeCourse: 'en-to-ms',
            leaderboardOptIn: true,
            ageConfirmed13Plus: true,
          },
        })
      ).status,
    ).toBe(200);

    expect(
      (
        await api('/api/profile', {
          method: 'PUT',
          token: 'tok-temp-charlie',
          body: {
            username: 'TempCharlie',
            avatarId: 'rimau-classic',
            activeCourse: 'en-to-ms',
            leaderboardOptIn: true,
            ageConfirmed13Plus: true,
          },
        })
      ).status,
    ).toBe(200);

    // 2. Sync learning events for Alice, Bob, Charlie so all have weekly XP
    const now = Date.now();
    for (const [token, evId] of [
      ['tok-temp-alice', 'ev-alice-1'],
      ['tok-temp-bob', 'ev-bob-1'],
      ['tok-temp-charlie', 'ev-charlie-1'],
    ] as const) {
      const syncRes = await api('/api/sync/events', {
        method: 'POST',
        token,
        body: {
          events: [
            {
              eventId: evId,
              type: 'lesson_completed',
              createdAt: now,
              payload: {
                courseId: 'en-to-ms',
                lessonId: 'en-ms-u1-l1',
                scorePercent: 100,
                xpEarned: 45,
              },
            },
          ],
        },
      });
      expect(syncRes.status).toBe(200);
      expect(syncRes.data.acceptedIds).toEqual([evId]);
    }

    // 3. Alice sends friend request to Bob
    const reqRes = await api('/api/friends/request', {
      method: 'POST',
      token: 'tok-temp-alice',
      body: { username: 'TempBob' },
    });
    expect(reqRes.status).toBe(201);
    const relationshipId = String(reqRes.data.id);

    // Bob sees incoming request and notification
    const bobFriends = await api('/api/friends', { token: 'tok-temp-bob' });
    expect(bobFriends.status).toBe(200);
    expect(Array.isArray(bobFriends.data.friends)).toBe(true);
    expect((bobFriends.data.friends as Array<{ status: string }>)[0]?.status).toBe('pending');

    // Bob accepts Alice's request
    const acceptRes = await api('/api/friends/respond', {
      method: 'POST',
      token: 'tok-temp-bob',
      body: { id: relationshipId, action: 'accept' },
    });
    expect(acceptRes.status).toBe(200);

    // 4. Friends-only leaderboard for Alice includes Alice & Bob, NOT Charlie
    const friendsLb = await api('/api/leaderboard/weekly?scope=friends', {
      token: 'tok-temp-alice',
    });
    expect(friendsLb.status).toBe(200);
    const usernames = (friendsLb.data.entries as Array<{ username: string }>).map(
      (e) => e.username,
    );
    expect(usernames).toContain('TempAlice');
    expect(usernames).toContain('TempBob');
    expect(usernames).not.toContain('TempCharlie');

    // 5. Bob blocks Alice -> Alice cannot send another friend request (403)
    const blockRes = await api('/api/friends/respond', {
      method: 'POST',
      token: 'tok-temp-bob',
      body: { id: relationshipId, action: 'block' },
    });
    expect(blockRes.status).toBe(200);

    const retryReq = await api('/api/friends/request', {
      method: 'POST',
      token: 'tok-temp-alice',
      body: { username: 'TempBob' },
    });
    expect(retryReq.status).toBe(403);

    // 6. Temporary account deletion cleanly erases Alice
    const delRes = await api('/api/account', { method: 'DELETE', token: 'tok-temp-alice' });
    expect(delRes.status).toBe(200);
    expect(delRes.data.ok).toBe(true);
  });

  it('enforces server-side rewarded ad verification, duplicate rejection, daily limit, and owner admin config propagation', async () => {
    const { api } = setupHarness();

    // Provision normal user + owner
    expect((await api('/api/profile', { token: 'tok-temp-alice' })).status).toBe(200);
    expect((await api('/api/profile', { token: 'tok-temp-owner' })).status).toBe(200);

    // Normal user is strictly forbidden (403) from admin routes
    expect((await api('/api/admin/overview', { token: 'tok-temp-alice' })).status).toBe(403);
    expect(
      (
        await api('/api/admin/config', {
          method: 'PUT',
          token: 'tok-temp-alice',
          body: { advertising: { liveRewardedAdsEnabled: true } },
        })
      ).status,
    ).toBe(403);

    // Private Beta default: live rewarded ad claim is rejected (403)
    const liveBlocked = await api('/api/ads/reward-claim', {
      method: 'POST',
      token: 'tok-temp-alice',
      body: { claimId: 'gam-claim-live-0001', mode: 'live' },
    });
    expect(liveBlocked.status).toBe(403);

    // Demo/test rewarded ad claim succeeds (200)
    const demoOk = await api('/api/ads/reward-claim', {
      method: 'POST',
      token: 'tok-temp-alice',
      body: { claimId: 'sim-claim-0001', mode: 'demo' },
    });
    expect(demoOk.status).toBe(200);
    expect(demoOk.data.heartsGranted).toBe(3);

    // Replaying exact same claimId is rejected (409 Conflict)
    const replay = await api('/api/ads/reward-claim', {
      method: 'POST',
      token: 'tok-temp-alice',
      body: { claimId: 'sim-claim-0001', mode: 'demo' },
    });
    expect(replay.status).toBe(409);
    expect(replay.data.duplicate).toBe(true);

    // Owner updates GAM IDs & sets dailyRewardLimit = 1 via PUT /api/admin/config
    const ownerOverview = await api('/api/admin/overview', { token: 'tok-temp-owner' });
    expect(ownerOverview.status).toBe(200);

    const updateRes = await api('/api/admin/config', {
      method: 'PUT',
      token: 'tok-temp-owner',
      body: {
        advertising: {
          liveRewardedAdsEnabled: false,
          testAdsEnabled: true,
          dailyRewardLimit: 1,
          gamNetworkCode: '22639388115',
          gamRewardedAdUnitPath: '/22639388115/learnmalaylah_hearts_rewarded',
          publisherVerificationTag: 'pub-test-tag',
          nonPersonalizedAdsDefault: true,
          underAgeRestricted: true,
        },
      },
    });
    expect(updateRes.status).toBe(200);

    // Public config immediately reflects owner's saved GAM IDs (still liveRewardedAdsEnabled: false)
    const pubCfg = await api('/api/config/public');
    expect(pubCfg.status).toBe(200);
    const adsCfg = (pubCfg.data.config as { advertising: Record<string, unknown> }).advertising;
    expect(adsCfg.liveRewardedAdsEnabled).toBe(false);
    expect(adsCfg.gamNetworkCode).toBe('22639388115');
    expect(adsCfg.gamRewardedAdUnitPath).toBe('/22639388115/learnmalaylah_hearts_rewarded');
    expect(adsCfg.nonPersonalizedAdsDefault).toBe(true);
    expect(adsCfg.underAgeRestricted).toBe(true);

    // Daily limit (now 1) blocks Alice's second distinct claim (429)
    const overLimit = await api('/api/ads/reward-claim', {
      method: 'POST',
      token: 'tok-temp-alice',
      body: { claimId: 'sim-claim-0002', mode: 'demo' },
    });
    expect(overLimit.status).toBe(429);

    // Emergency kill switch blocks claims (503) AND forces liveRewardedAdsEnabled = false
    const killRes = await api('/api/admin/config', {
      method: 'PUT',
      token: 'tok-temp-owner',
      body: {
        advertising: {
          liveRewardedAdsEnabled: true,
          emergencyDisable: true,
        },
      },
    });
    expect(killRes.status).toBe(200);
    const killedAds = (killRes.data.config as { advertising: Record<string, unknown> }).advertising;
    expect(killedAds.emergencyDisable).toBe(true);
    expect(killedAds.liveRewardedAdsEnabled).toBe(false);

    const claimWhileKilled = await api('/api/ads/reward-claim', {
      method: 'POST',
      token: 'tok-temp-bob',
      body: { claimId: 'sim-claim-bob-1', mode: 'demo' },
    });
    expect(claimWhileKilled.status).toBe(503);
  });
});
