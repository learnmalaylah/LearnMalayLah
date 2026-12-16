import type { GuestAppState } from './types';

const DB_NAME = 'learnmalaylah-db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'guest_state_v1';
const FALLBACK_LS_KEY = 'learnmalaylah_guest_state_v1';

export function createDefaultGuestState(): GuestAppState {
  return {
    schemaVersion: 1,
    updatedAt: Date.now(),
    profile: {
      onboardingCompleted: false,
      activeCourse: 'en-to-ms',
      learningGoal: 'living-in-malaysia',
      experienceLevel: 'brand-new',
      dailyGoalMinutes: 10,
      theme: 'system',
      audioEnabled: true,
      speechRate: 0.92,
      streakEnabled: true,
      sfxEnabled: true,
      sfxVolume: 0.7,
      hapticsEnabled: true,
      mascotAnimationsEnabled: true,
      celebrationsEnabled: true,
      reducedMotion: 'system',
    },
    progress: {
      xp: 0,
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
    },
  };
}

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export function validateGuestState(candidate: unknown): GuestAppState | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const obj = candidate as Partial<GuestAppState>;
  if (obj.schemaVersion !== 1) return null;
  if (!obj.profile || typeof obj.profile !== 'object') return null;
  if (!obj.progress || typeof obj.progress !== 'object') return null;

  const base = createDefaultGuestState();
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

  return {
    schemaVersion: 1,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    profile: {
      ...base.profile,
      ...obj.profile,
      sfxVolume: rawSfxVolume,
      reducedMotion: rawReducedMotion,
    },
    progress: {
      ...base.progress,
      ...obj.progress,
      streak: {
        ...base.progress.streak,
        ...(obj.progress.streak ?? {}),
      },
      dailyMinutes: obj.progress.dailyMinutes ?? {},
      lessons: obj.progress.lessons ?? {},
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
    },
  };
}

function loadFromLocalStorage(): GuestAppState | null {
  try {
    const raw = window.localStorage.getItem(FALLBACK_LS_KEY);
    if (!raw) return null;
    return validateGuestState(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveToLocalStorage(state: GuestAppState): void {
  try {
    window.localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadGuestState(): Promise<GuestAppState> {
  if (hasIndexedDB()) {
    try {
      const db = await openDatabase();
      const result = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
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

  return loadFromLocalStorage() ?? createDefaultGuestState();
}

export async function saveGuestState(state: GuestAppState): Promise<void> {
  const payload: GuestAppState = {
    ...state,
    updatedAt: Date.now(),
  };

  saveToLocalStorage(payload);

  if (!hasIndexedDB()) return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // localStorage copy is already persisted as fallback
  }
}

export async function clearGuestState(): Promise<GuestAppState> {
  const fresh = createDefaultGuestState();
  try {
    window.localStorage.removeItem(FALLBACK_LS_KEY);
  } catch {
    // ignore
  }
  await saveGuestState(fresh);
  return fresh;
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
