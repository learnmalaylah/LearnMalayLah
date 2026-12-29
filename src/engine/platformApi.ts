import type { RuntimeConfig } from '../../worker/admin';
import { APP_VERSION_DISPLAY } from '../config/appMeta';
import { getCurrentAuthIdToken } from './auth';

export type { RuntimeConfig };

function getApiBase(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return '';
}

export async function apiFetchJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    requireAuth?: boolean;
  } = {},
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const { method = 'GET', body, requireAuth = false } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = await getCurrentAuthIdToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (requireAuth) {
    return { ok: false, status: 401, error: 'Please sign in to continue.' };
  }

  try {
    const res = await fetch(`${getApiBase()}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof json.error === 'string' ? json.error : `Request failed (${res.status})`,
      };
    }
    return { ok: true, status: res.status, data: json as T };
  } catch {
    return { ok: false, status: 0, error: 'Network unavailable — offline mode active.' };
  }
}

const CONFIG_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedRuntimeConfig: { value: RuntimeConfig | null; fetchedAt: number } | null = null;
let inflightConfigPromise: Promise<RuntimeConfig | null> | null = null;

export async function fetchPublicRuntimeConfig(forceRefresh = false): Promise<RuntimeConfig | null> {
  const now = Date.now();
  if (!forceRefresh && cachedRuntimeConfig && now - cachedRuntimeConfig.fetchedAt < CONFIG_CACHE_TTL_MS) {
    return cachedRuntimeConfig.value;
  }
  if (!forceRefresh && inflightConfigPromise) {
    return inflightConfigPromise;
  }
  inflightConfigPromise = apiFetchJson<{ config: RuntimeConfig }>('/api/config/public')
    .then((res) => {
      const value = res.ok && res.data ? res.data.config : null;
      cachedRuntimeConfig = { value, fetchedAt: Date.now() };
      return value;
    })
    .finally(() => {
      inflightConfigPromise = null;
    });
  return inflightConfigPromise;
}

export interface PublishedCurriculumRelease {
  version: number;
  label: string;
  publishedAt: number | null;
  payload: { rows?: unknown[] };
}

export async function fetchPublishedCurriculumRelease(): Promise<PublishedCurriculumRelease | null> {
  const res = await apiFetchJson<{ release: PublishedCurriculumRelease | null }>(
    '/api/curriculum/published',
  );
  return res.ok && res.data ? res.data.release : null;
}

export async function fetchAudioOverridesMap(): Promise<Record<string, number>> {
  const res = await apiFetchJson<{ overrides: Record<string, number> }>('/api/audio/overrides');
  return res.ok && res.data && res.data.overrides ? res.data.overrides : {};
}

const ANALYTICS_DEDUP_MS = 60_000;
const recentAnalyticsMap = new Map<string, number>();

/**
 * Privacy-conscious, fire-and-forget aggregated analytics counter.
 * Deduplicates identical (event, dimension) pings within 60s to preserve D1 free-tier writes.
 * Never collects PII, raw audio, or transcripts, and NEVER blocks or disrupts learning.
 */
export function trackAnalyticsEvent(event: string, dimension: string = 'all'): void {
  if (typeof window === 'undefined' || !navigator.onLine) return;
  const key = `${event}::${dimension}`;
  const now = Date.now();
  const prev = recentAnalyticsMap.get(key) ?? 0;
  if (now - prev < ANALYTICS_DEDUP_MS) return;
  recentAnalyticsMap.set(key, now);
  void apiFetchJson('/api/analytics/event', {
    method: 'POST',
    body: { event, dimension },
  }).catch(() => {
    // Analytics failures must never impact learning
  });
}

export interface FeedbackSubmission {
  category:
    | 'incorrect-translation'
    | 'confusing-grammar'
    | 'audio-issue'
    | 'visual-layout'
    | 'technical-issue'
    | 'general-suggestion';
  description: string;
  courseId?: string;
  unitId?: string;
  lessonId?: string;
  exerciseId?: string;
  contactOptIn?: string;
}

export async function submitFeedbackReport(
  payload: FeedbackSubmission,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const deviceCategory =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)
      ? 'ios'
      : typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
        ? 'android'
        : 'desktop';

  const res = await apiFetchJson<{ ok: boolean; id: string }>('/api/feedback', {
    method: 'POST',
    body: {
      ...payload,
      appVersion: APP_VERSION_DISPLAY,
      deviceCategory,
    },
  });
  return { ok: res.ok, id: res.data?.id, error: res.error };
}

export async function claimServerRewardedAd(
  claimId: string,
  mode: 'live' | 'demo' = 'demo',
): Promise<{
  ok: boolean;
  heartsGranted?: number;
  claimsToday?: number;
  dailyLimit?: number;
  error?: string;
}> {
  const res = await apiFetchJson<{
    ok: boolean;
    heartsGranted: number;
    claimsToday: number;
    dailyLimit: number;
  }>('/api/ads/reward-claim', {
    method: 'POST',
    requireAuth: true,
    body: { claimId, mode },
  });
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error };
  }
  return {
    ok: true,
    heartsGranted: res.data.heartsGranted,
    claimsToday: res.data.claimsToday,
    dailyLimit: res.data.dailyLimit,
  };
}
