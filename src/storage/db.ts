import { HEARTS_CONFIG } from '../config/heartsConfig';
import { COURSE_LIST } from '../curriculum';
import { getRoadmapWorldForUnit, UNIT_COMPLETION_BONUS_XP } from './migrationHelpers';
import type {
  AvatarId,
  EntitlementsState,
  GuestAppState,
  HeartsState,
  PassportStampRecord,
  SyncEventRecord,
} from './types';

const DB_NAME = 'learnmalaylah-db';
const DB_VERSION = 3;
const STORE_NAME = 'app_state';
const GUEST_STATE_KEY = 'guest_state_v1';
const FALLBACK_LS_PREFIX = 'learnmalaylah_state_';
const LEGACY_FALLBACK_LS_KEY = 'learnmalaylah_guest_state_v1';

const VALID_AVATAR_IDS = new Set<AvatarId>([
  'rimau-classic',
  'rimau-scholar',
  'rimau-explorer',
  'hibiscus',
  'wau-bulan',
  'teh-tarik',
]);

export function createDefaultHeartsState(nowMs: number = Date.now()): HeartsState {
  return {
    current: HEARTS_CONFIG.startingHearts,
    max: HEARTS_CONFIG.maxHearts,
    lastRefillAt: nowMs,
    lastObservedClockMs: nowMs,
    processedPenaltyIds: [],
    processedRewardIds: [],
    adClaimsToday: 0,
    adClaimsDateKey: null,
    lastAdClaimAt: null,
  };
}

export function createDefaultEntitlementsState(): EntitlementsState {
  return {
    tier: 'free',
    unlimitedHearts: false,
    adFree: false,
    extraFeatures: [],
  };
}

export function createDefaultGuestState(nowMs: number = Date.now()): GuestAppState {
  return {
    schemaVersion: 3,
    updatedAt: nowMs,
    profile: {
      onboardingCompleted: false,
      activeCourse: 'en-to-ms',
      learningGoal: 'living-in-malaysia',
      experienceLevel: 'brand-new',
      dailyGoalMinutes: 10,
      theme: 'light',
      audioEnabled: true,
      speechRate: 0.92,
      streakEnabled: true,
      sfxEnabled: true,
      sfxVolume: 0.7,
      hapticsEnabled: true,
      mascotAnimationsEnabled: true,
      celebrationsEnabled: true,
      reducedMotion: 'system',
      username: '',
      avatarId: 'rimau-classic',
      leaderboardOptIn: false,
      ageConfirmed13Plus: false,
      remindersEnabled: false,
    },
    progress: {
      xp: 0,
      weeklyXp: 0,
      streak: {
        current: 0,
        longest: 0,
        lastActiveDate: null,
      },
      dailyMinutes: {},
      lessons: {},
      reviewItems: {},
      achievements: [],
      totalReviewsCompleted: 0,
      bestAnswerCombo: 0,
      completedUnits: [],
      passportStamps: {},
      hearts: createDefaultHeartsState(nowMs),
      entitlements: createDefaultEntitlementsState(),
      syncQueue: [],
      appliedEventIds: [],
      recentMistakeVocabIds: [],
    },
  };
}

function getStoreKey(scope: string = 'guest'): string {
  if (!scope || scope === 'guest') return GUEST_STATE_KEY;
  return `account_state_${scope}`;
}

