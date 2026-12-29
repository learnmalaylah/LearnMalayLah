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

function createFullSqliteD1(): D1Database {
  const sqlite = new DatabaseSync(':memory:');
  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  for (const file of [
    '0001_initial_schema.sql',
    '0003_owner_admin_platform.sql',
    '0004_audio_overrides.sql',
  ]) {
    sqlite.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
  }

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

describe('Isolated Admin Dashboard & Production Reliability QA (Ephemeral SQLite D1)', () => {
  const TOKENS: Record<string, VerifiedAuthUser> = {
    'tok-owner': { uid: 'uid-qa-owner', provider: 'google', emailVerified: true },
    'tok-learner': { uid: 'uid-qa-learner', provider: 'email', emailVerified: true },
  };

  function setupHarness() {
    const db = createFullSqliteD1();
    const env: WorkerEnv = {
      DB: db,
      FIREBASE_PROJECT_ID: 'learnmalaylah-qa-isolated',
      OWNER_ADMIN_UIDS: 'uid-qa-owner',
    };
    const worker = createWorkerHandler({
      verifyToken: async (token) => TOKENS[token] ?? null,
    });
    const call = (
      method: string,
      urlPath: string,
      opts?: { token?: string; body?: unknown },
    ) => {
      const headers: Record<string, string> = {
        Origin: 'https://learnmalaylah.learnmalaylah.workers.dev',
      };
      if (opts?.token) headers.Authorization = `Bearer ${opts.token}`;
      if (opts?.body !== undefined) headers['Content-Type'] = 'application/json';
      const req = new Request(`https://learnmalaylah.learnmalaylah.workers.dev${urlPath}`, {
        method,
        headers,
        body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });
      return worker.fetch(req, env);
    };
    return { call };
  }

  it('enforces fail-closed owner auth (401/403/200), curriculum publish + rollback, and audit logs', async () => {
    const { call } = setupHarness();

    // Unauthenticated & non-owner blocked
    expect((await call('GET', '/api/admin/overview')).status).toBe(401);
    expect((await call('GET', '/api/admin/overview', { token: 'tok-learner' })).status).toBe(403);
    expect((await call('GET', '/api/admin/overview', { token: 'tok-owner' })).status).toBe(200);

    // Save two curriculum drafts and publish v1, then v2, then roll back to v1
    const d1 = await call('POST', '/api/admin/curriculum/draft', {
      token: 'tok-owner',
      body: { label: 'QA Release v1', payload: { rows: [{ lessonId: 'en-ms-u1-l1', exerciseId: 'ex-1' }] } },
    });
    expect(d1.status).toBe(201);

    const d2 = await call('POST', '/api/admin/curriculum/draft', {
      token: 'tok-owner',
      body: { label: 'QA Release v2', payload: { rows: [{ lessonId: 'en-ms-u1-l1', exerciseId: 'ex-2' }] } },
    });
    expect(d2.status).toBe(201);

    const listRes = await call('GET', '/api/admin/curriculum', { token: 'tok-owner' });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { releases: Array<{ version: number; label: string }> };
    const v1 = listJson.releases.find((r) => r.label === 'QA Release v1')!.version;
    const v2 = listJson.releases.find((r) => r.label === 'QA Release v2')!.version;

    expect(
      (await call('POST', '/api/admin/curriculum/publish', { token: 'tok-owner', body: { version: v1 } })).status,
    ).toBe(200);
    expect(
      (await call('POST', '/api/admin/curriculum/publish', { token: 'tok-owner', body: { version: v2 } })).status,
    ).toBe(200);

    // Public published endpoint returns v2 with edge Cache-Control header
    const pubV2 = await call('GET', '/api/curriculum/published');
    expect(pubV2.status).toBe(200);
    expect(pubV2.headers.get('cache-control')).toContain('max-age=60');
    const pubV2Json = (await pubV2.json()) as {
      release: { version: number; payload: { rows: Array<{ exerciseId: string }> } };
    };
    expect(pubV2Json.release.version).toBe(v2);
    expect(pubV2Json.release.payload.rows[0].exerciseId).toBe('ex-2');

    // Rollback to v1
    expect(
      (await call('POST', '/api/admin/curriculum/publish', { token: 'tok-owner', body: { version: v1 } })).status,
    ).toBe(200);
    const pubV1 = (await (await call('GET', '/api/curriculum/published')).json()) as {
      release: { version: number };
    };
    expect(pubV1.release.version).toBe(v1);

    // Audit logs captured every action
    const auditRes = await call('GET', '/api/admin/audit', { token: 'tok-owner' });
    expect(auditRes.status).toBe(200);
    const auditJson = (await auditRes.json()) as { logs: Array<{ action: string }> };
    expect(auditJson.logs.some((l) => l.action.includes('curriculum'))).toBe(true);
  });

  it('validates, uploads, streams, and reverts replacement audio overrides cleanly', async () => {
    const { call } = setupHarness();

    // Reject unsupported MIME
    const badMime = await call('PUT', '/api/admin/audio/ms-my-selamat-pagi/override', {
      token: 'tok-owner',
      body: { mimeType: 'text/plain', dataBase64: Buffer.alloc(512, 1).toString('base64') },
    });
    expect(badMime.status).toBe(400);

    // Reject tiny (<128 B) and oversized (>128 KB) payloads
    const tiny = await call('PUT', '/api/admin/audio/ms-my-selamat-pagi/override', {
      token: 'tok-owner',
      body: { mimeType: 'audio/mpeg', dataBase64: Buffer.from('tiny').toString('base64') },
    });
    expect(tiny.status).toBe(413);

    const oversized = await call('PUT', '/api/admin/audio/ms-my-selamat-pagi/override', {
      token: 'tok-owner',
      body: { mimeType: 'audio/mpeg', dataBase64: Buffer.alloc(140_000, 1).toString('base64') },
    });
    expect(oversized.status).toBe(413);

    // Upload valid MP3 clip (512 bytes)
    const mp3Payload = Buffer.concat([
      Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00'),
      Buffer.alloc(502, 0xaa),
    ]);
    const up = await call('PUT', '/api/admin/audio/ms-my-selamat-pagi/override', {
      token: 'tok-owner',
      body: { mimeType: 'audio/mpeg', dataBase64: mp3Payload.toString('base64') },
    });
    expect(up.status).toBe(200);

    // Public overrides map lists it with Cache-Control
    const listRes = await call('GET', '/api/audio/overrides');
    expect(listRes.status).toBe(200);
    expect(listRes.headers.get('cache-control')).toContain('max-age=60');
    const listJson = (await listRes.json()) as { overrides: Record<string, number> };
    expect(typeof listJson.overrides['ms-my-selamat-pagi']).toBe('number');

    // Public stream returns exact bytes + 1-hour edge cache
    const streamRes = await call('GET', '/api/audio/override/ms-my-selamat-pagi');
    expect(streamRes.status).toBe(200);
    expect(streamRes.headers.get('content-type')).toBe('audio/mpeg');
    expect(streamRes.headers.get('cache-control')).toContain('max-age=3600');
    const streamedBytes = Buffer.from(await streamRes.arrayBuffer());
    expect(streamedBytes.equals(mp3Payload)).toBe(true);

    // Revert override
    const del = await call('DELETE', '/api/admin/audio/ms-my-selamat-pagi/override', {
      token: 'tok-owner',
    });
    expect(del.status).toBe(200);
    expect((await call('GET', '/api/audio/override/ms-my-selamat-pagi')).status).toBe(404);
  });

  it('enforces maintenance mode, live-ad SSV block, and server-side user suspension + restore', async () => {
    const { call } = setupHarness();

    // Register temporary learner profile
    const profRes = await call('PUT', '/api/profile', {
      token: 'tok-learner',
      body: { username: 'qa_temp_learner', avatarId: 'rimau-classic', activeCourse: 'en-to-ms' },
    });
    expect(profRes.status).toBe(200);

    // Enable maintenance mode & try enabling liveRewardedAdsEnabled without SSV
    const cfgRes = await call('PUT', '/api/admin/config', {
      token: 'tok-owner',
      body: {
        appSettings: { maintenanceMode: true, announcement: 'Scheduled check' },
        advertising: { liveRewardedAdsEnabled: true },
        aiSpeaking: { enabled: false, maxUserAttemptsPerDay: 99, globalDailyNeuronBudget: 50000 },
      },
    });
    expect(cfgRes.status).toBe(200);

    const pubCfg = await call('GET', '/api/config/public');
    expect(pubCfg.status).toBe(200);
    expect(pubCfg.headers.get('cache-control')).toContain('max-age=60');
    const pubCfgJson = (await pubCfg.json()) as {
      config: {
        appSettings: { maintenanceMode: boolean };
        advertising: { liveRewardedAdsEnabled: boolean };
        aiSpeaking: { maxUserAttemptsPerDay: number; globalDailyNeuronBudget: number };
      };
      rewardedAdSsvConfigured: boolean;
    };
    expect(pubCfgJson.config.appSettings.maintenanceMode).toBe(true);
    expect(pubCfgJson.rewardedAdSsvConfigured).toBe(false);
    expect(pubCfgJson.config.advertising.liveRewardedAdsEnabled).toBe(false);
    expect(pubCfgJson.config.aiSpeaking.maxUserAttemptsPerDay).toBe(10);
    expect(pubCfgJson.config.aiSpeaking.globalDailyNeuronBudget).toBe(8000);

    // Suspend temporary learner & verify server-side 403 enforcement
    const susp = await call('POST', '/api/admin/users/uid-qa-learner/moderation', {
      token: 'tok-owner',
      body: { status: 'suspended', confirm: true, reason: 'QA suspension verification' },
    });
    expect(susp.status).toBe(200);

    const blockedMutation = await call('PUT', '/api/profile', {
      token: 'tok-learner',
      body: { username: 'should_fail', avatarId: 'rimau-classic', activeCourse: 'en-to-ms' },
    });
    expect(blockedMutation.status).toBe(403);

    // Restore temporary learner & verify access returns
    const restore = await call('POST', '/api/admin/users/uid-qa-learner/moderation', {
      token: 'tok-owner',
      body: { status: 'active', confirm: true, reason: 'QA restore verification' },
    });
    expect(restore.status).toBe(200);

    const allowedAgain = await call('PUT', '/api/profile', {
      token: 'tok-learner',
      body: { username: 'qa_restored_user', avatarId: 'rimau-classic', activeCourse: 'en-to-ms' },
    });
    expect(allowedAgain.status).toBe(200);
  });
});
