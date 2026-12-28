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

export async function fetchPublicRuntimeConfig(): Promise<RuntimeConfig | null> {
  const res = await apiFetchJson<{ config: RuntimeConfig }>('/api/config/public');
  return res.ok && res.data ? res.data.config : null;
}

/**
 * Privacy-conscious, fire-and-forget aggregated analytics counter.
 * Never collects PII, raw audio, or transcripts, and NEVER blocks or disrupts learning.
 */
export function trackAnalyticsEvent(event: string, dimension: string = 'all'): void {
  if (typeof window === 'undefined' || !navigator.onLine) return;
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
