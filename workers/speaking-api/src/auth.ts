/**
 * Firebase ID Token verification + Server-Side Google Sign-In Enforcement (RS256).
 *
 * Verifies:
 *  - JWT structure (header.payload.signature) and `alg === "RS256"` + `kid`
 *  - Signature against Google's official Firebase JWK endpoint
 *  - `iss === https://securetoken.google.com/<projectId>`
 *  - `aud === <projectId>` (learnmalaylah-85c6b)
 *  - `exp` (not expired) and `iat` (not in the future)
 *  - `sub` (non-empty Firebase UID)
 *  - Server-side Google Sign-In provider (`firebase.sign_in_provider === "google.com"`)
 *    when `REQUIRE_GOOGLE_PROVIDER !== "false"` (guests & non-Google providers rejected)
 *  - Optional legacy beta-tester allowlist (`REQUIRE_BETA_ALLOWLIST === "true"`)
 */

export interface VerifiedUser {
  uid: string;
  email?: string;
  emailVerified?: boolean;
  signInProvider?: string;
  authMode: "firebase" | "dev-bypass";
}

export type AuthErrorCode =
  | "AUTH_REQUIRED"
  | "AUTH_EXPIRED"
  | "AUTH_INVALID"
  | "GOOGLE_SIGNIN_REQUIRED"
  | "BETA_ACCESS_REQUIRED";

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly status: number;

  constructor(code: AuthErrorCode, message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

interface JwkKey extends JsonWebKey {
  kid: string;
}

let cachedJwks: { keys: JwkKey[]; expiresAt: number } | null = null;

function base64UrlToUint8Array(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function decodeJwtPart<T>(part: string): T {
  const bytes = base64UrlToUint8Array(part);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

async function fetchFirebaseJwks(
  doFetch: typeof fetch = fetch,
): Promise<JwkKey[]> {
  if (cachedJwks && Date.now() < cachedJwks.expiresAt) {
    return cachedJwks.keys;
  }
  const res = await doFetch(FIREBASE_JWKS_URL);
  if (!res.ok) {
    throw new AuthError(
      "AUTH_INVALID",
      "Could not fetch Firebase signing keys.",
    );
  }
  const cacheControl = res.headers.get("cache-control") ?? "";
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const ttlSec = maxAgeMatch ? Math.min(3600, Number(maxAgeMatch[1])) : 300;
  const body = (await res.json()) as { keys?: JwkKey[] };
  const keys = body.keys ?? [];
  cachedJwks = { keys, expiresAt: Date.now() + ttlSec * 1000 };
  return keys;
}

export async function verifyFirebaseIdToken(
  token: string,
  projectId: string,
  deps: { fetch?: typeof fetch; nowSec?: number } = {},
): Promise<VerifiedUser> {
  if (!projectId) {
    throw new AuthError(
      "AUTH_INVALID",
      "Server Firebase project ID is not configured.",
    );
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new AuthError("AUTH_INVALID", "Malformed authentication token.");
  }

  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    email?: string;
    email_verified?: boolean;
    exp?: number;
    iat?: number;
    firebase?: {
      sign_in_provider?: string;
    };
  };
  try {
    header = decodeJwtPart(parts[0]);
    payload = decodeJwtPart(parts[1]);
  } catch {
    throw new AuthError("AUTH_INVALID", "Unreadable authentication token.");
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw new AuthError("AUTH_INVALID", "Unsupported token signing algorithm.");
  }

  const nowSec = deps.nowSec ?? Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    throw new AuthError(
      "AUTH_EXPIRED",
      "Your sign-in session has expired. Please sign in with Google again to continue.",
    );
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new AuthError("AUTH_INVALID", "Invalid token issue time.");
  }
  if (payload.aud !== projectId) {
    throw new AuthError("AUTH_INVALID", "Token audience mismatch.");
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new AuthError("AUTH_INVALID", "Token issuer mismatch.");
  }
  if (!payload.sub || typeof payload.sub !== "string") {
    throw new AuthError("AUTH_INVALID", "Token subject missing.");
  }

  const keys = await fetchFirebaseJwks(deps.fetch);
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    throw new AuthError("AUTH_INVALID", "Unknown token signing key.");
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = base64UrlToUint8Array(parts[2]);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signature as BufferSource,
    signingInput,
  );
  if (!valid) {
    throw new AuthError("AUTH_INVALID", "Invalid token signature.");
  }

  const signInProvider =
    typeof payload.firebase?.sign_in_provider === "string"
      ? payload.firebase.sign_in_provider
      : undefined;

  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email.toLowerCase() : undefined,
    emailVerified: Boolean(payload.email_verified),
    signInProvider,
    authMode: "firebase",
  };
}

