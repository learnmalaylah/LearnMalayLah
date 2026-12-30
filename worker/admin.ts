import type { D1Database, VerifiedAuthUser, WorkerEnv } from './types';

export interface RuntimeConfig {
  version: number;
  hearts: {
    enabled: boolean;
    maxHearts: number;
    incorrectPenalty: number;
    autoRefillMinutes: number;
    practiceRefillReward: number;
    rewardedAdHearts: number;
    maxDailyRewardedAds: number;
  };
  aiSpeaking: {
    enabled: boolean;
    adaptiveEnabled: boolean;
    /** Public Google learner daily allowance (default 3, clamped 0..3) */
    maxUserAttemptsPerDay: number;
    /** Authorized private-beta tester daily allowance (default 10, clamped 0..10) */
    betaAttemptsPerDay: number;
    /** Verified owner testing daily allowance (default 30, clamped 0..30) */
    ownerAttemptsPerDay: number;
    globalDailyNeuronBudget: number;
    emergencyDisable: boolean;
    maintenanceMessage: string;
  };
  advertising: {
    liveRewardedAdsEnabled: boolean;
    testAdsEnabled: boolean;
    heartsPerReward: number;
    dailyRewardLimit: number;
    eligiblePlacements: string[];
    approvalStatus: 'not-submitted' | 'pending-review' | 'approved' | 'domain-blocked';
    emergencyDisable: boolean;
    gamNetworkCode: string;
    gamRewardedAdUnitPath: string;
    publisherVerificationTag: string;
    nonPersonalizedAdsDefault: boolean;
    underAgeRestricted: boolean;
  };
  appSettings: {
    maintenanceMode: boolean;
    privateBetaMode: boolean;
    notificationsEnabled: boolean;
    leaderboardsEnabled: boolean;
    friendsEnabled: boolean;
    announcement: string;
  };
}

export const DEFAULT_RUNTIME_CONFIG: RuntimeConfig = {
  version: 1,
  hearts: {
    enabled: true,
    maxHearts: 5,
    incorrectPenalty: 1,
    autoRefillMinutes: 60,
    practiceRefillReward: 2,
    rewardedAdHearts: 3,
    maxDailyRewardedAds: 5,
  },
  aiSpeaking: {
    enabled: true,
    adaptiveEnabled: true,
    maxUserAttemptsPerDay: 3,
    betaAttemptsPerDay: 10,
    ownerAttemptsPerDay: 30,
    globalDailyNeuronBudget: 8000,
    emergencyDisable: false,
    maintenanceMessage: '',
  },
  advertising: {
    liveRewardedAdsEnabled: false,
    testAdsEnabled: true,
    heartsPerReward: 3,
    dailyRewardLimit: 5,
    eligiblePlacements: ['hearts-modal', 'post-lesson'],
    approvalStatus: 'not-submitted',
    emergencyDisable: false,
    gamNetworkCode: '',
    gamRewardedAdUnitPath: '',
    publisherVerificationTag: '',
    nonPersonalizedAdsDefault: true,
    underAgeRestricted: true,
  },
  appSettings: {
    maintenanceMode: false,
    privateBetaMode: true,
    notificationsEnabled: true,
    leaderboardsEnabled: true,
    friendsEnabled: true,
    announcement: '',
  },
};

const ALLOWED_ANALYTICS_EVENTS = new Set([
  'lesson_started',
  'lesson_completed',
  'lesson_abandoned',
  'listening_completed',
  'speaking_completed',
  'speaking_skipped',
  'hearts_depleted',
  'free_practice_completed',
  'offline_download_completed',
  'guest_to_account_converted',
  'rewarded_ad_claimed',
  'vocab_missed',
  'grammar_missed',
]);

const ALLOWED_FEEDBACK_CATEGORIES = new Set([
  'incorrect-translation',
  'confusing-grammar',
  'audio-issue',
  'visual-layout',
  'technical-issue',
  'general-suggestion',
]);

const ALLOWED_FEEDBACK_STATUSES = new Set(['new', 'investigating', 'resolved', 'dismissed']);
const ALLOWED_FEEDBACK_PRIORITIES = new Set(['low', 'normal', 'high', 'urgent']);

let schemaInitialized = false;

