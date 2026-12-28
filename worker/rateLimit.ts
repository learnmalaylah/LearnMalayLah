import type { D1Database } from './types';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

/**
 * Lightweight fixed-window per-key rate limiter backed by D1.
 */
export async function checkRateLimit(
  db: D1Database,
  rateKey: string,
  maxPerMinute: number,
  nowMs: number = Date.now(),
): Promise<RateLimitResult> {
  const windowMs = 60_000;
  const currentWindow = Math.floor(nowMs / windowMs) * windowMs;
  const resetAtMs = currentWindow + windowMs;

  const existing = await db
    .prepare('SELECT window_start, request_count FROM rate_limits WHERE rate_key = ?')
    .bind(rateKey)
    .first<{ window_start: number; request_count: number }>();

  if (!existing || existing.window_start !== currentWindow) {
    await db
      .prepare(
        'INSERT INTO rate_limits (rate_key, window_start, request_count) VALUES (?, ?, 1) ON CONFLICT(rate_key) DO UPDATE SET window_start = excluded.window_start, request_count = 1',
      )
      .bind(rateKey, currentWindow)
      .run();
    return {
      allowed: true,
      remaining: Math.max(0, maxPerMinute - 1),
      resetAtMs,
    };
  }

  if (existing.request_count >= maxPerMinute) {
    return {
      allowed: false,
      remaining: 0,
      resetAtMs,
    };
  }

  const nextCount = existing.request_count + 1;
  await db
    .prepare('UPDATE rate_limits SET request_count = ? WHERE rate_key = ?')
    .bind(nextCount, rateKey)
    .run();

  return {
    allowed: true,
    remaining: Math.max(0, maxPerMinute - nextCount),
    resetAtMs,
  };
}
