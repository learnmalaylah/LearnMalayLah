import {
  DEFAULT_FIREBASE_PUBLIC_CONFIG,
  type FirebaseWebConfig,
} from '../config/firebasePublicConfig';
import type { AccountAuthMode } from '../storage/types';

/**
 * LearnMalayLah Authentication Service (Stage 2 — Live Firebase Spark Free Tier)
 *
 * - Production mode: Uses official modular `firebase/app` + `firebase/auth` (lazy-loaded
 *   so guest learners pay zero bundle cost) supporting:
 *     A) Continue with Google (popup-first for Safari/iOS ITP compatibility, with automatic
 *        redirect fallback when popups are blocked and optional same-origin /__/auth/* proxy)
 *     B) Email & Password (register, verification email, login, password reset)
 *     C) Continue as Guest (local IndexedDB, no registration required)
 * - Test / Unconfigured mode: Inside Vitest (`MODE === 'test'`) or when explicitly disabled,
 *   uses a local preview adapter so unit tests run deterministically offline.
 */

export interface AuthUserSession {
  uid: string;
  mode: AccountAuthMode;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  isDevPreview: boolean;
}

export interface AuthActionResult {
  ok: boolean;
  user?: AuthUserSession;
  message?: string;
  error?: string;
  cancelled?: boolean;
}

const DEV_SESSION_KEY = 'learnmalaylah_dev_auth_session_v1';

export function getFirebasePublicConfig(): FirebaseWebConfig | null {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  if (env.MODE === 'test' && !env.VITE_FIREBASE_API_KEY) {
    return null;
  }
  if (env.VITE_FIREBASE_DISABLE_DEFAULT === 'true' && !env.VITE_FIREBASE_API_KEY) {
    return null;
  }

  const apiKey = (env.VITE_FIREBASE_API_KEY ?? DEFAULT_FIREBASE_PUBLIC_CONFIG.apiKey).trim();
  const baseAuthDomain = (
    env.VITE_FIREBASE_AUTH_DOMAIN ?? DEFAULT_FIREBASE_PUBLIC_CONFIG.authDomain
  ).trim();
  const projectId = (
    env.VITE_FIREBASE_PROJECT_ID ?? DEFAULT_FIREBASE_PUBLIC_CONFIG.projectId
  ).trim();
  const storageBucket = (
    env.VITE_FIREBASE_STORAGE_BUCKET ??
    DEFAULT_FIREBASE_PUBLIC_CONFIG.storageBucket ??
    ''
  ).trim();
  const messagingSenderId = (
    env.VITE_FIREBASE_MESSAGING_SENDER_ID ??
    DEFAULT_FIREBASE_PUBLIC_CONFIG.messagingSenderId ??
    ''
  ).trim();
  const appId = (
    env.VITE_FIREBASE_APP_ID ??
    DEFAULT_FIREBASE_PUBLIC_CONFIG.appId ??
    ''
  ).trim();

  if (!apiKey || !baseAuthDomain || !projectId) return null;
  if (apiKey.includes('REPLACE_WITH') || projectId.includes('REPLACE_WITH')) return null;

  // Optional same-origin auth proxy for Safari ITP / installed iOS PWA redirect compatibility
  const useSameOriginProxy =
    env.VITE_USE_SAME_ORIGIN_AUTH_PROXY === 'true' &&
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:';

  return {
    apiKey,
    authDomain: useSameOriginProxy ? window.location.host : baseAuthDomain,
    projectId,
    ...(storageBucket ? { storageBucket } : {}),
    ...(messagingSenderId ? { messagingSenderId } : {}),
    ...(appId ? { appId } : {}),
  };
}

export function isFirebaseAuthConfigured(): boolean {
  return getFirebasePublicConfig() !== null;
}