function getLocalStorageKey(scope: string = 'guest'): string {
  if (!scope || scope === 'guest') return LEGACY_FALLBACK_LS_KEY;
  return `${FALLBACK_LS_PREFIX}${scope}`;
}

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      // Non-destructive v1 -> v2 -> v3 upgrade: preserve existing app_state store intact
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function sanitizeHeartsState(raw: unknown, nowMs: number): HeartsState {
  const base = createDefaultHeartsState(nowMs);
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<HeartsState>;
  const max =
    typeof obj.max === 'number' && Number.isFinite(obj.max) && obj.max >= 1
      ? Math.min(20, Math.round(obj.max))
      : HEARTS_CONFIG.maxHearts;
  const current =
    typeof obj.current === 'number' && Number.isFinite(obj.current)
      ? Math.min(max, Math.max(0, Math.round(obj.current)))
      : HEARTS_CONFIG.startingHearts;
  const lastRefillAt =
    typeof obj.lastRefillAt === 'number' && Number.isFinite(obj.lastRefillAt)
      ? obj.lastRefillAt
      : nowMs;
  const lastObservedClockMs =
    typeof obj.lastObservedClockMs === 'number' && Number.isFinite(obj.lastObservedClockMs)
      ? Math.max(obj.lastObservedClockMs, lastRefillAt)
      : nowMs;

  return {
    current,
    max,
    lastRefillAt,
    lastObservedClockMs,
    processedPenaltyIds: Array.isArray(obj.processedPenaltyIds)
      ? obj.processedPenaltyIds.filter((x): x is string => typeof x === 'string').slice(-100)
      : [],
    processedRewardIds: Array.isArray(obj.processedRewardIds)
      ? obj.processedRewardIds.filter((x): x is string => typeof x === 'string').slice(-100)
      : [],
    adClaimsToday:
      typeof obj.adClaimsToday === 'number' && Number.isFinite(obj.adClaimsToday) && obj.adClaimsToday >= 0
        ? Math.floor(obj.adClaimsToday)
        : 0,
    adClaimsDateKey: typeof obj.adClaimsDateKey === 'string' ? obj.adClaimsDateKey : null,
    lastAdClaimAt:
      typeof obj.lastAdClaimAt === 'number' && Number.isFinite(obj.lastAdClaimAt)
        ? obj.lastAdClaimAt
        : null,
  };
}

function sanitizeEntitlements(raw: unknown): EntitlementsState {
  const base = createDefaultEntitlementsState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<EntitlementsState>;
  return {
    tier: obj.tier === 'premium' ? 'premium' : 'free',
    unlimitedHearts: Boolean(obj.unlimitedHearts),
    adFree: Boolean(obj.adFree),
    extraFeatures: Array.isArray(obj.extraFeatures)
      ? obj.extraFeatures.filter((x): x is string => typeof x === 'string').slice(0, 32)
      : [],
  };
}

function sanitizeSyncQueue(raw: unknown): SyncEventRecord[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set([
    'lesson_completed',
    'review_rated',
    'heart_penalty',
    'heart_reward',
    'profile_updated',
  ]);
  const out: SyncEventRecord[] = [];
  for (const item of raw.slice(-250)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<SyncEventRecord>;
    if (
      typeof rec.eventId === 'string' &&
      rec.eventId.length > 0 &&
      typeof rec.type === 'string' &&
      validTypes.has(rec.type) &&
      typeof rec.createdAt === 'number' &&
      rec.payload &&
      typeof rec.payload === 'object'
    ) {
      out.push({
        eventId: rec.eventId,
        type: rec.type as SyncEventRecord['type'],
        createdAt: rec.createdAt,
        payload: rec.payload as Record<string, unknown>,
        syncedAt: typeof rec.syncedAt === 'number' ? rec.syncedAt : null,
      });
    }
  }
  return out;
}

/**
 * Validates and non-destructively migrates GuestAppState from v1, v2, or v3.
 * Preserves all XP, streaks, completed lessons, review items, achievements,
 * passport stamps, hearts, entitlements, and offline sync queue.
 */