export async function ensureAdminPlatformSchema(db: D1Database): Promise<void> {
  if (schemaInitialized) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS runtime_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      version INTEGER NOT NULL DEFAULT 1,
      config_json TEXT NOT NULL,
      updated_by TEXT,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      actor_uid TEXT NOT NULL,
      action TEXT NOT NULL,
      target_id TEXT,
      details_json TEXT,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_moderation (
      uid TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'active',
      reason TEXT DEFAULT '',
      updated_by TEXT,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS feedback_reports (
      id TEXT PRIMARY KEY,
      uid TEXT,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      priority TEXT NOT NULL DEFAULT 'normal',
      app_version TEXT DEFAULT '',
      course_id TEXT DEFAULT '',
      unit_id TEXT DEFAULT '',
      lesson_id TEXT DEFAULT '',
      exercise_id TEXT DEFAULT '',
      device_category TEXT DEFAULT 'unknown',
      description TEXT NOT NULL,
      contact_opt_in TEXT DEFAULT '',
      internal_notes TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS analytics_daily_events (
      date_key TEXT NOT NULL,
      event_name TEXT NOT NULL,
      dimension TEXT NOT NULL DEFAULT 'all',
      count INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (date_key, event_name, dimension)
    )`,
    `CREATE TABLE IF NOT EXISTS custom_curriculum_releases (
      version INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL DEFAULT 'draft',
      label TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      published_at INTEGER
    )`,
    `CREATE TABLE IF NOT EXISTS friend_relationships (
      id TEXT PRIMARY KEY,
      requester_uid TEXT NOT NULL,
      addressee_uid TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_notifications (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read_at INTEGER,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS rewarded_ad_claims (
      claim_id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      date_key TEXT NOT NULL,
      provider TEXT NOT NULL,
      hearts_granted INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS audio_review_status (
      audio_id TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'unreviewed',
      notes TEXT DEFAULT '',
      updated_by TEXT,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS audio_overrides (
      audio_id TEXT PRIMARY KEY NOT NULL,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      updated_by TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
  ];
  await db.batch(statements.map((sql) => db.prepare(sql)));
  schemaInitialized = true;
}

/**
 * Checks server-side whether an authenticated learner account is suspended.
 * Fail-open if the moderation table does not exist yet on an unmigrated DB.
 */
export async function isUserSuspended(db: D1Database, uid: string): Promise<boolean> {
  try {
    const row = await db
      .prepare('SELECT status FROM user_moderation WHERE uid = ?')
      .bind(uid)
      .first<{ status: string }>();
    return row?.status === 'suspended';
  } catch {
    return false;
  }
}

/**
 * Strictly verifies owner admin privileges via server-configured Firebase UID allowlist.
 * Fail-closed: if OWNER_ADMIN_UIDS is unset or empty, NOBODY is granted admin access.
 * Never trusts client-side role claims or email-string matching.
 */
export function isAuthorizedOwner(
  authUser: VerifiedAuthUser | null,
  env: WorkerEnv,
): boolean {
  if (!authUser || !authUser.uid) return false;
  const raw = (env.OWNER_ADMIN_UIDS ?? '').trim();
  if (!raw) return false;
  const allowedUids = new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  return allowedUids.has(authUser.uid);
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

/**
 * Server-side validation & clamping for runtime_config.
 * Enforces hard AED 0 free-tier ceilings (max 10 speaking attempts/user/day, max 8,000 Neurons/day).
 */
export function sanitizeRuntimeConfig(
  incoming: unknown,
  current: RuntimeConfig,
): RuntimeConfig {
  const raw = (incoming && typeof incoming === 'object' ? incoming : {}) as Record<string, unknown>;
  const h = (raw.hearts && typeof raw.hearts === 'object' ? raw.hearts : {}) as Record<string, unknown>;
  const ai = (raw.aiSpeaking && typeof raw.aiSpeaking === 'object' ? raw.aiSpeaking : {}) as Record<string, unknown>;
  const ads = (raw.advertising && typeof raw.advertising === 'object' ? raw.advertising : {}) as Record<string, unknown>;
  const app = (raw.appSettings && typeof raw.appSettings === 'object' ? raw.appSettings : {}) as Record<string, unknown>;

  const validApproval = new Set(['not-submitted', 'pending-review', 'approved', 'domain-blocked']);
  const approvalStatus =
    typeof ads.approvalStatus === 'string' && validApproval.has(ads.approvalStatus)
      ? (ads.approvalStatus as RuntimeConfig['advertising']['approvalStatus'])
      : current.advertising.approvalStatus;

  const placements = Array.isArray(ads.eligiblePlacements)
    ? ads.eligiblePlacements
        .filter((p): p is string => typeof p === 'string' && p.length <= 40)
        .slice(0, 6)
    : current.advertising.eligiblePlacements;

  return {
    version: current.version + 1,
    hearts: {
      enabled: typeof h.enabled === 'boolean' ? h.enabled : current.hearts.enabled,
      maxHearts: clampInt(h.maxHearts, 1, 10, current.hearts.maxHearts),
      incorrectPenalty: clampInt(h.incorrectPenalty, 0, 2, current.hearts.incorrectPenalty),
      autoRefillMinutes: clampInt(h.autoRefillMinutes, 15, 180, current.hearts.autoRefillMinutes),
      practiceRefillReward: clampInt(h.practiceRefillReward, 1, 5, current.hearts.practiceRefillReward),
      rewardedAdHearts: clampInt(h.rewardedAdHearts, 1, 5, current.hearts.rewardedAdHearts),
      maxDailyRewardedAds: clampInt(h.maxDailyRewardedAds, 0, 10, current.hearts.maxDailyRewardedAds),
    },
    aiSpeaking: {
      enabled: typeof ai.enabled === 'boolean' ? ai.enabled : current.aiSpeaking.enabled,
      adaptiveEnabled:
        typeof ai.adaptiveEnabled === 'boolean'
          ? ai.adaptiveEnabled
          : current.aiSpeaking.adaptiveEnabled,
      // Hard AED 0 free-tier ceilings: Public 0-3, Beta 0-10, Owner 0-30, max 8,000 Neurons/day
      maxUserAttemptsPerDay: clampInt(ai.maxUserAttemptsPerDay, 0, 3, current.aiSpeaking.maxUserAttemptsPerDay),
      betaAttemptsPerDay: clampInt(ai.betaAttemptsPerDay, 0, 10, current.aiSpeaking.betaAttemptsPerDay),
      ownerAttemptsPerDay: clampInt(ai.ownerAttemptsPerDay, 0, 30, current.aiSpeaking.ownerAttemptsPerDay),
      globalDailyNeuronBudget: clampInt(ai.globalDailyNeuronBudget, 500, 8000, current.aiSpeaking.globalDailyNeuronBudget),
      emergencyDisable:
        typeof ai.emergencyDisable === 'boolean'
          ? ai.emergencyDisable
          : current.aiSpeaking.emergencyDisable,
      maintenanceMessage: cleanText(ai.maintenanceMessage ?? current.aiSpeaking.maintenanceMessage, 240),
    },
    advertising: (() => {
      const emergencyDisable =
        typeof ads.emergencyDisable === 'boolean'
          ? ads.emergencyDisable
          : current.advertising.emergencyDisable;
      const requestedLive =
        typeof ads.liveRewardedAdsEnabled === 'boolean'
          ? ads.liveRewardedAdsEnabled
          : current.advertising.liveRewardedAdsEnabled;
      const rawNetworkCode =
        typeof ads.gamNetworkCode === 'string'
          ? ads.gamNetworkCode.replace(/[^0-9]/g, '').slice(0, 20)
          : current.advertising.gamNetworkCode;
      const rawAdUnitPath =
        typeof ads.gamRewardedAdUnitPath === 'string'
          ? ads.gamRewardedAdUnitPath.trim().slice(0, 120)
          : current.advertising.gamRewardedAdUnitPath;
      const gamRewardedAdUnitPath =
        rawAdUnitPath === '' || /^\/[0-9]+\/[a-zA-Z0-9_./-]+$/.test(rawAdUnitPath)
          ? rawAdUnitPath
          : current.advertising.gamRewardedAdUnitPath;
      const publisherVerificationTag =
        typeof ads.publisherVerificationTag === 'string'
          ? ads.publisherVerificationTag.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100)
          : current.advertising.publisherVerificationTag;
      return {
        // Emergency kill switch always overrides liveRewardedAdsEnabled
        liveRewardedAdsEnabled: emergencyDisable ? false : requestedLive,
        testAdsEnabled:
          typeof ads.testAdsEnabled === 'boolean'
            ? ads.testAdsEnabled
            : current.advertising.testAdsEnabled,
        heartsPerReward: clampInt(ads.heartsPerReward, 1, 5, current.advertising.heartsPerReward),
        dailyRewardLimit: clampInt(ads.dailyRewardLimit, 0, 10, current.advertising.dailyRewardLimit),
        eligiblePlacements: placements.length > 0 ? placements : ['hearts-modal'],
        approvalStatus,
        emergencyDisable,
        gamNetworkCode: rawNetworkCode,
        gamRewardedAdUnitPath,
        publisherVerificationTag,
        nonPersonalizedAdsDefault:
          typeof ads.nonPersonalizedAdsDefault === 'boolean'
            ? ads.nonPersonalizedAdsDefault
            : current.advertising.nonPersonalizedAdsDefault,
        underAgeRestricted:
          typeof ads.underAgeRestricted === 'boolean'
            ? ads.underAgeRestricted
            : current.advertising.underAgeRestricted,
      };
    })(),
    appSettings: {
      maintenanceMode:
        typeof app.maintenanceMode === 'boolean'
          ? app.maintenanceMode
          : current.appSettings.maintenanceMode,
      privateBetaMode:
        typeof app.privateBetaMode === 'boolean'
          ? app.privateBetaMode
          : current.appSettings.privateBetaMode,
      notificationsEnabled:
        typeof app.notificationsEnabled === 'boolean'
          ? app.notificationsEnabled
          : current.appSettings.notificationsEnabled,
      leaderboardsEnabled:
        typeof app.leaderboardsEnabled === 'boolean'
          ? app.leaderboardsEnabled
          : current.appSettings.leaderboardsEnabled,
      friendsEnabled:
        typeof app.friendsEnabled === 'boolean'
          ? app.friendsEnabled
          : current.appSettings.friendsEnabled,
      announcement: cleanText(app.announcement ?? current.appSettings.announcement, 280),
    },
  };
}

export async function loadRuntimeConfig(db: D1Database): Promise<RuntimeConfig> {
  await ensureAdminPlatformSchema(db);
  const row = await db
    .prepare('SELECT version, config_json FROM runtime_config WHERE id = 1')
    .first<{ version: number; config_json: string }>();
  if (!row) return DEFAULT_RUNTIME_CONFIG;
  try {
    const parsed = JSON.parse(row.config_json) as Partial<RuntimeConfig>;
    const mergedAi = { ...DEFAULT_RUNTIME_CONFIG.aiSpeaking, ...(parsed.aiSpeaking ?? {}) };
    return {
      version: row.version,
      hearts: { ...DEFAULT_RUNTIME_CONFIG.hearts, ...(parsed.hearts ?? {}) },
      aiSpeaking: {
        ...mergedAi,
        maxUserAttemptsPerDay: clampInt(mergedAi.maxUserAttemptsPerDay, 0, 3, 3),
        betaAttemptsPerDay: clampInt(mergedAi.betaAttemptsPerDay, 0, 10, 10),
        ownerAttemptsPerDay: clampInt(mergedAi.ownerAttemptsPerDay, 0, 30, 30),
        globalDailyNeuronBudget: clampInt(mergedAi.globalDailyNeuronBudget, 500, 8000, 8000),
      },
      advertising: { ...DEFAULT_RUNTIME_CONFIG.advertising, ...(parsed.advertising ?? {}) },
      appSettings: { ...DEFAULT_RUNTIME_CONFIG.appSettings, ...(parsed.appSettings ?? {}) },
    };
  } catch {
    return DEFAULT_RUNTIME_CONFIG;
  }
}

async function callSpeakingInternal(
  env: WorkerEnv,
  path: string,
  init: RequestInit = {},
): Promise<{ ok: boolean; status: number; data?: Record<string, unknown> }> {
  if (!env.SPEAKING_API) {
    return { ok: false, status: 503 };
  }
  const headers = new Headers(init.headers);
  if (env.SPEAKING_INTERNAL_KEY) {
    headers.set('x-speaking-internal-key', env.SPEAKING_INTERNAL_KEY);
  }
  try {
    const req = new Request(`https://speaking-internal.learnmalaylah${path}`, {
      ...init,
      headers,
    });
    const res = await env.SPEAKING_API.fetch(req);
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 503 };
  }
}

async function syncSpeakingControlsToWorker(
  env: WorkerEnv,
  ai: RuntimeConfig['aiSpeaking'],
  privateBetaMode: boolean,
): Promise<boolean> {
  const res = await callSpeakingInternal(env, '/internal/controls', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      controls: {
        enabled: ai.enabled,
        adaptiveEnabled: ai.adaptiveEnabled,
        privateBetaMode,
        manualMaxUserAttemptsPerDay: ai.maxUserAttemptsPerDay,
        betaMaxUserAttemptsPerDay: ai.betaAttemptsPerDay,
        ownerMaxUserAttemptsPerDay: ai.ownerAttemptsPerDay,
        globalDailyNeuronBudget: ai.globalDailyNeuronBudget,
        emergencyDisable: ai.emergencyDisable,
        maintenanceMessage: ai.maintenanceMessage,
      },
    }),
  });
  return res.ok;
}

async function writeAuditLog(
  db: D1Database,
  actorUid: string,
  action: string,
  targetId: string | null,
  details: Record<string, unknown>,
  nowMs: number,
): Promise<void> {
  const id = `aud_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
  await db
    .prepare(
      `INSERT INTO admin_audit_logs (id, actor_uid, action, target_id, details_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, actorUid, action, targetId, JSON.stringify(details).slice(0, 1000), nowMs)
    .run();
}

function getDateKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/**
 * Handles all Stage 3–12 platform & owner-admin routes.
 * Returns `null` if the pathname is not handled by this module.
 */
export async function handlePlatformAndAdminRoutes(params: {
  request: Request;
  url: URL;
  env: WorkerEnv;
  origin: string;
  nowMs: number;
  authUser: VerifiedAuthUser | null;
  json: (body: unknown, status?: number) => Response;
}): Promise<Response | null> {
  const { request, url, env, nowMs, authUser, json } = params;
  const db = env.DB;
  if (!db) return null;

  // =========================================================================
  // 1. PUBLIC / LEARNER PLATFORM ROUTES (no admin privileges required)
  // =========================================================================

  const cachedJson = (body: unknown, maxAgeSeconds: number = 60): Response => {
    const res = json(body, 200);
    const headers = new Headers(res.headers);
    headers.set('Cache-Control', `public, max-age=${maxAgeSeconds}, stale-while-revalidate=300`);
    return new Response(res.body, { status: 200, headers });
  };

  // GET /api/config/public (cached 60s to minimize D1 reads on free tier)
  if (url.pathname === '/api/config/public' && request.method === 'GET') {
    const config = await loadRuntimeConfig(db);
    const ssvVerified = env.REWARDED_AD_SSV_ENABLED === 'true';
    const safeConfig: RuntimeConfig = ssvVerified
      ? config
      : {
          ...config,
          advertising: {
            ...config.advertising,
            liveRewardedAdsEnabled: false,
          },
        };
    return cachedJson({ config: safeConfig, rewardedAdSsvConfigured: ssvVerified }, 60);
  }

  // GET /api/curriculum/published (cached 60s to minimize D1 reads)
  if (url.pathname === '/api/curriculum/published' && request.method === 'GET') {
    await ensureAdminPlatformSchema(db);
    const latest = await db
      .prepare(
        `SELECT version, label, payload_json, published_at
         FROM custom_curriculum_releases
         WHERE status = 'published'
         ORDER BY version DESC LIMIT 1`,
      )
      .first<{ version: number; label: string; payload_json: string; published_at: number }>();
    if (!latest) return cachedJson({ release: null }, 60);
    try {
      return cachedJson(
        {
          release: {
            version: latest.version,
            label: latest.label,
            publishedAt: latest.published_at,
            payload: JSON.parse(latest.payload_json),
          },
        },
        60,
      );
    } catch {
      return cachedJson({ release: null }, 60);
    }
  }

  // GET /api/audio/overrides (public manifest of owner-uploaded audio replacements; cached 60s)
  if (url.pathname === '/api/audio/overrides' && request.method === 'GET') {
    await ensureAdminPlatformSchema(db);
    const rows = await db
      .prepare('SELECT audio_id, updated_at FROM audio_overrides ORDER BY updated_at DESC')
      .all<{ audio_id: string; updated_at: number }>();
    const overrides: Record<string, number> = {};
    for (const r of rows.results) {
      overrides[r.audio_id] = r.updated_at;
    }
    return cachedJson({ overrides }, 60);
  }

  // GET /api/audio/override/:audioId (public binary stream of owner-uploaded replacement clip; cached 1h)
  const publicAudioOverrideMatch = url.pathname.match(/^\/api\/audio\/override\/([^/]+)$/);
  if (publicAudioOverrideMatch && request.method === 'GET') {
    await ensureAdminPlatformSchema(db);
    const audioId = decodeURIComponent(publicAudioOverrideMatch[1]);
    const row = await db
      .prepare('SELECT mime_type, data_base64 FROM audio_overrides WHERE audio_id = ?')
      .bind(audioId)
      .first<{ mime_type: string; data_base64: string }>();
    if (!row) return json({ error: 'Audio override not found.' }, 404);
    const bin = atob(row.data_base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': row.mime_type,
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': params.origin,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // POST /api/feedback (authenticated or anonymous; XSS-safe plain text)
  if (url.pathname === '/api/feedback' && request.method === 'POST') {
    await ensureAdminPlatformSchema(db);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return json({ error: 'Invalid JSON payload.' }, 400);

    const category = cleanText(body.category, 40) || 'general-suggestion';
    const description = cleanText(body.description, 1000);
    if (!ALLOWED_FEEDBACK_CATEGORIES.has(category)) {
      return json({ error: 'Invalid feedback category.' }, 400);
    }
    if (description.length < 4) {
      return json({ error: 'Please include a short description (at least 4 characters).' }, 400);
    }

    const id = `fb_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
    await db
      .prepare(
        `INSERT INTO feedback_reports (
          id, uid, category, status, priority, app_version, course_id, unit_id,
          lesson_id, exercise_id, device_category, description, contact_opt_in,
          internal_notes, created_at, updated_at
        ) VALUES (?, ?, ?, 'new', 'normal', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`,
      )
      .bind(
        id,
        authUser?.uid ?? null,
        category,
        cleanText(body.appVersion, 48),
        cleanText(body.courseId, 24),
        cleanText(body.unitId, 48),
        cleanText(body.lessonId, 64),
        cleanText(body.exerciseId, 64),
        cleanText(body.deviceCategory, 40) || 'web',
        description,
        cleanText(body.contactOptIn, 120),
        nowMs,
        nowMs,
      )
      .run();

    return json({ ok: true, id }, 201);
  }

  // POST /api/analytics/event (lightweight aggregated counters; zero PII)
  if (url.pathname === '/api/analytics/event' && request.method === 'POST') {
    await ensureAdminPlatformSchema(db);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const eventName = cleanText(body?.event, 48);
    if (!ALLOWED_ANALYTICS_EVENTS.has(eventName)) {
      return json({ error: 'Unsupported analytics event.' }, 400);
    }
    const dimension = cleanText(body?.dimension, 64) || 'all';
    const dateKey = getDateKey(nowMs);
    await db
      .prepare(
        `INSERT INTO analytics_daily_events (date_key, event_name, dimension, count, updated_at)
         VALUES (?, ?, ?, 1, ?)
         ON CONFLICT(date_key, event_name, dimension)
         DO UPDATE SET count = count + 1, updated_at = excluded.updated_at`,
      )
      .bind(dateKey, eventName, dimension, nowMs)
      .run();
    return json({ ok: true });
  }

  // =========================================================================
  // 2. AUTHENTICATED LEARNER ROUTES (Rewarded Ads, Friends, Notifications)
  // =========================================================================

  // POST /api/ads/reward-claim (server-validated, replay-protected, daily-capped)
  if (url.pathname === '/api/ads/reward-claim' && request.method === 'POST') {
    if (!authUser) return json({ error: 'Sign in required to claim ad rewards.' }, 401);
    const config = await loadRuntimeConfig(db);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const claimId = cleanText(body?.claimId, 80);
    const mode = cleanText(body?.mode, 20) || 'live';

    if (!claimId || claimId.length < 8) {
      return json({ error: 'Missing valid claimId.' }, 400);
    }
    if (config.advertising.emergencyDisable) {
      return json({ error: 'Rewarded ads are temporarily paused.' }, 503);
    }
    if (mode === 'live') {
      if (env.REWARDED_AD_SSV_ENABLED !== 'true') {
        return json(
          {
            error:
              'Live rewarded ads are blocked until cryptographic provider Server-Side Verification (SSV) is configured. Replay protection alone cannot verify ad completion.',
          },
          403,
        );
      }
      if (!config.advertising.liveRewardedAdsEnabled || config.advertising.approvalStatus !== 'approved') {
        return json({ error: 'Live rewarded ads are disabled during private beta.' }, 403);
      }
    }
    if (mode === 'demo' && (!config.advertising.testAdsEnabled || !config.appSettings.privateBetaMode)) {
      return json({ error: 'Test rewarded ads are disabled.' }, 403);
    }

    const existing = await db
      .prepare('SELECT claim_id FROM rewarded_ad_claims WHERE claim_id = ?')
      .bind(claimId)
      .first<{ claim_id: string }>();
    if (existing) {
      return json({ ok: false, duplicate: true, error: 'Reward already claimed.' }, 409);
    }

    const dateKey = getDateKey(nowMs);
    const todayCountRow = await db
      .prepare('SELECT COUNT(*) as c FROM rewarded_ad_claims WHERE uid = ? AND date_key = ?')
      .bind(authUser.uid, dateKey)
      .first<{ c: number }>();
    const todayCount = todayCountRow?.c ?? 0;
    if (todayCount >= config.advertising.dailyRewardLimit) {
      return json(
        {
          ok: false,
          error: `Daily rewarded ad limit (${config.advertising.dailyRewardLimit}/day) reached. Use free practice anytime.`,
        },
        429,
      );
    }

    const heartsGranted = config.advertising.heartsPerReward;
    await db
      .prepare(
        `INSERT INTO rewarded_ad_claims (claim_id, uid, date_key, provider, hearts_granted, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(claimId, authUser.uid, dateKey, mode === 'demo' ? 'demo-test' : 'gam-rewarded', heartsGranted, nowMs)
      .run();

    return json({
      ok: true,
      heartsGranted,
      claimsToday: todayCount + 1,
      dailyLimit: config.advertising.dailyRewardLimit,
    });
  }

  // Friends API: GET /api/friends
  if (url.pathname === '/api/friends' && request.method === 'GET') {
    if (!authUser) return json({ error: 'Sign in required.' }, 401);
    await ensureAdminPlatformSchema(db);

    const rows = await db
      .prepare(
        `SELECT f.id, f.requester_uid, f.addressee_uid, f.status, f.created_at,
                u1.username as req_username, u1.avatar_id as req_avatar,
                u2.username as add_username, u2.avatar_id as add_avatar
         FROM friend_relationships f
         LEFT JOIN users u1 ON u1.uid = f.requester_uid
         LEFT JOIN users u2 ON u2.uid = f.addressee_uid
         WHERE f.requester_uid = ? OR f.addressee_uid = ?
         ORDER BY f.updated_at DESC
         LIMIT 100`,
      )
      .bind(authUser.uid, authUser.uid)
      .all<{
        id: string;
        requester_uid: string;
        addressee_uid: string;
        status: string;
        created_at: number;
        req_username: string | null;
        req_avatar: string | null;
        add_username: string | null;
        add_avatar: string | null;
      }>();

    const items = rows.results.map((r) => {
      const isRequester = r.requester_uid === authUser.uid;
      return {
        id: r.id,
        peerUid: isRequester ? r.addressee_uid : r.requester_uid,
        peerUsername: (isRequester ? r.add_username : r.req_username) || 'Learner',
        peerAvatarId: (isRequester ? r.add_avatar : r.req_avatar) || 'rimau-classic',
        direction: isRequester ? 'outgoing' : 'incoming',
        status: r.status,
        createdAt: r.created_at,
      };
    });

    return json({ friends: items });
  }

  // Friends API: POST /api/friends/request (exact username only; no PII exposure)
  if (url.pathname === '/api/friends/request' && request.method === 'POST') {
    if (!authUser) return json({ error: 'Sign in required.' }, 401);
    const config = await loadRuntimeConfig(db);
    if (!config.appSettings.friendsEnabled) {
      return json({ error: 'Friends system is currently disabled.' }, 403);
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const username = cleanText(body?.username, 32);
    if (!username) return json({ error: 'Enter an exact username.' }, 400);

    const target = await db
      .prepare('SELECT uid, username FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1')
      .bind(username)
      .first<{ uid: string; username: string }>();
    if (!target) return json({ error: 'No learner found with that exact username.' }, 404);
    if (target.uid === authUser.uid) {
      return json({ error: 'You cannot send a friend request to yourself.' }, 400);
    }

    const existing = await db
      .prepare(
        `SELECT id, status FROM friend_relationships
         WHERE (requester_uid = ? AND addressee_uid = ?)
            OR (requester_uid = ? AND addressee_uid = ?)
         LIMIT 1`,
      )
      .bind(authUser.uid, target.uid, target.uid, authUser.uid)
      .first<{ id: string; status: string }>();

    if (existing) {
      if (existing.status === 'blocked') {
        return json({ error: 'Cannot send a friend request to this user.' }, 403);
      }
      return json({ error: `Relationship already exists (${existing.status}).` }, 409);
    }

    const id = `fr_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
    await db
      .prepare(
        `INSERT INTO friend_relationships (id, requester_uid, addressee_uid, status, created_at, updated_at)
         VALUES (?, ?, ?, 'pending', ?, ?)`,
      )
      .bind(id, authUser.uid, target.uid, nowMs, nowMs)
      .run();

    // Queue in-app notification for recipient
    const notifId = `ntf_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
    await db
      .prepare(
        `INSERT INTO user_notifications (id, uid, category, title, body, created_at)
         VALUES (?, ?, 'friend-request', 'New friend request', 'A fellow learner sent you a friend request.', ?)`,
      )
      .bind(notifId, target.uid, nowMs)
      .run();

    return json({ ok: true, id, targetUsername: target.username }, 201);
  }

  // Friends API: POST /api/friends/respond (accept / decline / remove / block)
  if (url.pathname === '/api/friends/respond' && request.method === 'POST') {
    if (!authUser) return json({ error: 'Sign in required.' }, 401);
    await ensureAdminPlatformSchema(db);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const relationshipId = cleanText(body?.id, 80);
    const action = cleanText(body?.action, 20);
    if (!relationshipId || !['accept', 'decline', 'remove', 'block'].includes(action)) {
      return json({ error: 'Invalid friend action.' }, 400);
    }

    const rel = await db
      .prepare('SELECT * FROM friend_relationships WHERE id = ?')
      .bind(relationshipId)
      .first<{ id: string; requester_uid: string; addressee_uid: string; status: string }>();
    if (!rel || (rel.requester_uid !== authUser.uid && rel.addressee_uid !== authUser.uid)) {
      return json({ error: 'Friend relationship not found.' }, 404);
    }

    if (action === 'accept') {
      if (rel.addressee_uid !== authUser.uid) {
        return json({ error: 'Only the recipient can accept a friend request.' }, 403);
      }
      await db
        .prepare("UPDATE friend_relationships SET status = 'accepted', updated_at = ? WHERE id = ?")
        .bind(nowMs, rel.id)
        .run();
    } else if (action === 'block') {
      await db
        .prepare("UPDATE friend_relationships SET status = 'blocked', updated_at = ? WHERE id = ?")
        .bind(nowMs, rel.id)
        .run();
    } else {
      await db.prepare('DELETE FROM friend_relationships WHERE id = ?').bind(rel.id).run();
    }
    return json({ ok: true });
  }

  // Notifications API: GET /api/notifications & POST /api/notifications/read
  if (url.pathname === '/api/notifications' && request.method === 'GET') {
    if (!authUser) return json({ error: 'Sign in required.' }, 401);
    await ensureAdminPlatformSchema(db);
    const rows = await db
      .prepare(
        `SELECT id, category, title, body, read_at, created_at
         FROM user_notifications WHERE uid = ?
         ORDER BY created_at DESC LIMIT 30`,
      )
      .bind(authUser.uid)
      .all();
    return json({ notifications: rows.results });
  }

  if (url.pathname === '/api/notifications/read' && request.method === 'POST') {
    if (!authUser) return json({ error: 'Sign in required.' }, 401);
    await ensureAdminPlatformSchema(db);
    await db
      .prepare('UPDATE user_notifications SET read_at = ? WHERE uid = ? AND read_at IS NULL')
      .bind(nowMs, authUser.uid)
      .run();
    return json({ ok: true });
  }

  // =========================================================================
  // 3. STRICTLY OWNER-ONLY ADMIN ROUTES (/api/admin/*)
  // =========================================================================
  if (!url.pathname.startsWith('/api/admin')) {
    return null;
  }

  if (!authUser) {
    return json({ error: 'Authentication required.' }, 401);
  }
  if (!isAuthorizedOwner(authUser, env)) {
    return json({ error: 'Forbidden — owner administrator access required.' }, 403);
  }

  await ensureAdminPlatformSchema(db);

  // GET /api/admin/overview
  if (url.pathname === '/api/admin/overview' && request.method === 'GET') {
    const config = await loadRuntimeConfig(db);
    const dayAgo = nowMs - 24 * 60 * 60 * 1000;
    const weekAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    const todayKey = getDateKey(nowMs);
    const weekAgoKey = getDateKey(weekAgo);

    const [
      totalUsersRow,
      dauRow,
      wauRow,
      newUsersWeekRow,
      feedbackOpenRow,
      todayAdClaimsRow,
      weekAdClaimsRow,
      recentAnalytics,
      feedbackTrendsRows,
      recentSnapshots,
    ] = await Promise.all([
      db.prepare('SELECT COUNT(*) as c FROM users').first<{ c: number }>(),
      db.prepare('SELECT COUNT(*) as c FROM user_progress WHERE updated_at >= ?').bind(dayAgo).first<{ c: number }>(),
      db.prepare('SELECT COUNT(*) as c FROM user_progress WHERE updated_at >= ?').bind(weekAgo).first<{ c: number }>(),
      db.prepare('SELECT COUNT(*) as c FROM users WHERE created_at >= ?').bind(weekAgo).first<{ c: number }>(),
      db.prepare("SELECT COUNT(*) as c FROM feedback_reports WHERE status IN ('new', 'investigating')").first<{ c: number }>(),
      db.prepare('SELECT COUNT(*) as c FROM rewarded_ad_claims WHERE date_key = ?').bind(todayKey).first<{ c: number }>(),
      db.prepare('SELECT COUNT(*) as c FROM rewarded_ad_claims WHERE date_key >= ?').bind(weekAgoKey).first<{ c: number }>(),
      db
        .prepare(
          `SELECT date_key, event_name, SUM(count) as total
           FROM analytics_daily_events
           GROUP BY date_key, event_name
           ORDER BY date_key DESC LIMIT 50`,
        )
        .all<{ date_key: string; event_name: string; total: number }>(),
      db
        .prepare(
          `SELECT category,
                  COUNT(*) as total,
                  SUM(CASE WHEN status IN ('new', 'investigating') THEN 1 ELSE 0 END) as open_count
           FROM feedback_reports
           GROUP BY category
           ORDER BY total DESC
           LIMIT 20`,
        )
        .all<{ category: string; total: number; open_count: number }>(),
      // Bounded aggregate scan (no UIDs selected, no PII returned) for mistake & quest insights
      db
        .prepare(
          `SELECT state_json
           FROM user_progress
           ORDER BY updated_at DESC
           LIMIT 150`,
        )
        .all<{ state_json: string }>()
        .catch(() => ({ results: [] as Array<{ state_json: string }> })),
    ]);

    // Aggregate 7-day event counters from analytics_daily_events
    let lessonStarts7d = 0;
    let lessonCompletions7d = 0;
    let heartRecoveries7d = 0;
    for (const row of recentAnalytics.results) {
      if (row.date_key < weekAgoKey) continue;
      if (row.event_name === 'lesson_started' || row.event_name === 'lesson_start') {
        lessonStarts7d += row.total;
      } else if (row.event_name === 'lesson_completed') {
        lessonCompletions7d += row.total;
      } else if (row.event_name === 'heart_recovered' || row.event_name === 'heart_reward') {
        heartRecoveries7d += row.total;
      }
    }

    // Aggregate privacy-safe learning patterns from bounded snapshots (strictly anonymous counts)
    const exerciseMissMap = new Map<string, { exerciseId: string; lessonId: string; category: string; count: number }>();
    const topicMissMap = new Map<string, number>();
    let dailyQuestParticipants = 0;
    let dailyQuestsClaimed = 0;
    let totalCompletedLessonsAggregate = 0;

    for (const snap of recentSnapshots.results) {
      try {
        const parsed = JSON.parse(snap.state_json) as {
          progress?: {
            lessons?: Record<string, { status?: string }>;
            mistakeHistory?: Array<{ exerciseId?: string; lessonId?: string; category?: string }>;
            dailyQuestState?: {
              lessonsCompleted?: number;
              vocabPractised?: number;
              claimedQuestIds?: string[];
            };
          };
        };
        const prog = parsed?.progress;
        if (!prog) continue;

        if (prog.lessons && typeof prog.lessons === 'object') {
          for (const rec of Object.values(prog.lessons)) {
            if (rec?.status === 'completed' || rec?.status === 'mastered') {
              totalCompletedLessonsAggregate += 1;
            }
          }
        }

        if (prog.dailyQuestState) {
          const claimed = Array.isArray(prog.dailyQuestState.claimedQuestIds)
            ? prog.dailyQuestState.claimedQuestIds.length
            : 0;
          const active =
            (prog.dailyQuestState.lessonsCompleted ?? 0) > 0 ||
            (prog.dailyQuestState.vocabPractised ?? 0) > 0 ||
            claimed > 0;
          if (active) dailyQuestParticipants += 1;
          dailyQuestsClaimed += claimed;
        }

        if (Array.isArray(prog.mistakeHistory)) {
          for (const m of prog.mistakeHistory) {
            const cat = typeof m.category === 'string' && m.category ? m.category : 'vocab';
            topicMissMap.set(cat, (topicMissMap.get(cat) ?? 0) + 1);
            if (typeof m.exerciseId === 'string' && m.exerciseId) {
              const prev = exerciseMissMap.get(m.exerciseId);
              if (prev) {
                prev.count += 1;
              } else {
                exerciseMissMap.set(m.exerciseId, {
                  exerciseId: m.exerciseId,
                  lessonId: typeof m.lessonId === 'string' ? m.lessonId : '',
                  category: cat,
                  count: 1,
                });
              }
            }
          }
        }
      } catch {
        // Skip malformed snapshots safely
      }
    }

    const commonlyMissedExercises = Array.from(exerciseMissMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const difficultTopics = Array.from(topicMissMap.entries())
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return json({
      ownerUid: authUser.uid,
      metrics: {
        totalRegisteredUsers: totalUsersRow?.c ?? 0,
        dailyActiveUsers: dauRow?.c ?? 0,
        weeklyActiveUsers: wauRow?.c ?? 0,
        newRegistrations7d: newUsersWeekRow?.c ?? 0,
        openFeedbackReports: feedbackOpenRow?.c ?? 0,
        rewardedAdClaimsToday: todayAdClaimsRow?.c ?? 0,
      },
      insights: {
        lessonStarts7d,
        lessonCompletions7d: Math.max(lessonCompletions7d, totalCompletedLessonsAggregate),
        heartRecoveries7d,
        adPreviewClaims7d: weekAdClaimsRow?.c ?? 0,
        dailyQuestParticipants,
        dailyQuestsClaimed,
        commonlyMissedExercises,
        difficultTopics,
        feedbackTrends: feedbackTrendsRows.results.map((r) => ({
          category: r.category,
          total: r.total,
          open: r.open_count ?? 0,
        })),
      },
      analytics: recentAnalytics.results,
      config,
    });
  }

  // GET /api/admin/config & PUT /api/admin/config
  if (url.pathname === '/api/admin/config' && request.method === 'GET') {
    const config = await loadRuntimeConfig(db);
    return json({ config });
  }

  if (url.pathname === '/api/admin/config' && request.method === 'PUT') {
    const body = await request.json().catch(() => null);
    const current = await loadRuntimeConfig(db);
    const next = sanitizeRuntimeConfig(body, current);

    await db
      .prepare(
        `INSERT INTO runtime_config (id, version, config_json, updated_by, updated_at)
         VALUES (1, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           version = excluded.version,
           config_json = excluded.config_json,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`,
      )
      .bind(next.version, JSON.stringify(next), authUser.uid, nowMs)
      .run();

    const speakingSyncOk = await syncSpeakingControlsToWorker(
      env,
      next.aiSpeaking,
      next.appSettings.privateBetaMode,
    );

    await writeAuditLog(
      db,
      authUser.uid,
      'update_runtime_config',
      'runtime_config',
      { version: next.version, speakingSyncOk },
      nowMs,
    );
    return json({ ok: true, config: next, speakingSyncOk });
  }

  // GET /api/admin/speaking-analytics (owner-only aggregated adaptive quota & Neuron telemetry)
  if (url.pathname === '/api/admin/speaking-analytics' && request.method === 'GET') {
    const result = await callSpeakingInternal(env, '/internal/analytics', {
      method: 'GET',
    });
    if (!result.ok || !result.data?.analytics) {
      return json({
        available: false,
        analytics: null,
        error: 'Live AI Speaking worker analytics unavailable (check SPEAKING_API binding).',
      });
    }
    return json({
      available: true,
      analytics: result.data.analytics,
    });
  }

  // GET /api/admin/users?q=...
  if (url.pathname === '/api/admin/users' && request.method === 'GET') {
    const q = cleanText(url.searchParams.get('q'), 64);
    const like = `%${q}%`;
    const rows = await db
      .prepare(
        `SELECT u.uid, u.username, u.avatar_id, u.active_course, u.entitlement_tier,
                u.unlimited_hearts, u.ad_free, u.created_at, u.updated_at,
                p.total_xp, p.streak_current, p.hearts_current,
                COALESCE(m.status, 'active') as moderation_status,
                COALESCE(m.reason, '') as moderation_reason
         FROM users u
         LEFT JOIN user_progress p ON p.uid = u.uid
         LEFT JOIN user_moderation m ON m.uid = u.uid
         WHERE (? = '' OR u.username LIKE ? OR u.uid LIKE ?)
         ORDER BY u.updated_at DESC
         LIMIT 50`,
      )
      .bind(q, like, like)
      .all();
    return json({ users: rows.results });
  }

  // POST /api/admin/users/:uid/moderation (suspend / restore; preserves progress)
  const modMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)\/moderation$/);
  if (modMatch && request.method === 'POST') {
    const targetUid = decodeURIComponent(modMatch[1]);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const status = cleanText(body?.status, 20);
    const reason = cleanText(body?.reason, 200);
    if (!['active', 'suspended'].includes(status) || body?.confirm !== true) {
      return json({ error: 'Explicit confirmation and valid status (active/suspended) required.' }, 400);
    }
    if (targetUid === authUser.uid && status === 'suspended') {
      return json({ error: 'You cannot suspend your own owner account.' }, 400);
    }
    await db
      .prepare(
        `INSERT INTO user_moderation (uid, status, reason, updated_by, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(uid) DO UPDATE SET status = excluded.status, reason = excluded.reason,
           updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
      )
      .bind(targetUid, status, reason, authUser.uid, nowMs)
      .run();
    await writeAuditLog(db, authUser.uid, `user_${status}`, targetUid, { reason }, nowMs);
    return json({ ok: true, uid: targetUid, status });
  }

  // POST /api/admin/users/:uid/entitlements (server-verified future premium readiness; zero billing)
  const entMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)\/entitlements$/);
  if (entMatch && request.method === 'POST') {
    const targetUid = decodeURIComponent(entMatch[1]);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const tier = body?.tier === 'premium-preview' ? 'premium-preview' : 'free';
    const unlimitedHearts = body?.unlimitedHearts === true ? 1 : 0;
    const adFree = body?.adFree === true ? 1 : 0;
    await db
      .prepare(
        `UPDATE users SET entitlement_tier = ?, unlimited_hearts = ?, ad_free = ?, updated_at = ?
         WHERE uid = ?`,
      )
      .bind(tier, unlimitedHearts, adFree, nowMs, targetUid)
      .run();
    await writeAuditLog(
      db,
      authUser.uid,
      'update_entitlements',
      targetUid,
      { tier, unlimitedHearts, adFree },
      nowMs,
    );
    return json({ ok: true, uid: targetUid, tier, unlimitedHearts: Boolean(unlimitedHearts), adFree: Boolean(adFree) });
  }

  // DELETE /api/admin/users/:uid (legitimate account deletion support; requires confirmUid === uid)
  const delUserMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (delUserMatch && request.method === 'DELETE') {
    const targetUid = decodeURIComponent(delUserMatch[1]);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (body?.confirmUid !== targetUid) {
      return json({ error: 'Destructive deletion requires confirmUid matching the target UID.' }, 400);
    }
    if (targetUid === authUser.uid) {
      return json({ error: 'Cannot delete the active owner admin account from admin panel.' }, 400);
    }
    await db.batch([
      db.prepare('DELETE FROM weekly_leaderboard WHERE uid = ?').bind(targetUid),
      db.prepare('DELETE FROM heart_transactions WHERE uid = ?').bind(targetUid),
      db.prepare('DELETE FROM learning_events WHERE uid = ?').bind(targetUid),
      db.prepare('DELETE FROM user_progress WHERE uid = ?').bind(targetUid),
      db.prepare('DELETE FROM user_moderation WHERE uid = ?').bind(targetUid),
      db.prepare('DELETE FROM users WHERE uid = ?').bind(targetUid),
    ]);
    await writeAuditLog(db, authUser.uid, 'delete_user_account', targetUid, {}, nowMs);
    return json({ ok: true, deletedUid: targetUid });
  }

  // GET /api/admin/feedback & PATCH /api/admin/feedback/:id
  if (url.pathname === '/api/admin/feedback' && request.method === 'GET') {
    const statusFilter = cleanText(url.searchParams.get('status'), 24);
    const categoryFilter = cleanText(url.searchParams.get('category'), 40);
    const rows = await db
      .prepare(
        `SELECT * FROM feedback_reports
         WHERE (? = '' OR status = ?) AND (? = '' OR category = ?)
         ORDER BY created_at DESC LIMIT 100`,
      )
      .bind(statusFilter, statusFilter, categoryFilter, categoryFilter)
      .all();
    return json({ reports: rows.results });
  }

  const fbMatch = url.pathname.match(/^\/api\/admin\/feedback\/([^/]+)$/);
  if (fbMatch && request.method === 'PATCH') {
    const id = decodeURIComponent(fbMatch[1]);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const status = cleanText(body?.status, 24);
    const priority = cleanText(body?.priority, 24);
    const notes = cleanText(body?.internalNotes, 600);
    if (status && !ALLOWED_FEEDBACK_STATUSES.has(status)) {
      return json({ error: 'Invalid feedback status.' }, 400);
    }
    if (priority && !ALLOWED_FEEDBACK_PRIORITIES.has(priority)) {
      return json({ error: 'Invalid priority.' }, 400);
    }
    await db
      .prepare(
        `UPDATE feedback_reports
         SET status = COALESCE(NULLIF(?, ''), status),
             priority = COALESCE(NULLIF(?, ''), priority),
             internal_notes = ?,
             updated_at = ?
         WHERE id = ?`,
      )
      .bind(status, priority, notes, nowMs, id)
      .run();
    await writeAuditLog(db, authUser.uid, 'update_feedback', id, { status, priority }, nowMs);
    return json({ ok: true });
  }

  // Curriculum Releases: GET /api/admin/curriculum, POST /draft, POST /publish, POST /rollback
  if (url.pathname === '/api/admin/curriculum' && request.method === 'GET') {
    const rows = await db
      .prepare(
        `SELECT version, status, label, payload_json, created_by, created_at, published_at
         FROM custom_curriculum_releases
         ORDER BY version DESC LIMIT 20`,
      )
      .all();
    return json({ releases: rows.results });
  }

  if (url.pathname === '/api/admin/curriculum/draft' && request.method === 'POST') {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const label = cleanText(body?.label, 120) || `Draft ${getDateKey(nowMs)}`;
    const payload = body?.payload;
    if (!payload || typeof payload !== 'object') {
      return json({ error: 'Curriculum payload object is required.' }, 400);
    }
    const serialized = JSON.stringify(payload);
    if (serialized.length > 512_000) {
      return json({ error: 'Curriculum release payload exceeds 512 KB safety limit.' }, 413);
    }
    await db
      .prepare(
        `INSERT INTO custom_curriculum_releases (status, label, payload_json, created_by, created_at)
         VALUES ('draft', ?, ?, ?, ?)`,
      )
      .bind(label, serialized, authUser.uid, nowMs)
      .run();
    await writeAuditLog(db, authUser.uid, 'create_curriculum_draft', label, { bytes: serialized.length }, nowMs);
    return json({ ok: true }, 201);
  }

  if (url.pathname === '/api/admin/curriculum/publish' && request.method === 'POST') {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const version = Number(body?.version);
    if (!Number.isInteger(version) || version <= 0) {
      return json({ error: 'Valid release version required.' }, 400);
    }
    await db.batch([
      db.prepare("UPDATE custom_curriculum_releases SET status = 'archived' WHERE status = 'published'"),
      db
        .prepare("UPDATE custom_curriculum_releases SET status = 'published', published_at = ? WHERE version = ?")
        .bind(nowMs, version),
    ]);
    await writeAuditLog(db, authUser.uid, 'publish_curriculum', String(version), {}, nowMs);
    return json({ ok: true, publishedVersion: version });
  }

  // Audio review status: GET /api/admin/audio & PUT /api/admin/audio/:audioId
  if (url.pathname === '/api/admin/audio' && request.method === 'GET') {
    const rows = await db.prepare('SELECT * FROM audio_review_status ORDER BY updated_at DESC').all();
    return json({ statuses: rows.results });
  }

  const audioOverrideMatch = url.pathname.match(/^\/api\/admin\/audio\/([^/]+)\/override$/);
  if (audioOverrideMatch && request.method === 'PUT') {
    const audioId = decodeURIComponent(audioOverrideMatch[1]).slice(0, 120);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const mimeType = cleanText(body?.mimeType, 40).toLowerCase();
    const dataBase64 = typeof body?.dataBase64 === 'string' ? body.dataBase64.trim() : '';
    const allowedMimes = new Set([
      'audio/mpeg',
      'audio/mp3',
      'audio/mp4',
      'audio/x-m4a',
      'audio/wav',
      'audio/webm',
      'audio/ogg',
    ]);
    if (!allowedMimes.has(mimeType)) {
      return json({ error: 'Unsupported audio format. Use MP3, M4A, WAV, WebM, or OGG.' }, 400);
    }
    if (!dataBase64 || !/^[A-Za-z0-9+/=]+$/.test(dataBase64)) {
      return json({ error: 'Invalid base64 audio payload.' }, 400);
    }
    const approxBytes = Math.floor((dataBase64.length * 3) / 4);
    if (approxBytes < 128 || approxBytes > 131_072) {
      return json({ error: 'Audio file must be between 128 bytes and 128 KB.' }, 413);
    }
    await db
      .prepare(
        `INSERT INTO audio_overrides (audio_id, mime_type, data_base64, size_bytes, updated_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(audio_id) DO UPDATE SET
           mime_type = excluded.mime_type,
           data_base64 = excluded.data_base64,
           size_bytes = excluded.size_bytes,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`,
      )
      .bind(audioId, mimeType === 'audio/mp3' ? 'audio/mpeg' : mimeType, dataBase64, approxBytes, authUser.uid, nowMs)
      .run();
    await writeAuditLog(db, authUser.uid, 'upload_audio_override', audioId, { mimeType, sizeBytes: approxBytes }, nowMs);
    return json({ ok: true, audioId, sizeBytes: approxBytes, updatedAt: nowMs });
  }

  if (audioOverrideMatch && request.method === 'DELETE') {
    const audioId = decodeURIComponent(audioOverrideMatch[1]).slice(0, 120);
    await db.prepare('DELETE FROM audio_overrides WHERE audio_id = ?').bind(audioId).run();
    await writeAuditLog(db, authUser.uid, 'delete_audio_override', audioId, {}, nowMs);
    return json({ ok: true, audioId });
  }

  const audioMatch = url.pathname.match(/^\/api\/admin\/audio\/([^/]+)$/);
  if (audioMatch && request.method === 'PUT') {
    const audioId = decodeURIComponent(audioMatch[1]);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const status = cleanText(body?.status, 24) || 'reviewed';
    const notes = cleanText(body?.notes, 240);
    await db
      .prepare(
        `INSERT INTO audio_review_status (audio_id, status, notes, updated_by, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(audio_id) DO UPDATE SET status = excluded.status, notes = excluded.notes,
           updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
      )
      .bind(audioId, status, notes, authUser.uid, nowMs)
      .run();
    await writeAuditLog(db, authUser.uid, 'update_audio_review', audioId, { status }, nowMs);
    return json({ ok: true, audioId, status });
  }

  // GET /api/admin/audit
  if (url.pathname === '/api/admin/audit' && request.method === 'GET') {
    const rows = await db
      .prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 50')
      .all();
    return json({ logs: rows.results });
  }

  return json({ error: 'Admin route not found.' }, 404);
}