function mapFirebaseError(err: unknown): { message: string; cancelled?: boolean } {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return { message: 'Sign-in was cancelled. You can continue as Guest or try again.', cancelled: true };
    case 'auth/email-already-in-use':
      return { message: 'An account with this email already exists. Try signing in instead.' };
    case 'auth/invalid-email':
      return { message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return { message: 'Please choose a password with at least 8 characters.' };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { message: 'Incorrect email or password. Please check and try again.' };
    case 'auth/account-exists-with-different-credential':
      return {
        message:
          'This email is already linked to another sign-in method. Sign in with your original method first.',
      };
    case 'auth/unauthorized-domain':
      return {
        message:
          'This preview domain is not in Firebase Authorized Domains yet. Use the production URL or Email/Password.',
      };
    case 'auth/requires-recent-login':
      return {
        message: 'For security, please sign out and sign in again before deleting your account.',
      };
    case 'auth/too-many-requests':
      return { message: 'Too many attempts. Please wait a minute and try again.' };
    case 'auth/network-request-failed':
      return { message: 'Network error. You can keep learning offline as a Guest.' };
    default:
      return {
        message:
          err instanceof Error && err.message
            ? err.message
            : 'Authentication could not be completed. Please try again.',
      };
  }
}

async function getFirebaseAuthInstance() {
  const config = getFirebasePublicConfig();
  if (!config) return null;
  const [{ getApps, initializeApp }, { getAuth }] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
  ]);
  const app = getApps().length > 0 ? getApps()[0] : initializeApp(config);
  return getAuth(app);
}

/**
 * Safari ITP (Intelligent Tracking Prevention) partitions third-party storage on
 * cross-origin redirects to *.firebaseapp.com. Using signInWithPopup directly from
 * a user click avoids ITP storage loss on modern iOS Safari and Android Chrome,
 * falling back to signInWithRedirect only when popups are blocked or same-origin
 * /__/auth/* proxying is explicitly enabled.
 */
function shouldPreferRedirect(): boolean {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  if (env.VITE_USE_SAME_ORIGIN_AUTH_PROXY !== 'true') {
    return false;
  }
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function loadDevPreviewSession(): AuthUserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEV_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUserSession;
    if (!parsed || typeof parsed.uid !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveDevPreviewSession(session: AuthUserSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(DEV_SESSION_KEY);
    } else {
      window.localStorage.setItem(DEV_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

export async function subscribeAuthSession(
  onChange: (user: AuthUserSession | null) => void,
): Promise<() => void> {
  if (!isFirebaseAuthConfigured()) {
    onChange(loadDevPreviewSession());
    return () => {};
  }

  const auth = await getFirebaseAuthInstance();
  if (!auth) {
    onChange(null);
    return () => {};
  }

  const { onAuthStateChanged, getRedirectResult } = await import('firebase/auth');
  // Complete any pending mobile/PWA redirect login silently
  void getRedirectResult(auth).catch(() => null);

  return onAuthStateChanged(auth, (fbUser) => {
    if (!fbUser) {
      onChange(null);
      return;
    }
    const hasGoogleProvider = fbUser.providerData.some((p) => p?.providerId === 'google.com');
    onChange({
      uid: fbUser.uid,
      mode: hasGoogleProvider ? 'google' : 'email',
      email: fbUser.email,
      emailVerified: fbUser.emailVerified,
      displayName: fbUser.displayName,
      isDevPreview: false,
    });
  });
}

export async function getCurrentAuthIdToken(): Promise<string | null> {
  if (!isFirebaseAuthConfigured()) {
    const dev = loadDevPreviewSession();
    return dev ? `dev-token:${dev.uid}` : null;
  }
  const auth = await getFirebaseAuthInstance();
  if (!auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}

export async function signInWithGoogleAccount(): Promise<AuthActionResult> {
  if (!isFirebaseAuthConfigured()) {
    const devUser: AuthUserSession = {
      uid: 'dev-google-learner',
      mode: 'dev',
      email: 'preview@local.test',
      emailVerified: true,
      displayName: 'Rimau Explorer',
      isDevPreview: true,
    };
    saveDevPreviewSession(devUser);
    return {
      ok: true,
      user: devUser,
      message: 'Signed in using Local Preview Mode (configure Firebase env vars for live Google Sign-In).',
    };
  }

  try {
    const auth = await getFirebaseAuthInstance();
    if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
    const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await import('firebase/auth');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    if (shouldPreferRedirect()) {
      await signInWithRedirect(auth, provider);
      return { ok: true, message: 'Redirecting to Google sign-in...' };
    }

    try {
      const cred = await signInWithPopup(auth, provider);
      return {
        ok: true,
        user: {
          uid: cred.user.uid,
          mode: 'google',
          email: cred.user.email,
          emailVerified: cred.user.emailVerified,
          displayName: cred.user.displayName,
          isDevPreview: false,
        },
      };
    } catch (popupErr) {
      const code =
        popupErr && typeof popupErr === 'object' && 'code' in popupErr
          ? String((popupErr as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, provider);
        return { ok: true, message: 'Redirecting to Google sign-in...' };
      }
      throw popupErr;
    }
  } catch (err) {
    const mapped = mapFirebaseError(err);
    return { ok: false, error: mapped.message, cancelled: mapped.cancelled };
  }
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  if (!isFirebaseAuthConfigured()) {
    const uidHash = Array.from(cleanEmail).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 999999, 7);
    const devUser: AuthUserSession = {
      uid: `dev-email-${uidHash}`,
      mode: 'dev',
      email: cleanEmail,
      emailVerified: false,
      displayName: null,
      isDevPreview: true,
    };
    saveDevPreviewSession(devUser);
    return {
      ok: true,
      user: devUser,
      message: 'Preview account created locally (configure Firebase Auth for live email verification).',
    };
  }

  try {
    const auth = await getFirebaseAuthInstance();
    if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
    const { createUserWithEmailAndPassword, sendEmailVerification } = await import('firebase/auth');
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    void sendEmailVerification(cred.user).catch(() => null);
    return {
      ok: true,
      user: {
        uid: cred.user.uid,
        mode: 'email',
        email: cred.user.email,
        emailVerified: cred.user.emailVerified,
        displayName: cred.user.displayName,
        isDevPreview: false,
      },
      message: 'Account created! We sent a verification link to your email.',
    };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err).message };
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { ok: false, error: 'Please enter both your email and password.' };
  }

  if (!isFirebaseAuthConfigured()) {
    const uidHash = Array.from(cleanEmail).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 999999, 7);
    const devUser: AuthUserSession = {
      uid: `dev-email-${uidHash}`,
      mode: 'dev',
      email: cleanEmail,
      emailVerified: true,
      displayName: null,
      isDevPreview: true,
    };
    saveDevPreviewSession(devUser);
    return {
      ok: true,
      user: devUser,
      message: 'Signed in using Local Preview Mode.',
    };
  }

  try {
    const auth = await getFirebaseAuthInstance();
    if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
    const { signInWithEmailAndPassword } = await import('firebase/auth');
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return {
      ok: true,
      user: {
        uid: cred.user.uid,
        mode: 'email',
        email: cred.user.email,
        emailVerified: cred.user.emailVerified,
        displayName: cred.user.displayName,
        isDevPreview: false,
      },
    };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err).message };
  }
}

