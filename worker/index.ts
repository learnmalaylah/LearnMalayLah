import { handlePlatformAndAdminRoutes, isUserSuspended } from './admin';
import { extractBearerToken, verifyFirebaseIdToken } from './auth';
import { checkRateLimit } from './rateLimit';
import type { D1Database, TokenVerifier, VerifiedAuthUser, WorkerEnv } from './types';
import {
  computeAuthoritativeEventXp,
  getServerWeeklyWindow,
  SERVER_HEARTS_RULES,
  SERVER_XP_RULES,
  VALID_AVATARS,
  VALID_COURSES,
  validatePublicUsername,
} from './validation';

interface UserRow {
  uid: string;
  provider: string;
  username: string;
  avatar_id: string;
  active_course: string;
  email_verified: number;
  leaderboard_opt_in: number;
  age_confirmed_13_plus: number;
  entitlement_tier: string;
  unlimited_hearts: number;
  ad_free: number;
  extra_features_json: string;
  created_at: number;
  updated_at: number;
}

interface ProgressRow {
  uid: string;
  schema_version: number;
  total_xp: number;
  streak_current: number;
  streak_longest: number;
  streak_last_active: string | null;
  best_answer_combo: number;
  total_reviews_completed: number;
  hearts_current: number;
  hearts_max: number;
  hearts_last_refill_at: number;
  ad_claims_today: number;
  ad_claims_date_key: string | null;
  last_ad_claim_at: number | null;
  state_json: string;
  updated_at: number;
}

