/**
 * Lightweight, memory-only Firebase Email/Password authentication helper for Speaking Lab V3.
 *
 * Uses Firebase Identity Toolkit + Secure Token REST APIs directly (zero SDK bundle weight),
 * automatically configured with `DEFAULT_FIREBASE_PUBLIC_CONFIG` (`learnmalaylah-85c6b`).
 * Tokens are kept in React state memory only — never written to localStorage or IndexedDB.
 */

import { DEFAULT_FIREBASE_PUBLIC_CONFIG } from "../../config/firebasePublicConfig";

export interface BetaAuthSession {
  idToken: string;
  refreshToken: string;
  email: string;
  emailVerified: boolean;
}

const IDENTITY_BASE = "https://identitytoolkit.googleapis.com/v1";
const SECURE_TOKEN_BASE = "https://securetoken.googleapis.com/v1";

function friendlyAuthError(code: string | undefined, status: number): string {
  switch (code) {
    case "INVALID_LOGIN_CREDENTIALS":
    case "EMAIL_NOT_FOUND":
    case "INVALID_PASSWORD":
      return "Email or password did not match. Please check and try again.";
    case "INVALID_EMAIL":
      return "Please enter a valid email address.";
    case "USER_DISABLED":
      return "This account has been disabled.";
    case "TOO_MANY_ATTEMPTS_TRY_LATER":
      return "Too many sign-in attempts. Please wait a few minutes and try again.";
    case "API_KEY_HTTP_REFERRER_BLOCKED":
      return "This preview domain is not yet allowed in Google Cloud API key referrer settings.";
    default:
      return code ? `Sign-in failed (${code}).` : `Sign-in failed (HTTP ${status}).`;
  }
}

export async function lookupEmailVerified(
  idToken: string,
  deps: { apiKey?: string; fetchImpl?: typeof fetch } = {},
): Promise<boolean> {
  const apiKey = deps.apiKey ?? DEFAULT_FIREBASE_PUBLIC_CONFIG.apiKey;
  const doFetch = deps.fetchImpl ?? fetch;
  const res = await doFetch(
    `${IDENTITY_BASE}/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    },
  );
  if (!res.ok) return false;
  const body = (await res.json()) as {
    users?: Array<{ emailVerified?: boolean }>;
  };
  return Boolean(body.users?.[0]?.emailVerified);
}

export async function signInBetaTester(
  email: string,
  password: string,
  deps: { apiKey?: string; fetchImpl?: typeof fetch } = {},
): Promise<BetaAuthSession> {
  const apiKey = deps.apiKey ?? DEFAULT_FIREBASE_PUBLIC_CONFIG.apiKey;
  const doFetch = deps.fetchImpl ?? fetch;
  const res = await doFetch(
    `${IDENTITY_BASE}/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        password,
        returnSecureToken: true,
      }),
      cache: "no-store",
    },
  );
  const body = (await res.json().catch(() => ({}))) as {
    idToken?: string;
    refreshToken?: string;
    email?: string;
    error?: { message?: string };
  };
  if (!res.ok || !body.idToken) {
    throw new Error(friendlyAuthError(body.error?.message, res.status));
  }
  const emailVerified = await lookupEmailVerified(body.idToken, deps);
  return {
    idToken: body.idToken,
    refreshToken: body.refreshToken ?? "",
    email: body.email ?? email.trim(),
    emailVerified,
  };
}

export async function resendVerificationEmail(
  idToken: string,
  deps: { apiKey?: string; fetchImpl?: typeof fetch } = {},
): Promise<void> {
  const apiKey = deps.apiKey ?? DEFAULT_FIREBASE_PUBLIC_CONFIG.apiKey;
  const doFetch = deps.fetchImpl ?? fetch;
  const res = await doFetch(
    `${IDENTITY_BASE}/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestType: "VERIFY_EMAIL", idToken }),
      cache: "no-store",
    },
  );
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    throw new Error(
      friendlyAuthError(body.error?.message, res.status),
    );
  }
}

export async function refreshBetaSession(
  session: BetaAuthSession,
  deps: { apiKey?: string; fetchImpl?: typeof fetch } = {},
): Promise<BetaAuthSession> {
  const apiKey = deps.apiKey ?? DEFAULT_FIREBASE_PUBLIC_CONFIG.apiKey;
  const doFetch = deps.fetchImpl ?? fetch;
  const res = await doFetch(
    `${SECURE_TOKEN_BASE}/token?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(session.refreshToken)}`,
      cache: "no-store",
    },
  );
  const body = (await res.json().catch(() => ({}))) as {
    id_token?: string;
    refresh_token?: string;
    error?: { message?: string };
  };
  if (!res.ok || !body.id_token) {
    throw new Error(
      "Could not refresh your session. Please sign in again.",
    );
  }
  const emailVerified = await lookupEmailVerified(body.id_token, deps);
  return {
    idToken: body.id_token,
    refreshToken: body.refresh_token ?? session.refreshToken,
    email: session.email,
    emailVerified,
  };
}
