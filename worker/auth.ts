import type { VerifiedAuthUser, WorkerEnv } from './types';

/**
 * Verifies Firebase Authentication ID tokens (RS256 JWTs) on Cloudflare Workers
 * using standard Web Crypto (`crypto.subtle`) and Google's official JWKS endpoint.
 *
 * Zero Node-only dependencies; works natively on Cloudflare Workers Free Tier.
 */

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

interface JsonWebKeyWithKid extends JsonWebKey {
  kid?: string;
}

interface CachedJwks {
  keys: JsonWebKeyWithKid[];
  expiresAt: number;
}

let cachedJwks: CachedJwks | null = null;

function base64UrlToUint8Array(segment: string): Uint8Array {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtPart<T>(segment: string): T | null {
  try {
    const bytes = base64UrlToUint8Array(segment);
    const text = new TextDecoder().decode(bytes);
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function fetchGoogleJwks(nowMs: number): Promise<JsonWebKeyWithKid[]> {
  if (cachedJwks && cachedJwks.expiresAt > nowMs) {
    return cachedJwks.keys;
  }
  const response = await fetch(GOOGLE_JWKS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase JWKS (${response.status})`);
  }
  const data = (await response.json()) as { keys?: JsonWebKeyWithKid[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  // Cache for 1 hour in Worker isolate memory
  cachedJwks = {
    keys,
    expiresAt: nowMs + 60 * 60 * 1000,
  };
  return keys;
}

export async function verifyFirebaseIdToken(
  token: string,
  env: WorkerEnv,
  nowMs: number = Date.now(),
): Promise<VerifiedAuthUser | null> {
  const projectId = (env.FIREBASE_PROJECT_ID ?? '').trim();
  if (!projectId) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerSeg, payloadSeg, sigSeg] = parts;

  const header = decodeJwtPart<{ alg?: string; kid?: string }>(headerSeg);
  const payload = decodeJwtPart<{
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email_verified?: boolean;
    firebase?: { sign_in_provider?: string };
  }>(payloadSeg);

  if (!header || !payload) return null;
  if (header.alg !== 'RS256' || !header.kid) return null;

  const expectedIss = `https://securetoken.google.com/${projectId}`;
  const nowSec = Math.floor(nowMs / 1000);
  if (payload.iss !== expectedIss) return null;
  if (payload.aud !== projectId) return null;
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

  try {
    const keys = await fetchGoogleJwks(nowMs);
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );

    const signingInput = new TextEncoder().encode(`${headerSeg}.${payloadSeg}`);
    const signature = base64UrlToUint8Array(sigSeg);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signature.buffer as ArrayBuffer,
      signingInput,
    );
    if (!valid) return null;

    const rawProvider = payload.firebase?.sign_in_provider ?? 'password';
    const provider: VerifiedAuthUser['provider'] =
      rawProvider === 'google.com' ? 'google' : 'email';

    return {
      uid: payload.sub,
      provider,
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}
