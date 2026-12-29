import { mergeGuestStates } from '../storage/backup';
import { loadScopedState, savePreMigrationBackup, validateGuestState } from '../storage/db';
import type { AvatarId, GuestAppState } from '../storage/types';
import { getCurrentAuthIdToken, isFirebaseAuthConfigured } from './auth';
import { getMalaysiaWeeklyWindow } from './weeklyWindow';

export interface LeaderboardEntry {
  rank: number;
  uid: string;
  username: string;
  avatarId: AvatarId;
  weeklyXp: number;
  isCurrentUser: boolean;
}

export interface WeeklyLeaderboardResponse {
  weekKey: string;
  previousWeekKey: string;
  endsAtMs: number;
  msRemaining: number;
  entries: LeaderboardEntry[];
  currentUserOptedIn: boolean;
  previousWeekXp: number;
  isLiveBackend: boolean;
}

export interface SyncFlushResult {
  ok: boolean;
  syncedEventIds: string[];
  isOfflineOrLocal: boolean;
  error?: string;
}

function getApiBaseUrl(): string {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  return (env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
}

export function isCloudApiAvailable(): boolean {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  if ((env.VITE_FLAG_CLOUD_SYNC ?? '').trim().toLowerCase() === 'false') {
    return false;
  }
  // Cloud API requires real Firebase Auth configuration + online status
  return isFirebaseAuthConfigured() && (typeof navigator === 'undefined' || navigator.onLine !== false);
}

/**
 * Safely migrates local guest progress into a signed-in account scope and recovers
 * any existing cloud progress from another device:
 * 1. Saves an automatic local pre-migration backup of guest state.
 * 2. Pulls remote cloud progress (`GET /api/profile`) if online.
 * 3. Merges remote + existing local account + guest progress deterministically via
 *    `mergeGuestStates` (never naively summing XP totals or duplicating passport stamps).
 * 4. Persists the merged snapshot back via `POST /api/sync/migrate`.
 */
export async function migrateGuestProgressToAccount(
  uid: string,
  guestState: GuestAppState,
): Promise<{ mergedState: GuestAppState; syncedToCloud: boolean }> {
  savePreMigrationBackup(guestState);

  const existingAccountLocal = await loadScopedState(uid);
  let mergedState = existingAccountLocal
    ? mergeGuestStates(existingAccountLocal, guestState)
    : {
        ...guestState,
        updatedAt: Date.now(),
      };

  if (!isCloudApiAvailable()) {
    return { mergedState, syncedToCloud: false };
  }

  try {
    const token = await getCurrentAuthIdToken();
    if (!token) return { mergedState, syncedToCloud: false };

    // Cross-device recovery: pull remote state from D1 first if available
    const profileRes = await fetch(`${getApiBaseUrl()}/api/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (profileRes.ok) {
      const remoteData = (await profileRes.json()) as {
        profile?: {
          username?: string;
          avatarId?: AvatarId;
          leaderboardOptIn?: boolean;
          ageConfirmed13Plus?: boolean;
        };
        progress?: {
          stateJson?: string;
          weeklyXp?: number;
          weekKey?: string;
        };
      };
      if (remoteData.progress?.stateJson && remoteData.progress.stateJson !== '{}') {
        try {
          const parsedRemote = validateGuestState(JSON.parse(remoteData.progress.stateJson));
          if (parsedRemote) {
            mergedState = mergeGuestStates(parsedRemote, mergedState);
          }
        } catch {
          // ignore malformed remote JSON
        }
      }
      if (remoteData.profile) {
        mergedState = {
          ...mergedState,
          profile: {
            ...mergedState.profile,
            username: remoteData.profile.username || mergedState.profile.username,
            avatarId: remoteData.profile.avatarId || mergedState.profile.avatarId,
            leaderboardOptIn:
              remoteData.profile.leaderboardOptIn ?? mergedState.profile.leaderboardOptIn,
            ageConfirmed13Plus:
              remoteData.profile.ageConfirmed13Plus ?? mergedState.profile.ageConfirmed13Plus,
          },
          progress: {
            ...mergedState.progress,
            weeklyXp: Math.max(
              mergedState.progress.weeklyXp ?? 0,
              remoteData.progress?.weeklyXp ?? 0,
            ),
            weeklyXpWeekKey:
              remoteData.progress?.weekKey ?? mergedState.progress.weeklyXpWeekKey,
          },
        };
      }
    }

    const res = await fetch(`${getApiBaseUrl()}/api/sync/migrate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ state: mergedState }),
    });
    return { mergedState, syncedToCloud: res.ok };
  } catch {
    return { mergedState, syncedToCloud: false };
  }
}

