import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  deleteCurrentAuthUser,
  isFirebaseAuthConfigured,
  registerWithEmailPassword,
  sendPasswordReset,
  signInWithEmailPassword,
  signInWithGoogleAccount,
  signOutCurrentUser,
  subscribeAuthSession,
  type AuthActionResult,
  type AuthUserSession,
} from '../engine/auth';
import {
  deleteCloudAccount,
  flushPendingSyncEvents,
  isCloudApiAvailable,
  migrateGuestProgressToAccount,
  updateCloudProfile,
} from '../engine/cloudSync';
import { deleteScopedState, loadGuestState } from '../storage/db';
import type { AvatarId, CloudSyncStatus } from '../storage/types';
import { useAppState } from './AppStateContext';

interface AuthContextValue {
  user: AuthUserSession | null;
  isAuthReady: boolean;
  isFirebaseConfigured: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: number | null;
  syncError: string | null;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  registerWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  syncNow: () => Promise<void>;
  savePublicProfile: (patch: {
    username?: string;
    avatarId?: AvatarId;
    leaderboardOptIn?: boolean;
    ageConfirmed13Plus?: boolean;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    state,
    featureFlags,
    updateProfile,
    markSyncEventsSynced,
    switchStorageScope,
  } = useAppState();

  const [user, setUser] = useState<AuthUserSession | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local-only');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const firebaseConfigured = isFirebaseAuthConfigured();

  const handleUserTransition = useCallback(
    async (nextUser: AuthUserSession | null) => {
      setUser(nextUser);

      if (!nextUser) {
        await switchStorageScope('guest');
        setSyncStatus('local-only');
        setSyncError(null);
        return;
      }

      // Safely migrate any guest progress into the signed-in account scope without losing data
      const guestSnapshot = await loadGuestState('guest');
      setSyncStatus('syncing');
      const { mergedState, syncedToCloud } = await migrateGuestProgressToAccount(
        nextUser.uid,
        guestSnapshot,
      );
      await switchStorageScope(nextUser.uid, mergedState);

      if (syncedToCloud) {
        setSyncStatus('synced');
        setLastSyncedAt(Date.now());
        setSyncError(null);
      } else {
        setSyncStatus(firebaseConfigured ? 'pending' : 'local-only');
      }
    },
    [firebaseConfigured, switchStorageScope],
  );

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;

    void subscribeAuthSession((session) => {
      if (!active) return;
      setIsAuthReady(true);
      if (session) {
        void handleUserTransition(session);
      } else {
        setUser(null);
        setSyncStatus('local-only');
      }
    }).then((unsub) => {
      if (active) {
        unsubscribe = unsub;
      } else {
        unsub();
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
    // Subscribe once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncNow = useCallback(async () => {
    if (!user || !featureFlags.cloudSyncEnabled) {
      setSyncStatus('local-only');
      return;
    }
    if (!isCloudApiAvailable()) {
      setSyncStatus(firebaseConfigured ? 'pending' : 'local-only');
      return;
    }
    setSyncStatus('syncing');
    setSyncError(null);
    const result = await flushPendingSyncEvents(state);
    if (result.ok) {
      if (result.syncedEventIds.length > 0) {
        markSyncEventsSynced(result.syncedEventIds);
      }
      setSyncStatus(result.isOfflineOrLocal ? 'local-only' : 'synced');
      if (!result.isOfflineOrLocal) {
        setLastSyncedAt(Date.now());
      }
    } else {
      setSyncStatus('error');
      setSyncError(result.error ?? 'Unable to sync right now.');
    }
  }, [featureFlags.cloudSyncEnabled, firebaseConfigured, markSyncEventsSynced, state, user]);

  // Auto-flush offline queue when connectivity returns
  useEffect(() => {
    if (!user || !featureFlags.cloudSyncEnabled) return;
    const onOnline = () => {
      void syncNow();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [featureFlags.cloudSyncEnabled, syncNow, user]);

  const signInWithGoogle = useCallback(async () => {
    const res = await signInWithGoogleAccount();
    if (res.ok && res.user) {
      await handleUserTransition(res.user);
    }
    return res;
  }, [handleUserTransition]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const res = await signInWithEmailPassword(email, password);
      if (res.ok && res.user) {
        await handleUserTransition(res.user);
      }
      return res;
    },
    [handleUserTransition],
  );

  const registerWithEmail = useCallback(
    async (email: string, password: string) => {
      const res = await registerWithEmailPassword(email, password);
      if (res.ok && res.user) {
        await handleUserTransition(res.user);
      }
      return res;
    },
    [handleUserTransition],
  );

  const resetPassword = useCallback(async (email: string) => sendPasswordReset(email), []);

  const signOut = useCallback(async () => {
    await signOutCurrentUser();
    // Return cleanly to guest scope without wiping the signed-in account's isolated local cache
    await switchStorageScope('guest');
    setUser(null);
    setSyncStatus('local-only');
    setSyncError(null);
  }, [switchStorageScope]);

  const deleteAccount = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!user) return { ok: false, error: 'No signed-in account.' };
    const deletedCloud = await deleteCloudAccount();
    if (!deletedCloud) {
      return { ok: false, error: 'Could not delete cloud account data. Please try again online.' };
    }
    const deletedAuth = await deleteCurrentAuthUser();
    if (!deletedAuth.ok) {
      return {
        ok: false,
        error:
          deletedAuth.error ??
          'Cloud learning data was removed, but Firebase requires a recent login to delete your login credential. Please sign in again and retry.',
      };
    }
    await deleteScopedState(user.uid);
    await signOutCurrentUser();
    await switchStorageScope('guest');
    setUser(null);
    setSyncStatus('local-only');
    setLastSyncedAt(null);
    return { ok: true };
  }, [switchStorageScope, user]);

  const savePublicProfile = useCallback(
    async (patch: {
      username?: string;
      avatarId?: AvatarId;
      leaderboardOptIn?: boolean;
      ageConfirmed13Plus?: boolean;
    }) => {
      updateProfile(patch);
      if (user && featureFlags.cloudSyncEnabled) {
        const ok = await updateCloudProfile({
          ...patch,
          activeCourse: state.profile.activeCourse,
        });
        if (ok) {
          setSyncStatus('synced');
          setLastSyncedAt(Date.now());
        }
      }
    },
    [featureFlags.cloudSyncEnabled, state.profile.activeCourse, updateProfile, user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthReady,
      isFirebaseConfigured: firebaseConfigured,
      syncStatus,
      lastSyncedAt,
      syncError,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      resetPassword,
      signOut,
      deleteAccount,
      syncNow,
      savePublicProfile,
    }),
    [
      user,
      isAuthReady,
      firebaseConfigured,
      syncStatus,
      lastSyncedAt,
      syncError,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      resetPassword,
      signOut,
      deleteAccount,
      syncNow,
      savePublicProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}