export function enforceGoogleSignInProvider(
  user: VerifiedUser,
  env: {
    REQUIRE_GOOGLE_PROVIDER?: string;
  },
): void {
  if (env.REQUIRE_GOOGLE_PROVIDER === "false") return;
  if (user.signInProvider === "google.com") return;

  throw new AuthError(
    "GOOGLE_SIGNIN_REQUIRED",
    "AI speaking practice is available for Google-signed-in learners. You can still continue with Type instead or Skip speaking.",
    403,
  );
}

export function enforceBetaAllowlist(
  user: VerifiedUser,
  env: {
    REQUIRE_BETA_ALLOWLIST?: string;
    BETA_TESTER_EMAILS?: string;
    BETA_TESTER_UIDS?: string;
  },
): void {
  if (env.REQUIRE_BETA_ALLOWLIST !== "true") return;

  const allowedUids = new Set(
    (env.BETA_TESTER_UIDS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const allowedEmails = new Set(
    (env.BETA_TESTER_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );

  if (allowedUids.has(user.uid)) return;
  if (user.email && user.emailVerified && allowedEmails.has(user.email)) return;

  throw new AuthError(
    "BETA_ACCESS_REQUIRED",
    "This speaking preview is currently restricted to authorized LearnMalayLah beta testers.",
    403,
  );
}

export function isAuthorizedBetaTester(
  user: VerifiedUser,
  env: {
    BETA_TESTER_EMAILS?: string;
    BETA_TESTER_UIDS?: string;
  },
): boolean {
  const allowedUids = new Set(
    (env.BETA_TESTER_UIDS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  if (allowedUids.has(user.uid)) return true;

  const allowedEmails = new Set(
    (env.BETA_TESTER_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  if (user.email && user.emailVerified && allowedEmails.has(user.email)) {
    return true;
  }
  return false;
}

export function resolveUserSpeakingTier(
  user: VerifiedUser,
  env: {
    OWNER_ADMIN_UIDS?: string;
    BETA_TESTER_EMAILS?: string;
    BETA_TESTER_UIDS?: string;
  },
): "owner" | "beta" | "public" {
  if (isAuthorizedOwnerUid(user.uid, env)) return "owner";
  if (isAuthorizedBetaTester(user, env)) return "beta";
  return "public";
}

export function isAuthorizedOwnerUid(
  uid: string | undefined,
  env: { OWNER_ADMIN_UIDS?: string },
): boolean {
  if (!uid) return false;
  const allowed = (env.OWNER_ADMIN_UIDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.includes(uid);
}

export function verifyInternalServiceKey(
  request: Request,
  env: { SPEAKING_INTERNAL_KEY?: string },
): boolean {
  const expected = (env.SPEAKING_INTERNAL_KEY ?? "").trim();
  if (!expected) return false;
  const supplied = (request.headers.get("x-speaking-internal-key") ?? "").trim();
  if (supplied.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ supplied.charCodeAt(i);
  }
  return diff === 0;
}

export async function authenticateRequest(
  request: Request,
  env: {
    AUTH_MODE?: string;
    FIREBASE_PROJECT_ID?: string;
    ALLOW_DEV_BYPASS?: string;
    REQUIRE_GOOGLE_PROVIDER?: string;
    REQUIRE_BETA_ALLOWLIST?: string;
    BETA_TESTER_EMAILS?: string;
    BETA_TESTER_UIDS?: string;
  },
  deps: { fetch?: typeof fetch; nowSec?: number } = {},
): Promise<VerifiedUser> {
  const authHeader = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());

  if (
    env.AUTH_MODE === "dev-bypass" &&
    env.ALLOW_DEV_BYPASS === "true" &&
    !match
  ) {
    const devUid = request.headers.get("x-dev-user-id")?.trim() || "dev-local";
    const devProvider =
      request.headers.get("x-dev-auth-provider")?.trim() || "google.com";
    const devUser: VerifiedUser = {
      uid: devUid,
      signInProvider: devProvider,
      authMode: "dev-bypass",
    };
    enforceGoogleSignInProvider(devUser, env);
    return devUser;
  }

  if (!match) {
    throw new AuthError(
      "AUTH_REQUIRED",
      "Sign in with Google to use AI speaking practice. Guests can continue with Type instead or Skip speaking.",
      401,
    );
  }

  const user = await verifyFirebaseIdToken(
    match[1],
    env.FIREBASE_PROJECT_ID ?? "",
    deps,
  );
  enforceGoogleSignInProvider(user, env);
  enforceBetaAllowlist(user, env);
  return user;
}
