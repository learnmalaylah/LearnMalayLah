/**
 * Adaptive free-tier AI speaking access hook for Google-authenticated learners.
 *
 * Access & security rules:
 *  - Guests (`!user`) and non-Google providers (`user.mode !== "google"`) remain excluded.
 *  - Server-side `GET ${SPEAKING_API_URL}/quota` independently verifies the Firebase RS256 JWT
 *    AND `firebase.sign_in_provider === "google.com"`.
 *  - Immediately clears cached quota on sign-out or account switch (`user.uid` change) so
 *    device/account switching always reflects the active Firebase UID's server-authoritative quota.
 *  - Respects owner runtime controls (`enabled`, `emergencyDisable`) and offline state cleanly:
 *    offline Google learners still see speaking exercises with instant Type instead / Skip fallbacks.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useOptionalAuth } from "../../context/AuthContext";
import { getCurrentAuthIdToken } from "../../engine/auth";
import { fetchPublicRuntimeConfig } from "../../engine/platformApi";
import { SPEAKING_API_URL, SPEAKING_LESSONS_ENABLED } from "../flags";
import {
  createCloudflareSpeechClient,
  OnlineSpeechError,
  type OnlineQuotaSnapshot,
} from "./cloudflareProvider";

export interface SpeakingBetaAccess {
  /** True when the active learner is Google-authenticated and eligible for speaking exercises. */
  authorized: boolean;
  /** True while checking `/quota` after sign-in or account switch. */
  checking: boolean;
  /** True when the browser is offline or cannot reach `/quota` (typed/skip fallbacks remain available). */
  offline: boolean;
  /** Current server-authoritative daily quota snapshot (default 2/user/day, adaptive 0–2, 8,000 Neurons/day cap). */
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
  const userUid = user?.uid ?? null;
  const isGoogleUser = user?.mode === "google";

  const [accessState, setAccessState] = useState<{
    uid: string | null;
    authorized: boolean;
    checking: boolean;
    offline: boolean;
    quota: OnlineQuotaSnapshot | null;
  }>({
    uid: null,
    authorized: false,
    checking: false,
    offline: false,
    quota: null,
  });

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

  const loadQuotaForUser = useCallback(async (): Promise<{
    authorized: boolean;
    offline: boolean;
    quota: OnlineQuotaSnapshot | null;
  }> => {
    if (!SPEAKING_LESSONS_ENABLED || !client || !userUid || !isGoogleUser) {
      return { authorized: false, offline: false, quota: null };
    }

    // Respect owner runtime config (enabled / emergencyDisable) when reachable
    const runtimeCfg = await fetchPublicRuntimeConfig().catch(() => null);
    if (
      runtimeCfg &&
      (!runtimeCfg.aiSpeaking.enabled || runtimeCfg.aiSpeaking.emergencyDisable)
    ) {
      return { authorized: false, offline: false, quota: null };
    }

    const browserOffline =
      typeof navigator !== "undefined" && navigator.onLine === false;
    if (browserOffline) {
      return { authorized: true, offline: true, quota: null };
    }

    try {
      const q = await client.fetchQuota();
      if (q.emergencyDisabled || q.speakingEnabled === false) {
        return { authorized: false, offline: false, quota: q };
      }
      return { authorized: true, offline: false, quota: q };
    } catch (err) {
      if (err instanceof OnlineSpeechError) {
        // Strictly honor server-side rejection of guests, non-Google providers, or invalid tokens
        if (
          err.code === "AUTH_REQUIRED" ||
          err.code === "AUTH_EXPIRED" ||
          err.code === "AUTH_INVALID" ||
          err.code === "GOOGLE_SIGNIN_REQUIRED" ||
          err.code === "BETA_ACCESS_REQUIRED"
        ) {
          return { authorized: false, offline: false, quota: null };
        }
        // If quota tracking is unavailable or network failed, keep lesson exercises accessible via Type/Skip
        return {
          authorized: true,
          offline: err.code === "NETWORK_ERROR" || err.status === 0,
          quota: err.quota ?? null,
        };
      }
      // Network error while offline: keep speaking exercise available with typed/skip fallbacks
      return { authorized: true, offline: true, quota: null };
    }
  }, [client, isGoogleUser, userUid]);

  const setQuota = useCallback(
    (nextQuota: OnlineQuotaSnapshot | null) => {
      setAccessState((prev) => ({ ...prev, uid: userUid, quota: nextQuota }));
    },
    [userUid],
  );

  const refreshQuota = useCallback(async () => {
    if (!SPEAKING_LESSONS_ENABLED || !client || !userUid || !isGoogleUser) {
      setAccessState({
        uid: userUid,
        authorized: false,
        checking: false,
        offline: false,
        quota: null,
      });
      return;
    }

    setAccessState((prev) => ({ ...prev, uid: userUid, checking: true }));
    const result = await loadQuotaForUser();
    setAccessState({
      uid: userUid,
      authorized: result.authorized,
      checking: false,
      offline: result.offline,
      quota: result.quota,
    });
  }, [client, isGoogleUser, loadQuotaForUser, userUid]);

  useEffect(() => {
    let active = true;
    if (!SPEAKING_LESSONS_ENABLED || !client || !userUid || !isGoogleUser) {
      return () => {
        active = false;
      };
    }

    void loadQuotaForUser().then((result) => {
      if (!active) return;
      setAccessState({
        uid: userUid,
        authorized: result.authorized,
        checking: false,
        offline: result.offline,
        quota: result.quota,
      });
    });

    return () => {
      active = false;
    };
  }, [client, isGoogleUser, loadQuotaForUser, userUid]);

  const matchesActiveGoogleUser =
    Boolean(userUid) && isGoogleUser && accessState.uid === userUid;

  return {
    authorized: matchesActiveGoogleUser ? accessState.authorized : false,
    checking: matchesActiveGoogleUser ? accessState.checking : Boolean(userUid && isGoogleUser),
    offline: matchesActiveGoogleUser ? accessState.offline : false,
    quota: matchesActiveGoogleUser ? accessState.quota : null,
    apiUrl: SPEAKING_API_URL,
    setQuota,
    refreshQuota,
    getIdToken: getCurrentAuthIdToken,
  };
}