export function validateGuestState(candidate: unknown): GuestAppState | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const obj = candidate as {
    schemaVersion?: unknown;
    updatedAt?: unknown;
    profile?: Partial<GuestAppState['profile']>;
    progress?: Partial<GuestAppState['progress']>;
  };

  if (obj.schemaVersion !== 1 && obj.schemaVersion !== 2 && obj.schemaVersion !== 3) return null;
  if (!obj.profile || typeof obj.profile !== 'object') return null;
  if (!obj.progress || typeof obj.progress !== 'object') return null;

  const nowMs = typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now();
  const base = createDefaultGuestState(nowMs);
  const rawSfxVolume =
    typeof obj.profile.sfxVolume === 'number' && Number.isFinite(obj.profile.sfxVolume)
      ? Math.min(1, Math.max(0, obj.profile.sfxVolume))
      : base.profile.sfxVolume;
  const rawReducedMotion =
    obj.profile.reducedMotion === 'on' ||
    obj.profile.reducedMotion === 'off' ||
    obj.profile.reducedMotion === 'system'
      ? obj.profile.reducedMotion
      : base.profile.reducedMotion;
  const rawAvatarId =
    typeof obj.profile.avatarId === 'string' && VALID_AVATAR_IDS.has(obj.profile.avatarId as AvatarId)
      ? (obj.profile.avatarId as AvatarId)
      : 'rimau-classic';
  const rawUsername =
    typeof obj.profile.username === 'string'
      ? obj.profile.username.trim().slice(0, 24)
      : '';

  const lessons = obj.progress.lessons ?? {};
  const completedUnitsSet = new Set<string>(
    Array.isArray(obj.progress.completedUnits)
      ? obj.progress.completedUnits.filter((u): u is string => typeof u === 'string')
      : [],
  );
  const passportStamps: Record<string, PassportStampRecord> =
    obj.progress.passportStamps && typeof obj.progress.passportStamps === 'object'
      ? { ...obj.progress.passportStamps }
      : {};

  // Non-destructive migration backfill: if a learner previously finished every playable
  // lesson in a unit, award them the corresponding unit stamp without wiping any progress.
  for (const course of COURSE_LIST) {
    for (const unit of course.units) {
      const playable = unit.lessons.filter((l) => l.status === 'playable');
      const allDone =
        playable.length > 0 &&
        playable.every((l) => {
          const rec = lessons[l.id];
          return rec && (rec.status === 'completed' || rec.status === 'mastered');
        });
      if (allDone) {
        completedUnitsSet.add(unit.id);
        if (!passportStamps[unit.id]) {
          const world = getRoadmapWorldForUnit(unit.order);
          passportStamps[unit.id] = {
            stampId: world.passportStamp.stampId,
            unitId: unit.id,
            courseId: course.id,
            unitOrder: unit.order,
            earnedAt: nowMs,
            bonusXpAwarded: UNIT_COMPLETION_BONUS_XP,
          };
        }
      }
    }
  }

  const lastStudiedUnitByCourse =
    obj.progress.lastStudiedUnitByCourse &&
    typeof obj.progress.lastStudiedUnitByCourse === 'object'
      ? obj.progress.lastStudiedUnitByCourse
      : undefined;

  const rawOverrides = obj.progress.unlockedOverrides;
  const unlockedOverrides: NonNullable<GuestAppState['progress']['unlockedOverrides']> = {};
  for (const course of ['en-to-ms', 'ms-to-en'] as const) {
    const ids = rawOverrides?.[course];
    if (Array.isArray(ids)) {
      unlockedOverrides[course] = ids.filter((id): id is string => typeof id === 'string');
    }
  }

  const hasExistingLearnerProgress =
    Object.keys(lessons).length > 0 ||
    (typeof obj.progress.xp === 'number' && obj.progress.xp > 0) ||
    Object.keys(obj.progress.reviewItems ?? {}).length > 0;

  return {
    schemaVersion: 3,
    updatedAt: nowMs,
    profile: {
      ...base.profile,
      ...obj.profile,
      onboardingCompleted: Boolean(obj.profile.onboardingCompleted || hasExistingLearnerProgress),
      sfxVolume: rawSfxVolume,
      reducedMotion: rawReducedMotion,
      username: rawUsername,
      avatarId: rawAvatarId,
      leaderboardOptIn: Boolean(obj.profile.leaderboardOptIn),
      ageConfirmed13Plus: Boolean(obj.profile.ageConfirmed13Plus),
      remindersEnabled: Boolean(obj.profile.remindersEnabled),
    },
    progress: {
      ...base.progress,
      ...obj.progress,
      weeklyXp:
        typeof obj.progress.weeklyXp === 'number' && obj.progress.weeklyXp >= 0
          ? obj.progress.weeklyXp
          : 0,
      weeklyXpWeekKey:
        typeof obj.progress.weeklyXpWeekKey === 'string'
          ? obj.progress.weeklyXpWeekKey
          : undefined,
      streak: {
        ...base.progress.streak,
        ...(obj.progress.streak ?? {}),
      },
      dailyMinutes: obj.progress.dailyMinutes ?? {},
      lessons,
      reviewItems: obj.progress.reviewItems ?? {},
      achievements: Array.isArray(obj.progress.achievements) ? obj.progress.achievements : [],
      totalReviewsCompleted:
        typeof obj.progress.totalReviewsCompleted === 'number'
          ? obj.progress.totalReviewsCompleted
          : 0,
      bestAnswerCombo:
        typeof obj.progress.bestAnswerCombo === 'number' && obj.progress.bestAnswerCombo >= 0
          ? obj.progress.bestAnswerCombo
          : 0,
      completedUnits: Array.from(completedUnitsSet),
      passportStamps,
      hearts: sanitizeHeartsState(obj.progress.hearts, nowMs),
      entitlements: sanitizeEntitlements(obj.progress.entitlements),
      syncQueue: sanitizeSyncQueue(obj.progress.syncQueue),
      appliedEventIds: Array.isArray(obj.progress.appliedEventIds)
        ? obj.progress.appliedEventIds.filter((x): x is string => typeof x === 'string').slice(-200)
        : [],
      recentMistakeVocabIds: Array.isArray(obj.progress.recentMistakeVocabIds)
        ? obj.progress.recentMistakeVocabIds
            .filter((x): x is string => typeof x === 'string')
            .slice(-60)
        : [],
      ...(lastStudiedUnitByCourse ? { lastStudiedUnitByCourse } : {}),
      ...(Object.keys(unlockedOverrides).length ? { unlockedOverrides } : {}),
    },
  };
}