export async function sendPasswordReset(email: string): Promise<AuthActionResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter the email address associated with your account.' };
  }

  if (!isFirebaseAuthConfigured()) {
    return {
      ok: true,
      message:
        'Local Preview Mode: Once Firebase Auth is configured, a password reset email will be sent to this address.',
    };
  }

  try {
    const auth = await getFirebaseAuthInstance();
    if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
    const { sendPasswordResetEmail } = await import('firebase/auth');
    await sendPasswordResetEmail(auth, cleanEmail);
    return {
      ok: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
    };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err).message };
  }
}

export async function signOutCurrentUser(): Promise<void> {
  if (!isFirebaseAuthConfigured()) {
    saveDevPreviewSession(null);
    return;
  }
  const auth = await getFirebaseAuthInstance();
  if (auth) {
    const { signOut } = await import('firebase/auth');
    await signOut(auth);
  }
}

export async function resendVerificationEmail(): Promise<AuthActionResult> {
  if (!isFirebaseAuthConfigured()) {
    return { ok: true, message: 'Preview mode: verification email is only sent with live Firebase Auth.' };
  }
  try {
    const auth = await getFirebaseAuthInstance();
    if (!auth?.currentUser) {
      return { ok: false, error: 'You must be signed in to resend a verification email.' };
    }
    const { sendEmailVerification } = await import('firebase/auth');
    await sendEmailVerification(auth.currentUser);
    return { ok: true, message: 'Verification email sent! Please check your inbox.' };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err).message };
  }
}

export async function deleteCurrentAuthUser(): Promise<{ ok: boolean; error?: string }> {
  if (!isFirebaseAuthConfigured()) {
    saveDevPreviewSession(null);
    return { ok: true };
  }
  try {
    const auth = await getFirebaseAuthInstance();
    if (!auth?.currentUser) return { ok: true };
    const { deleteUser } = await import('firebase/auth');
    await deleteUser(auth.currentUser);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err).message };
  }
}