function jsonResponse(
  body: unknown,
  status: number = 200,
  origin: string = '*',
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function computeServerHeartsRefill(row: ProgressRow, nowMs: number) {
  const max = Math.max(1, row.hearts_max || SERVER_HEARTS_RULES.maxHearts);
  const current = Math.min(max, Math.max(0, row.hearts_current));
  if (current >= max) {
    return { current: max, max, lastRefillAt: nowMs };
  }
  const elapsed = Math.max(0, nowMs - row.hearts_last_refill_at);
  const gained = Math.floor(elapsed / SERVER_HEARTS_RULES.autoRefillMs);
  if (gained <= 0) {
    return { current, max, lastRefillAt: row.hearts_last_refill_at };
  }
  const nextCurrent = Math.min(max, current + gained);
  const nextAnchor =
    nextCurrent >= max
      ? nowMs
      : row.hearts_last_refill_at + gained * SERVER_HEARTS_RULES.autoRefillMs;
  return { current: nextCurrent, max, lastRefillAt: nextAnchor };
}

async function ensureUserRow(
  db: D1Database,
  authUser: VerifiedAuthUser,
  nowMs: number,
): Promise<UserRow> {
  const existing = await db
    .prepare('SELECT * FROM users WHERE uid = ?')
    .bind(authUser.uid)
    .first<UserRow>();
  if (existing) return existing;

  await db
    .prepare(
      `INSERT INTO users (
        uid, provider, username, avatar_id, active_course, email_verified,
        leaderboard_opt_in, age_confirmed_13_plus, entitlement_tier, unlimited_hearts,
        ad_free, extra_features_json, created_at, updated_at
      ) VALUES (?, ?, '', 'rimau-classic', 'en-to-ms', ?, 0, 0, 'free', 0, 0, '[]', ?, ?)`,
    )
    .bind(authUser.uid, authUser.provider, authUser.emailVerified ? 1 : 0, nowMs, nowMs)
    .run();

  const created = await db
    .prepare('SELECT * FROM users WHERE uid = ?')
    .bind(authUser.uid)
    .first<UserRow>();
  return created!;
}

async function ensureProgressRow(
  db: D1Database,
  uid: string,
  nowMs: number,
): Promise<ProgressRow> {
  const existing = await db
    .prepare('SELECT * FROM user_progress WHERE uid = ?')
    .bind(uid)
    .first<ProgressRow>();
  if (existing) return existing;

  await db
    .prepare(
      `INSERT INTO user_progress (
        uid, schema_version, total_xp, streak_current, streak_longest, streak_last_active,
        best_answer_combo, total_reviews_completed, hearts_current, hearts_max,
        hearts_last_refill_at, ad_claims_today, ad_claims_date_key, last_ad_claim_at,
        state_json, updated_at
      ) VALUES (?, 3, 0, 0, 0, NULL, 0, 0, ?, ?, ?, 0, NULL, NULL, '{}', ?)`,
    )
    .bind(uid, SERVER_HEARTS_RULES.maxHearts, SERVER_HEARTS_RULES.maxHearts, nowMs, nowMs)
    .run();

  const created = await db
    .prepare('SELECT * FROM user_progress WHERE uid = ?')
    .bind(uid)
    .first<ProgressRow>();
  return created!;
}

export function createWorkerHandler(options?: {
  verifyToken?: TokenVerifier;
  now?: () => number;
}) {
  const verifyToken: TokenVerifier = options?.verifyToken ?? verifyFirebaseIdToken;
  const getNow = options?.now ?? (() => Date.now());

  return {
    async fetch(request: Request, env: WorkerEnv): Promise<Response> {
      const url = new URL(request.url);
      const origin = env.ALLOWED_ORIGIN ?? '*';

      // Same-origin reverse proxy for Firebase Auth handler (/__/auth/*)
      // Solves Safari ITP third-party storage partitioning for installed iOS PWAs.
      if (url.pathname.startsWith('/__/auth/') && env.FIREBASE_PROJECT_ID) {
        const targetUrl = `https://${env.FIREBASE_PROJECT_ID.trim()}.firebaseapp.com${url.pathname}${url.search}`;
        const proxyHeaders = new Headers(request.headers);
        proxyHeaders.set('Host', `${env.FIREBASE_PROJECT_ID.trim()}.firebaseapp.com`);
        return fetch(targetUrl, {
          method: request.method,
          headers: proxyHeaders,
          body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
          redirect: 'manual',
        });
      }

      if (!url.pathname.startsWith('/api/')) {
        if (env.ASSETS) {
          return env.ASSETS.fetch(request);
        }
        return jsonResponse({ error: 'Not found' }, 404, origin);
      }

      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Headers': 'Authorization, Content-Type',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          },
        });
      }

      const nowMs = getNow();

      // Public health endpoint (no PII, no secrets)
      if (url.pathname === '/api/health' && request.method === 'GET') {
        const weekly = getServerWeeklyWindow(nowMs);
        return jsonResponse(
          {
            ok: true,
            environment: env.ENVIRONMENT ?? 'development',
            d1Bound: Boolean(env.DB),
            firebaseConfigured: Boolean((env.FIREBASE_PROJECT_ID ?? '').trim()),
            weeklyWindow: weekly,
          },
          200,
          origin,
        );
      }

      if (!env.DB) {
        return jsonResponse(
          { error: 'Cloudflare D1 database binding (DB) is not configured.' },
          503,
          origin,
        );
      }

      // Extract optional Bearer token for platform/admin endpoints (some are public like /api/config/public)
      const token = extractBearerToken(request);
      const authUser = token ? await verifyToken(token, env) : null;

      // Rate-limit authenticated platform/admin calls too
      const maxPerMin = Number(env.MAX_REQUESTS_PER_MINUTE ?? '60') || 60;
      if (authUser) {
        const rate = await checkRateLimit(env.DB, `uid:${authUser.uid}`, maxPerMin, nowMs);
        if (!rate.allowed) {
          return jsonResponse(
            { error: 'Too many requests. Please slow down and try again.' },
            429,
            origin,
          );
        }
      }

      // Platform & strictly owner-gated /api/admin/* routes
      const platformResp = await handlePlatformAndAdminRoutes({
        request,
        url,
        env,
        origin,
        nowMs,
        authUser,
        json: (body, status = 200) => jsonResponse(body, status, origin),
      });
      if (platformResp) {
        return platformResp;
      }

      // All remaining /api/* endpoints require a verified Firebase ID token
      if (!token) {
        return jsonResponse({ error: 'Authentication required.' }, 401, origin);
      }
      if (!authUser) {
        return jsonResponse({ error: 'Invalid or expired authentication token.' }, 401, origin);
      }

      // Enforce server-side account suspension on learner mutations & social endpoints
      // (Read-only GET /api/profile and self-service DELETE /api/account remain permitted)
      const allowWhileSuspended =
        (url.pathname === '/api/profile' && request.method === 'GET') ||
        (url.pathname === '/api/account' && request.method === 'DELETE');
      if (!allowWhileSuspended && (await isUserSuspended(env.DB, authUser.uid))) {
        return jsonResponse(
          {
            error:
              'This account is currently suspended. Your progress is preserved; you may view your profile or delete your account.',
          },
          403,
          origin,
        );
      }

      const userRow = await ensureUserRow(env.DB, authUser, nowMs);
      const progressRow = await ensureProgressRow(env.DB, authUser.uid, nowMs);

      try {
        // GET /api/profile
        if (url.pathname === '/api/profile' && request.method === 'GET') {
          const hearts = computeServerHeartsRefill(progressRow, nowMs);
          const weekly = getServerWeeklyWindow(nowMs);
          const myWeekly = await env.DB.prepare(
            'SELECT weekly_xp FROM weekly_leaderboard WHERE week_key = ? AND uid = ?',
          )
            .bind(weekly.weekKey, authUser.uid)
            .first<{ weekly_xp: number }>();

          return jsonResponse(
            {
              profile: {
                uid: userRow.uid,
                provider: userRow.provider,
                username: userRow.username,
                avatarId: userRow.avatar_id,
                activeCourse: userRow.active_course,
                emailVerified: Boolean(userRow.email_verified),
                leaderboardOptIn: Boolean(userRow.leaderboard_opt_in),
                ageConfirmed13Plus: Boolean(userRow.age_confirmed_13_plus),
                entitlements: {
                  tier: userRow.entitlement_tier === 'premium' ? 'premium' : 'free',
                  unlimitedHearts: Boolean(userRow.unlimited_hearts),
                  adFree: Boolean(userRow.ad_free),
                  extraFeatures: JSON.parse(userRow.extra_features_json || '[]'),
                },
              },
              progress: {
                totalXp: progressRow.total_xp,
                weeklyXp: myWeekly?.weekly_xp ?? 0,
                weekKey: weekly.weekKey,
                streakCurrent: progressRow.streak_current,
                streakLongest: progressRow.streak_longest,
                hearts,
                stateJson: progressRow.state_json,
                updatedAt: progressRow.updated_at,
              },
            },
            200,
            origin,
          );
        }

        // PUT /api/profile
        if (url.pathname === '/api/profile' && request.method === 'PUT') {
          const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
          if (!body || typeof body !== 'object') {
            return jsonResponse({ error: 'Invalid JSON body.' }, 400, origin);
          }

          let nextUsername = userRow.username;
          if (body.username !== undefined) {
            const checked = validatePublicUsername(body.username);
            if (!checked.ok) {
              return jsonResponse({ error: checked.error }, 400, origin);
            }
            nextUsername = checked.value;
          }

          const nextAvatar =
            typeof body.avatarId === 'string' && VALID_AVATARS.has(body.avatarId)
              ? body.avatarId
              : userRow.avatar_id;
          const nextCourse =
            typeof body.activeCourse === 'string' && VALID_COURSES.has(body.activeCourse)
              ? body.activeCourse
              : userRow.active_course;
          const nextAge =
            typeof body.ageConfirmed13Plus === 'boolean'
              ? body.ageConfirmed13Plus
              : Boolean(userRow.age_confirmed_13_plus);
          let nextOptIn =
            typeof body.leaderboardOptIn === 'boolean'
              ? body.leaderboardOptIn
              : Boolean(userRow.leaderboard_opt_in);

          // Privacy safeguard: public leaderboard requires 13+ confirmation and a non-empty public username
          if (nextOptIn && (!nextAge || !nextUsername)) {
            nextOptIn = false;
          }

          await env.DB.prepare(
            `UPDATE users
             SET username = ?, avatar_id = ?, active_course = ?,
                 leaderboard_opt_in = ?, age_confirmed_13_plus = ?, updated_at = ?
             WHERE uid = ?`,
          )
            .bind(
              nextUsername,
              nextAvatar,
              nextCourse,
              nextOptIn ? 1 : 0,
              nextAge ? 1 : 0,
              nowMs,
              authUser.uid,
            )
            .run();

          return jsonResponse(
            {
              ok: true,
              profile: {
                uid: authUser.uid,
                username: nextUsername,
                avatarId: nextAvatar,
                activeCourse: nextCourse,
                leaderboardOptIn: nextOptIn,
                ageConfirmed13Plus: nextAge,
              },
            },
            200,
            origin,
          );
        }

        // POST /api/sync/migrate (safe idempotent guest-to-account migration; never naively sums XP)
        if (url.pathname === '/api/sync/migrate' && request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as {
            state?: {
              progress?: {
                xp?: number;
                streak?: { current?: number; longest?: number; lastActiveDate?: string | null };
                bestAnswerCombo?: number;
                totalReviewsCompleted?: number;
              };
            };
          } | null;

          if (!body?.state || typeof body.state !== 'object') {
            return jsonResponse({ error: 'Missing state payload.' }, 400, origin);
          }
          const rawJson = JSON.stringify(body.state);
          if (rawJson.length > 512_000) {
            return jsonResponse({ error: 'State payload exceeds 512 KB limit.' }, 413, origin);
          }

          const incomingXp = Math.max(0, Math.round(body.state.progress?.xp ?? 0));
          // Deterministic non-additive merge: retain the higher authoritative total XP
          const mergedTotalXp = Math.max(progressRow.total_xp, incomingXp);
          const mergedStreakCurrent = Math.max(
            progressRow.streak_current,
            Math.max(0, Math.round(body.state.progress?.streak?.current ?? 0)),
          );
          const mergedStreakLongest = Math.max(
            progressRow.streak_longest,
            Math.max(0, Math.round(body.state.progress?.streak?.longest ?? 0)),
          );
          const mergedBestCombo = Math.max(
            progressRow.best_answer_combo,
            Math.max(0, Math.round(body.state.progress?.bestAnswerCombo ?? 0)),
          );
          const mergedReviews = Math.max(
            progressRow.total_reviews_completed,
            Math.max(0, Math.round(body.state.progress?.totalReviewsCompleted ?? 0)),
          );

          await env.DB.prepare(
            `UPDATE user_progress
             SET total_xp = ?, streak_current = ?, streak_longest = ?,
                 best_answer_combo = ?, total_reviews_completed = ?,
                 state_json = ?, updated_at = ?
             WHERE uid = ?`,
          )
            .bind(
              mergedTotalXp,
              mergedStreakCurrent,
              mergedStreakLongest,
              mergedBestCombo,
              mergedReviews,
              rawJson,
              nowMs,
              authUser.uid,
            )
            .run();

          return jsonResponse(
            {
              ok: true,
              migratedAt: nowMs,
              authoritativeTotalXp: mergedTotalXp,
              note: 'Imported guest XP is preserved in personal total XP and never inflates competitive weekly leaderboard rankings.',
            },
            200,
            origin,
          );
        }

        // POST /api/sync/events (idempotent event ingestion + server-authoritative XP & weekly leaderboard)
        if (url.pathname === '/api/sync/events' && request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as {
            events?: Array<{
              eventId?: string;
              type?: string;
              createdAt?: number;
              payload?: Record<string, unknown>;
            }>;
            stateSnapshotJson?: string;
          } | null;

          if (!body || !Array.isArray(body.events)) {
            return jsonResponse({ error: 'Missing events array.' }, 400, origin);
          }

          const acceptedIds: string[] = [];
          const duplicateIds: string[] = [];
          const rejected: Array<{ eventId: string; error: string }> = [];
          const weekly = getServerWeeklyWindow(nowMs);
          let addedTotalXp = 0;
          let addedWeeklyXp = 0;

          for (const ev of body.events.slice(0, 50)) {
            const eventId = typeof ev.eventId === 'string' ? ev.eventId.trim() : '';
            const evType = typeof ev.type === 'string' ? ev.type : '';
            const createdAt = typeof ev.createdAt === 'number' ? ev.createdAt : nowMs;
            const payload = ev.payload && typeof ev.payload === 'object' ? ev.payload : {};

            if (!eventId || eventId.length > 128) {
              rejected.push({ eventId: eventId || 'missing', error: 'Invalid eventId.' });
              continue;
            }
            if (
              createdAt > nowMs + SERVER_XP_RULES.maxFutureSkewMs ||
              nowMs - createdAt > SERVER_XP_RULES.maxEventAgeMs
            ) {
              rejected.push({ eventId, error: 'Event timestamp outside valid window.' });
              continue;
            }

            // Idempotency check
            const existing = await env.DB.prepare(
              'SELECT event_id FROM learning_events WHERE event_id = ?',
            )
              .bind(eventId)
              .first<{ event_id: string }>();
            if (existing) {
              duplicateIds.push(eventId);
              continue;
            }

            const xpCheck = computeAuthoritativeEventXp(evType, payload);
            if (!xpCheck.ok) {
              rejected.push({ eventId, error: xpCheck.error });
              continue;
            }

            const eventWeekKey = getServerWeeklyWindow(createdAt).weekKey;
            const isCurrentWeek = eventWeekKey === weekly.weekKey;
            const competitiveEligible = xpCheck.competitiveEligible && isCurrentWeek;

            await env.DB.prepare(
              `INSERT INTO learning_events (
                event_id, uid, event_type, course_id, lesson_id, week_key,
                awarded_xp, is_competitive_eligible, payload_json, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
              .bind(
                eventId,
                authUser.uid,
                evType,
                typeof payload.courseId === 'string' ? payload.courseId : null,
                typeof payload.lessonId === 'string' ? payload.lessonId : null,
                eventWeekKey,
                xpCheck.awardedXp,
                competitiveEligible ? 1 : 0,
                JSON.stringify(payload),
                createdAt,
              )
              .run();

            addedTotalXp += xpCheck.awardedXp;
            if (competitiveEligible && xpCheck.awardedXp > 0) {
              addedWeeklyXp += xpCheck.awardedXp;
            }
            acceptedIds.push(eventId);
          }

          if (addedTotalXp > 0 || typeof body.stateSnapshotJson === 'string') {
            const nextStateJson =
              typeof body.stateSnapshotJson === 'string' &&
              body.stateSnapshotJson.length <= 512_000
                ? body.stateSnapshotJson
                : progressRow.state_json;
            await env.DB.prepare(
              `UPDATE user_progress
               SET total_xp = total_xp + ?, state_json = ?, updated_at = ?
               WHERE uid = ?`,
            )
              .bind(addedTotalXp, nextStateJson, nowMs, authUser.uid)
              .run();
          }

          if (addedWeeklyXp > 0) {
            await env.DB.prepare(
              `INSERT INTO weekly_leaderboard (week_key, uid, weekly_xp, updated_at)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(week_key, uid)
               DO UPDATE SET weekly_xp = weekly_xp + excluded.weekly_xp, updated_at = excluded.updated_at`,
            )
              .bind(weekly.weekKey, authUser.uid, addedWeeklyXp, nowMs)
              .run();
          }

          return jsonResponse(
            {
              ok: true,
              acceptedIds,
              duplicateIds,
              rejected,
              addedTotalXp,
              addedWeeklyXp,
              weekKey: weekly.weekKey,
            },
            200,
            origin,
          );
        }

        // POST /api/hearts/reward (idempotent server-verified practice +2 or rewarded-ad +3)
        if (url.pathname === '/api/hearts/reward' && request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as {
            transactionId?: string;
            source?: string;
          } | null;

          const txId = typeof body?.transactionId === 'string' ? body.transactionId.trim() : '';
          const source = body?.source;
          if (!txId || (source !== 'practice' && source !== 'rewarded-ad')) {
            return jsonResponse({ error: 'Invalid heart reward request.' }, 400, origin);
          }

          const dup = await env.DB.prepare('SELECT tx_id FROM heart_transactions WHERE tx_id = ?')
            .bind(txId)
            .first<{ tx_id: string }>();
          if (dup) {
            return jsonResponse({ ok: true, duplicate: true, delta: 0 }, 200, origin);
          }

          const refreshed = computeServerHeartsRefill(progressRow, nowMs);
          const todayKey = new Date(nowMs).toISOString().slice(0, 10);
          const adClaimsToday =
            progressRow.ad_claims_date_key === todayKey ? progressRow.ad_claims_today : 0;

          if (source === 'rewarded-ad') {
            if (env.REWARDED_AD_SSV_ENABLED !== 'true') {
              return jsonResponse(
                {
                  error:
                    'Rewarded ad heart claims are disabled until cryptographic provider verification (SSV) is configured. Use free Heart Recovery Practice (+2 hearts) instead.',
                },
                403,
                origin,
              );
            }
            if (adClaimsToday >= SERVER_HEARTS_RULES.maxRewardedAdsPerDay) {
              return jsonResponse({ error: 'Daily rewarded ad limit reached.' }, 429, origin);
            }
            if (
              progressRow.last_ad_claim_at &&
              nowMs - progressRow.last_ad_claim_at < SERVER_HEARTS_RULES.rewardedAdCooldownMs
            ) {
              return jsonResponse({ error: 'Please wait before claiming another rewarded ad.' }, 429, origin);
            }
          }

          const grant =
            source === 'rewarded-ad'
              ? SERVER_HEARTS_RULES.rewardedAdRecovery
              : SERVER_HEARTS_RULES.practiceRecovery;
          const nextHearts = Math.min(refreshed.max, refreshed.current + grant);
          const delta = nextHearts - refreshed.current;

          await env.DB.prepare(
            `INSERT INTO heart_transactions (tx_id, uid, source, delta, balance_after, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
          )
            .bind(txId, authUser.uid, source, delta, nextHearts, nowMs)
            .run();

          await env.DB.prepare(
            `UPDATE user_progress
             SET hearts_current = ?, hearts_last_refill_at = ?,
                 ad_claims_today = ?, ad_claims_date_key = ?, last_ad_claim_at = ?, updated_at = ?
             WHERE uid = ?`,
          )
            .bind(
              nextHearts,
              nextHearts >= refreshed.max ? nowMs : refreshed.lastRefillAt,
              source === 'rewarded-ad' ? adClaimsToday + 1 : adClaimsToday,
              source === 'rewarded-ad' ? todayKey : progressRow.ad_claims_date_key,
              source === 'rewarded-ad' ? nowMs : progressRow.last_ad_claim_at,
              nowMs,
              authUser.uid,
            )
            .run();

          return jsonResponse(
            {
              ok: true,
              duplicate: false,
              delta,
              heartsCurrent: nextHearts,
              heartsMax: refreshed.max,
            },
            200,
            origin,
          );
        }

        // GET /api/leaderboard/weekly (consenting registered users only; supports ?scope=friends)
        if (url.pathname === '/api/leaderboard/weekly' && request.method === 'GET') {
          const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') ?? '25') || 25));
          const offset = Math.max(0, Number(url.searchParams.get('offset') ?? '0') || 0);
          const scope = url.searchParams.get('scope') === 'friends' ? 'friends' : 'global';
          const weekly = getServerWeeklyWindow(nowMs);

          const rows =
            scope === 'friends'
              ? await env.DB.prepare(
                  `SELECT u.uid, u.username, u.avatar_id, w.weekly_xp
                   FROM weekly_leaderboard w
                   INNER JOIN users u ON u.uid = w.uid
                   WHERE w.week_key = ? AND u.username != ''
                     AND (
                       u.uid = ?
                       OR u.uid IN (
                         SELECT CASE WHEN requester_uid = ? THEN addressee_uid ELSE requester_uid END
                         FROM friend_relationships
                         WHERE status = 'accepted' AND (requester_uid = ? OR addressee_uid = ?)
                       )
                     )
                   ORDER BY w.weekly_xp DESC, w.updated_at ASC
                   LIMIT ? OFFSET ?`,
                )
                  .bind(weekly.weekKey, authUser.uid, authUser.uid, authUser.uid, authUser.uid, limit, offset)
                  .all<{ uid: string; username: string; avatar_id: string; weekly_xp: number }>()
              : await env.DB.prepare(
                  `SELECT u.uid, u.username, u.avatar_id, w.weekly_xp
                   FROM weekly_leaderboard w
                   INNER JOIN users u ON u.uid = w.uid
                   WHERE w.week_key = ? AND u.leaderboard_opt_in = 1 AND u.username != ''
                   ORDER BY w.weekly_xp DESC, w.updated_at ASC
                   LIMIT ? OFFSET ?`,
                )
                  .bind(weekly.weekKey, limit, offset)
                  .all<{ uid: string; username: string; avatar_id: string; weekly_xp: number }>();

          const entries = rows.results.map((r, idx) => ({
            rank: offset + idx + 1,
            uid: r.uid,
            username: r.username,
            avatarId: r.avatar_id,
            weeklyXp: r.weekly_xp,
            isCurrentUser: r.uid === authUser.uid,
          }));

          const prevWeekRow = await env.DB.prepare(
            `SELECT weekly_xp FROM weekly_leaderboard WHERE week_key = ? AND uid = ?`,
          )
            .bind(weekly.previousWeekKey, authUser.uid)
            .first<{ weekly_xp: number }>();

          return jsonResponse(
            {
              weekKey: weekly.weekKey,
              previousWeekKey: weekly.previousWeekKey,
              endsAtMs: weekly.endsAtMs,
              msRemaining: weekly.msRemaining,
              entries,
              currentUserOptedIn: Boolean(userRow.leaderboard_opt_in),
              previousWeekXp: prevWeekRow?.weekly_xp ?? 0,
            },
            200,
            origin,
          );
        }

        // DELETE /api/account (full user data erasure)
        if (url.pathname === '/api/account' && request.method === 'DELETE') {
          await env.DB.batch([
            env.DB.prepare('DELETE FROM weekly_leaderboard WHERE uid = ?').bind(authUser.uid),
            env.DB.prepare('DELETE FROM heart_transactions WHERE uid = ?').bind(authUser.uid),
            env.DB.prepare('DELETE FROM learning_events WHERE uid = ?').bind(authUser.uid),
            env.DB.prepare('DELETE FROM user_progress WHERE uid = ?').bind(authUser.uid),
            env.DB.prepare('DELETE FROM users WHERE uid = ?').bind(authUser.uid),
          ]);
          return jsonResponse({ ok: true, deletedUid: authUser.uid }, 200, origin);
        }

        return jsonResponse({ error: 'API route not found.' }, 404, origin);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Internal server error';
        return jsonResponse({ error: message }, 500, origin);
      }
    },
  };
}

export default createWorkerHandler();