function loadFromLocalStorage(scope: string = 'guest'): GuestAppState | null {
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(scope));
    if (!raw) return null;
    return validateGuestState(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveToLocalStorage(state: GuestAppState, scope: string = 'guest'): void {
  try {
    window.localStorage.setItem(getLocalStorageKey(scope), JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadScopedState(scope: string = 'guest'): Promise<GuestAppState | null> {
  const storeKey = getStoreKey(scope);
  if (hasIndexedDB()) {
    try {
      const db = await openDatabase();
      const result = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(storeKey);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      db.close();
      const validated = validateGuestState(result);
      if (validated) return validated;
    } catch {
      // fall through to localStorage fallback
    }
  }
  return loadFromLocalStorage(scope);
}

export async function loadGuestState(scope: string = 'guest'): Promise<GuestAppState> {
  const loaded = await loadScopedState(scope);
  return loaded ?? createDefaultGuestState();
}

export async function saveGuestState(state: GuestAppState, scope: string = 'guest'): Promise<void> {
  const payload: GuestAppState = {
    ...state,
    schemaVersion: 3,
    updatedAt: Date.now(),
  };

  saveToLocalStorage(payload, scope);

  if (!hasIndexedDB()) return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, getStoreKey(scope));
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // localStorage copy is already persisted as fallback
  }
}

export async function clearGuestState(scope: string = 'guest'): Promise<GuestAppState> {
  const fresh = createDefaultGuestState();
  try {
    window.localStorage.removeItem(getLocalStorageKey(scope));
  } catch {
    // ignore
  }
  await saveGuestState(fresh, scope);
  return fresh;
}

export async function deleteScopedState(scope: string): Promise<void> {
  if (!scope || scope === 'guest') {
    await clearGuestState('guest');
    return;
  }
  try {
    window.localStorage.removeItem(getLocalStorageKey(scope));
  } catch {
    // ignore
  }
  if (!hasIndexedDB()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(getStoreKey(scope));
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

/**
 * Saves an automatic pre-migration safety backup of guest progress before merging
 * into a signed-in account so no data can be lost if migration is interrupted.
 */
export function savePreMigrationBackup(guestState: GuestAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      'learnmalaylah_pre_migration_backup_v1',
      JSON.stringify({
        savedAt: Date.now(),
        data: guestState,
      }),
    );
  } catch {
    // ignore quota errors
  }
}

export function serializeGuestState(state: GuestAppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedGuestState(rawJson: string): GuestAppState | null {
  if (rawJson.length > 512_000) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(rawJson);
    return validateGuestState(parsed);
  } catch {
    return null;
  }
}
