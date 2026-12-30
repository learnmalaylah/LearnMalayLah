/**
 * Adaptive free-tier AI speaking access hook for Google-authenticated learners.
 *
 * Deterministic placement & security rules:
 *  - Guests (`!user`) and non-Google providers (`user.mode !== "google"`) remain excluded.
 *  - For eligible Google-authenticated learners when `SPEAKING_LESSONS_ENABLED` is true,
 *    `authorized` is synchronously `true` immediately so lessons ALWAYS include speaking
 *    exercises deterministically without waiting on async `/quota` fetches.
 *  - Even when daily quota is exhausted (`remaining === 0`), offline, or `/quota` fails,
 *    speaking exercises remain visible with "Type instead" and "Skip speaking" fallbacks.
 *  - Server-side `GET ${SPEAKING_API_URL}/quota` and `POST /transcribe` still independently
 *    verify Firebase RS256 JWT + `firebase.sign_in_provider === "google.com"`, enforce the
 *    adaptive 0–2 daily attempt ceiling, and protect the 8,000-Neuron global cap.
 *  - Exposes safe non-PII `diagnostics` for the owner-only diagnostic panel (never raw tokens).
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

export interface SpeakingDiagnosticsSnapshot {
  buildSpeakingEnabled: boolean;
  apiUrl: string;
  isAuthenticated: boolean;
  authMode: string;
  isGoogleUser: boolean;
  runtimeEnabled: boolean | null;
  runtimeEmergencyDisabled: boolean | null;
  runtimeMaxUserAttemptsPerDay: number | null;
  runtimeGlobalNeuronBudget: number | null;
  quotaStatus: "idle" | "checking" | "ready" | "exhausted" | "offline" | "error" | "paused";
  lastErrorCode: string | null;
}

export interface SpeakingBetaAccess {
  /** Synchronously true for eligible Google learners unless explicitly paused/disabled by runtime or server auth rejection. */
  authorized: boolean;
  /** True while checking `/quota` after sign-in or account switch. */
  checking: boolean;
  /** True when the browser is offline or cannot reach `/quota` (typed/skip fallbacks remain available). */
  offline: boolean;
  /** Current server-authoritative daily quota snapshot (default 2/user/day, adaptive 0–2, 8,000 Neurons/day cap). */
  quota: OnlineQuotaSnapshot | null;
  /** Configured isolated Cloudflare Worker URL. */
  apiUrl: string;
  /** Safe non-PII diagnostic state for owner-only inspection. */
  diagnostics: SpeakingDiagnosticsSnapshot;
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
  const authMode = user?.mode ?? "guest";
  const isGoogleUser = authMode === "google";
  const baseEligible = Boolean(SPEAKING_LESSONS_ENABLED && userUid && isGoogleUser);

  const [accessState, setAccessState] = useState<{
    uid: string | null;
    serverBlocked: boolean;
    checking: boolean;
    offline: boolean;
    quota: OnlineQuotaSnapshot | null;
    runtimeEnabled: boolean | null;
    runtimeEmergencyDisabled: boolean | null;
    runtimeMaxUserAttemptsPerDay: number | null;
    runtimeGlobalNeuronBudget: number | null;
    lastErrorCode: string | null;
  }>({
    uid: null,
    serverBlocked: false,
    checking: false,
    offline: false,
    quota: null,
    runtimeEnabled: null,
    runtimeEmergencyDisabled: null,
    runtimeMaxUserAttemptsPerDay: null,
    runtimeGlobalNeuronBudget: null,
    lastErrorCode: null,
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

  const loadQuotaForUser = useCallback(async () => {
    const runtimeCfg = await fetchPublicRuntimeConfig().catch(() => null);
    const runtimeEnabled = runtimeCfg ? runtimeCfg.aiSpeaking.enabled : null;
    const runtimeEmergencyDisabled = runtimeCfg
      ? runtimeCfg.aiSpeaking.emergencyDisable
      : null;
    const runtimeMaxUserAttemptsPerDay = runtimeCfg
      ? runtimeCfg.aiSpeaking.maxUserAttemptsPerDay
      : null;
    const runtimeGlobalNeuronBudget = runtimeCfg
      ? runtimeCfg.aiSpeaking.globalDailyNeuronBudget
      : null;

    if (!SPEAKING_LESSONS_ENABLED || !client || !userUid || !isGoogleUser) {
      return {
        serverBlocked: true,
        offline: false,
        quota: null as OnlineQuotaSnapshot | null,
        runtimeEnabled,
        runtimeEmergencyDisabled,
        runtimeMaxUserAttemptsPerDay,
        runtimeGlobalNeuronBudget,
        lastErrorCode: !isGoogleUser ? "GOOGLE_SIGNIN_REQUIRED" : null,
      };
    }

    if (runtimeEnabled === false || runtimeEmergencyDisabled === true) {
      return {
        serverBlocked: true,
        offline: false,
        quota: null as OnlineQuotaSnapshot | null,
        runtimeEnabled,
        runtimeEmergencyDisabled,
        runtimeMaxUserAttemptsPerDay,
        runtimeGlobalNeuronBudget,
        lastErrorCode: "RUNTIME_DISABLED",
      };
    }

    const browserOffline =
      typeof navigator !== "undefined" && navigator.onLine === false;
    if (browserOffline) {
      return {
        serverBlocked: false,
        offline: true,
        quota: null as OnlineQuotaSnapshot | null,
        runtimeEnabled,
        runtimeEmergencyDisabled,
        runtimeMaxUserAttemptsPerDay,
        runtimeGlobalNeuronBudget,
        lastErrorCode: "OFFLINE",
      };
    }

    try {
      const q = await client.fetchQuota();
      if (q.emergencyDisabled || q.speakingEnabled === false) {
        return {
          serverBlocked: true,
          offline: false,
          quota: q,
          runtimeEnabled,
          runtimeEmergencyDisabled,
          runtimeMaxUserAttemptsPerDay,
          runtimeGlobalNeuronBudget,
          lastErrorCode: "SERVICE_PAUSED",
        };
      }
      return {
        serverBlocked: false,
        offline: false,
        quota: q,
        runtimeEnabled,
        runtimeEmergencyDisabled,
        runtimeMaxUserAttemptsPerDay,
        runtimeGlobalNeuronBudget,
        lastErrorCode: null,
      };
    } catch (err) {
      if (err instanceof OnlineSpeechError) {
        // Strictly block only explicit provider/allowlist rejection; keep visible on token-refresh/network/quota errors with Type/Skip fallback
        const hardReject =
          err.code === "GOOGLE_SIGNIN_REQUIRED" ||
          err.code === "BETA_ACCESS_REQUIRED";
        return {
          serverBlocked: hardReject,
          offline: err.code === "NETWORK_ERROR" || err.status === 0,
          quota: err.quota ?? null,
          runtimeEnabled,
          runtimeEmergencyDisabled,
          runtimeMaxUserAttemptsPerDay,
          runtimeGlobalNeuronBudget,
          lastErrorCode: err.code,
        };
      }
      return {
        serverBlocked: false,
        offline: true,
        quota: null as OnlineQuotaSnapshot | null,
        runtimeEnabled,
        runtimeEmergencyDisabled,
        runtimeMaxUserAttemptsPerDay,
        runtimeGlobalNeuronBudget,
        lastErrorCode: "NETWORK_ERROR",
      };
    }
  }, [client, isGoogleUser, userUid]);

  const setQuota = useCallback(
    (nextQuota: OnlineQuotaSnapshot | null) => {
      setAccessState((prev) => ({ ...prev, uid: userUid, quota: nextQuota }));
    },
    [userUid],
  );

  const refreshQuota = useCallback(async () => {
    setAccessState((prev) => ({ ...prev, uid: userUid, checking: true }));
    const result = await loadQuotaForUser();
    setAccessState({
      uid: userUid,
      serverBlocked: result.serverBlocked,
      checking: false,
      offline: result.offline,
      quota: result.quota,
      runtimeEnabled: result.runtimeEnabled,
      runtimeEmergencyDisabled: result.runtimeEmergencyDisabled,
      runtimeMaxUserAttemptsPerDay: result.runtimeMaxUserAttemptsPerDay,
      runtimeGlobalNeuronBudget: result.runtimeGlobalNeuronBudget,
      lastErrorCode: result.lastErrorCode,
    });
  }, [loadQuotaForUser, userUid]);

  useEffect(() => {
    let active = true;
    void loadQuotaForUser().then((result) => {
      if (!active) return;
      setAccessState({
        uid: userUid,
        serverBlocked: result.serverBlocked,
        checking: false,
        offline: result.offline,
        quota: result.quota,
        runtimeEnabled: result.runtimeEnabled,
        runtimeEmergencyDisabled: result.runtimeEmergencyDisabled,
        runtimeMaxUserAttemptsPerDay: result.runtimeMaxUserAttemptsPerDay,
        runtimeGlobalNeuronBudget: result.runtimeGlobalNeuronBudget,
        lastErrorCode: result.lastErrorCode,
      });
    });

    return () => {
      active = false;
    };
  }, [loadQuotaForUser, userUid]);

  const matchesActiveUser = accessState.uid === userUid;
  const checking = matchesActiveUser ? accessState.checking : baseEligible;
  const offline = matchesActiveUser ? accessState.offline : false;
  const quota = matchesActiveUser ? accessState.quota : null;
  const serverBlocked = matchesActiveUser ? accessState.serverBlocked : false;

  // Deterministic synchronous eligibility for Google learners (never waits for /quota to resolve!)
  const authorized = baseEligible && !serverBlocked;

  const quotaStatus: SpeakingDiagnosticsSnapshot["quotaStatus"] =
    !baseEligible
      ? "idle"
      : serverBlocked
        ? "paused"
        : checking
          ? "checking"
          : offline
            ? "offline"
            : quota
              ? quota.userAttemptsRemaining <= 0 || quota.globalCutoffActive
                ? "exhausted"
                : "ready"
              : matchesActiveUser && accessState.lastErrorCode
                ? "error"
                : "idle";

  const diagnostics: SpeakingDiagnosticsSnapshot = {
    buildSpeakingEnabled: SPEAKING_LESSONS_ENABLED,
    apiUrl: SPEAKING_API_URL,
    isAuthenticated: Boolean(userUid),
    authMode,
    isGoogleUser,
    runtimeEnabled: matchesActiveUser ? accessState.runtimeEnabled : null,
    runtimeEmergencyDisabled: matchesActiveUser ? accessState.runtimeEmergencyDisabled : null,
    runtimeMaxUserAttemptsPerDay: matchesActiveUser
      ? accessState.runtimeMaxUserAttemptsPerDay
      : null,
    runtimeGlobalNeuronBudget: matchesActiveUser ? accessState.runtimeGlobalNeuronBudget : null,
    quotaStatus,
    lastErrorCode: matchesActiveUser ? accessState.lastErrorCode : null,
  };

  return {
    authorized,
    checking,
    offline,
    quota,
    apiUrl: SPEAKING_API_URL,
    diagnostics,
    setQuota,
    refreshQuota,
    getIdToken: getCurrentAuthIdToken,
  };
}