/**
 * Flushes unsynced idempotent learning/heart events from IndexedDB to Cloudflare Worker.
 */
export async function flushPendingSyncEvents(state: GuestAppState): Promise<SyncFlushResult> {
  const pending = state.progress.syncQueue.filter((e) => e.syncedAt === null);
  if (pending.length === 0) {
    return { ok: true, syncedEventIds: [], isOfflineOrLocal: !isCloudApiAvailable() };
  }

  if (!isCloudApiAvailable()) {
    return { ok: true, syncedEventIds: [], isOfflineOrLocal: true };
  }

  try {
    const token = await getCurrentAuthIdToken();
    if (!token) {
      return { ok: false, syncedEventIds: [], isOfflineOrLocal: true, error: 'Missing auth token.' };
    }

    const res = await fetch(`${getApiBaseUrl()}/api/sync/events`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        events: pending.map((e) => ({
          eventId: e.eventId,
          type: e.type,
          createdAt: e.createdAt,
          payload: e.payload,
        })),
        stateSnapshotJson: JSON.stringify(state),
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        syncedEventIds: [],
        isOfflineOrLocal: false,
        error: `Sync failed (${res.status})`,
      };
    }

    const data = (await res.json()) as {
      acceptedIds?: string[];
      duplicateIds?: string[];
    };
    const syncedEventIds = [...(data.acceptedIds ?? []), ...(data.duplicateIds ?? [])];
    return { ok: true, syncedEventIds, isOfflineOrLocal: false };
  } catch (err) {
    return {
      ok: false,
      syncedEventIds: [],
      isOfflineOrLocal: true,
      error: err instanceof Error ? err.message : 'Network error during sync',
    };
  }
}

export async function updateCloudProfile(patch: {
  username?: string;
  avatarId?: AvatarId;
  activeCourse?: string;
  leaderboardOptIn?: boolean;
  ageConfirmed13Plus?: boolean;
}): Promise<boolean> {
  if (!isCloudApiAvailable()) return false;
  try {
    const token = await getCurrentAuthIdToken();
    if (!token) return false;
    const res = await fetch(`${getApiBaseUrl()}/api/profile`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patch),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteCloudAccount(): Promise<boolean> {
  if (!isCloudApiAvailable()) return true;
  try {
    const token = await getCurrentAuthIdToken();
    if (!token) return false;
    const res = await fetch(`${getApiBaseUrl()}/api/account`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Fetches weekly leaderboard rankings.
 * - Live backend: queries `/api/leaderboard/weekly` (consenting registered accounts only).
 * - Local / unconfigured backend: returns an honest empty or current-user-only board
 *   with ZERO fabricated production users.
 */
export async function fetchWeeklyLeaderboard(
  currentState: GuestAppState,
  currentUid: string | null,
  scope: 'global' | 'friends' = 'global',
): Promise<WeeklyLeaderboardResponse> {
  const weekly = getMalaysiaWeeklyWindow();
  const optedIn = Boolean(
    currentUid &&
      currentState.profile.leaderboardOptIn &&
      currentState.profile.ageConfirmed13Plus &&
      (currentState.profile.username ?? '').trim().length >= 2,
  );

  if (isCloudApiAvailable() && currentUid) {
    try {
      const token = await getCurrentAuthIdToken();
      if (token) {
        const res = await fetch(
          `${getApiBaseUrl()}/api/leaderboard/weekly?limit=25&scope=${scope}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (res.ok) {
          const data = (await res.json()) as Omit<WeeklyLeaderboardResponse, 'isLiveBackend'>;
          return { ...data, isLiveBackend: true };
        }
      }
    } catch {
      // Fall through to honest local view
    }
  }

  const localWeeklyXp =
    currentState.progress.weeklyXpWeekKey === weekly.weekKey
      ? (currentState.progress.weeklyXp ?? 0)
      : 0;

  const entries: LeaderboardEntry[] = optedIn && currentUid
    ? [
        {
          rank: 1,
          uid: currentUid,
          username: (currentState.profile.username ?? '').trim(),
          avatarId: currentState.profile.avatarId ?? 'rimau-classic',
          weeklyXp: localWeeklyXp,
          isCurrentUser: true,
        },
      ]
    : [];

  return {
    weekKey: weekly.weekKey,
    previousWeekKey: weekly.previousWeekKey,
    endsAtMs: weekly.endsAtMs,
    msRemaining: weekly.msRemaining,
    entries,
    currentUserOptedIn: optedIn,
    previousWeekXp: 0,
    isLiveBackend: false,
  };
}
