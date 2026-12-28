/**
 * Restricted-beta speaking access hook that reuses LearnMalayLah's existing Firebase Auth
 * (Google Sign-In or Email/Password — zero separate Speaking Lab login required).
 *
 * Server-side authorization:
 *  - Verifies access by calling `GET ${SPEAKING_API_URL}/quota` with the signed-in user's
 *    Firebase ID token. The Worker checks its secret `BETA_TESTER_EMAILS` / `BETA_TESTER_UIDS`
 *    allowlist (so no personal emails are ever hardcoded or committed to GitHub).
 *  - Returns `authorized: false` for guests, signed-out users, non-allowlisted accounts,
 *    or offline sessions, seamlessly preserving normal learning without speaking exercises.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useOptionalAuth } from "../../context/AuthContext";
import { getCurrentAuthIdToken } from "../../engine/auth";
import { SPEAKING_API_URL, SPEAKING_LESSONS_ENABLED } from "../flags";
import {
  createCloudflareSpeechClient,
  type OnlineQuotaSnapshot,
} from "./cloudflareProvider";

export interface SpeakingBetaAccess {
  /** True only when build flag is enabled AND the signed-in user is authorized by the Worker allowlist. */
  authorized: boolean;
  /** True while checking `/quota` after sign-in. */
  checking: boolean;
  /** Current daily quota snapshot (10/user/day, 8,000 Neurons/day global). */
  quota: OnlineQuotaSnapshot | null;
  /** Configured isolated Cloudflare Worker URL. */
  apiUrl: string;
  /** Update cached quota snapshot after a speaking attempt. */
  setQuota: (q: OnlineQuotaSnapshot | null) => void;
  /** Re-fetch quota from the Worker. */
  refreshQuota: () => Promise<void>;
  /** Obtain a fresh Firebase ID token from the main app's Auth session. */
  getIdToken: () => Promise<string | null>;
}

export function useSpeakingBetaAccess(): SpeakingBetaAccess {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(false);
  const [quota, setQuota] = useState<OnlineQuotaSnapshot | null>(null);

  const client = useMemo(
    () =>
      SPEAKING_API_URL
        ? createCloudflareSpeechClient({
            baseUrl: SPEAKING_API_URL,
            getAuthToken: getCurrentAuthIdToken,
          })
        : null,
    [],
  );

  const refreshQuota = useCallback(async () => {
    if (!SPEAKING_LESSONS_ENABLED || !client || !user) {
      setAuthorized(false);
      setQuota(null);
      setChecking(false);
      return;
    }

    setChecking(true);
    try {
      const q = await client.fetchQuota();
      setQuota(q);
      setAuthorized(true);
    } catch {
      setAuthorized(false);
      setQuota(null);
    } finally {
      setChecking(false);
    }
  }, [client, user]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!SPEAKING_LESSONS_ENABLED || !client || !user) {
        if (active) {
          setAuthorized(false);
          setQuota(null);
          setChecking(false);
        }
        return;
      }
      try {
        const q = await client.fetchQuota();
        if (active) {
          setQuota(q);
          setAuthorized(true);
        }
      } catch {
        if (active) {
          setAuthorized(false);
          setQuota(null);
        }
      } finally {
        if (active) setChecking(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [client, user]);

  return {
    authorized,
    checking,
    quota,
    apiUrl: SPEAKING_API_URL,
    setQuota,
    refreshQuota,
    getIdToken: getCurrentAuthIdToken,
  };
}
