/**
 * Minimal Cloudflare Workers + D1 type declarations so `worker/` typechecks cleanly
 * without requiring heavy Node-only runtime dependencies.
 */

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta?: {
    changes?: number;
    duration?: number;
  };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

export interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  DB?: D1Database;
  ASSETS?: AssetsFetcher;
  ENVIRONMENT?: string;
  FIREBASE_PROJECT_ID?: string;
  ALLOWED_ORIGIN?: string;
  MAX_REQUESTS_PER_MINUTE?: string;
  /** Comma-separated Firebase UIDs authorized for /api/admin/* (set via Wrangler secret only) */
  OWNER_ADMIN_UIDS?: string;
  /**
   * Must be explicitly set to "true" ONLY after cryptographic provider Server-Side Verification
   * (SSV) for rewarded ads is implemented and deployed. Prevents live activation of forgeable
   * client-asserted rewarded ad claims.
   */
  REWARDED_AD_SSV_ENABLED?: string;
  /** Free Cloudflare Service Binding to learnmalaylah-speaking-lab-api */
  SPEAKING_API?: AssetsFetcher;
  /** Shared internal secret for Service Binding calls to speaking-api (Wrangler secret only) */
  SPEAKING_INTERNAL_KEY?: string;
}

export interface VerifiedAuthUser {
  uid: string;
  provider: 'google' | 'email' | 'dev';
  emailVerified: boolean;
}

export type TokenVerifier = (
  token: string,
  env: WorkerEnv,
) => Promise<VerifiedAuthUser | null>;
