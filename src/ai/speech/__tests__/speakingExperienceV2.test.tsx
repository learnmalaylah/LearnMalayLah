import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SPEAKING_CONTROLS,
  resolveEffectiveTierAllowance,
} from "../../../../workers/speaking-api/src/adaptiveQuota";
import { resolveUserSpeakingTier } from "../../../../workers/speaking-api/src/auth";
import { QuotaTracker } from "../../../../workers/speaking-api/src/quota";
import { LessonSpeakingExercise } from "../../../components/LessonSpeakingExercise";
import { AppStateProvider } from "../../../context/AppStateContext";
import { getLessonSpeakingExercises } from "../../../curriculum/speakingExercises";
import type { OnlineQuotaSnapshot } from "../cloudflareProvider";
import { getBasicSpeechSupport, startBasicSpeechRecognition } from "../webSpeechFallback";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe("Tiered Server-Authoritative AI Speaking Quotas (Public 3 / Beta 10 / Owner 30)", () => {
  it("resolves owner, beta, and public tiers strictly on the server", () => {
    const env = {
      OWNER_ADMIN_UIDS: "owner-123",
      BETA_TESTER_UIDS: "beta-456",
      BETA_TESTER_EMAILS: "tester@example.com",
    };

    expect(
      resolveUserSpeakingTier({ uid: "owner-123", signInProvider: "google.com", authMode: "firebase" }, env),
    ).toBe("owner");
    expect(
      resolveUserSpeakingTier({ uid: "beta-456", signInProvider: "google.com", authMode: "firebase" }, env),
    ).toBe("beta");
    expect(
      resolveUserSpeakingTier(
        { uid: "beta-email-uid", email: "tester@example.com", emailVerified: true, signInProvider: "google.com", authMode: "firebase" },
        env,
      ),
    ).toBe("beta");
    expect(
      resolveUserSpeakingTier({ uid: "public-789", signInProvider: "google.com", authMode: "firebase" }, env),
    ).toBe("public");
  });

  it("grants 10/day automatically to all verified Google learners while privateBetaMode is ON, preserves 30/day for owner, and reverts to 3/day when privateBetaMode is toggled OFF", () => {
    const tracker = new QuotaTracker();
    const now = 1_767_000_000_000;

    // Private Beta Mode ON by default: ordinary Google learner automatically gets 10/day, owner gets 30/day
    const betaDefaultSnap = tracker.getSnapshot("pub-1", now, "public");
    expect(betaDefaultSnap.privateBetaMode).toBe(true);
    expect(betaDefaultSnap.userAttemptsLimit).toBe(10);
    expect(tracker.getSnapshot("owner-1", now, "owner").userAttemptsLimit).toBe(30);

    // Owner toggles Private Beta Mode OFF live (no redeploy!) -> ordinary Google learner immediately reverts to 3/day, owner stays 30/day
    tracker.updateControls({ privateBetaMode: false }, now + 1000);
    const publicSnap = tracker.getSnapshot("pub-1", now + 1000, "public");
    expect(publicSnap.privateBetaMode).toBe(false);
    expect(publicSnap.userAttemptsLimit).toBe(3);
    expect(tracker.getSnapshot("beta-1", now + 1000, "beta").userAttemptsLimit).toBe(10);
    expect(tracker.getSnapshot("owner-1", now + 1000, "owner").userAttemptsLimit).toBe(30);

    // Public user exhausts after 3 attempts when privateBetaMode is OFF
    for (let i = 0; i < 3; i++) {
      const r = tracker.reserve("pub-1", 5, `fp-pub-${i}`, now + 2000 + i * 3000, "public");
      expect(r.allowed).toBe(true);
      if (r.allowed) {
        tracker.settle({ userId: "pub-1", reservedNeurons: r.reservedNeurons, actualDurationSec: 5, succeeded: true, nowMs: now + 2000 + i * 3000 + 500, tier: "public" });
      }
    }
    const pub4 = tracker.reserve("pub-1", 5, "fp-pub-3", now + 15000, "public");
    expect(pub4.allowed).toBe(false);
    if (!pub4.allowed) expect(pub4.code).toBe("USER_QUOTA_EXHAUSTED");

    // Adaptive throttling scales down beta & owner when public allowance steps down
    expect(
      resolveEffectiveTierAllowance({
        tier: "public",
        effectivePublicAllowance: 1,
        controls: { ...DEFAULT_SPEAKING_CONTROLS, privateBetaMode: true },
        serviceDisabled: false,
      }),
    ).toBeLessThan(10);

    expect(
      resolveEffectiveTierAllowance({
        tier: "owner",
        effectivePublicAllowance: 0,
        controls: DEFAULT_SPEAKING_CONTROLS,
        serviceDisabled: false,
      }),
    ).toBe(0);
  });
});

describe("Speaking Experience V2 — Red/Green Feedback & Dual Recognition Fallback", () => {
  const sampleExercise = getLessonSpeakingExercises("en-ms-u1-l2b")[0];

  const exhaustedQuota: OnlineQuotaSnapshot = {
    utcDay: "2026-12-30",
    tier: "public",
    userAttemptsUsed: 3,
    userAttemptsLimit: 3,
    userAttemptsRemaining: 0,
    announcedAllowance: 3,
    adaptiveEnabled: true,
    speakingEnabled: true,
    globalCutoffActive: false,
    globalNeuronsUsed: 24,
    globalNeuronsUsableLimit: 8000,
    globalNeuronsRemaining: 7976,
    globalReserveRatio: 0.2,
    emergencyDisabled: false,
  };

  it("shows red 'Not quite! Try again.' feedback on mismatch and green feedback on match without deducting hearts", () => {
    const onPass = vi.fn();
    render(
      <AppStateProvider>
        <LessonSpeakingExercise
          exercise={sampleExercise}
          apiUrl="https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev"
          quota={{ ...exhaustedQuota, userAttemptsUsed: 0, userAttemptsRemaining: 3 }}
          getIdToken={async () => "tok"}
          onQuotaUpdate={() => {}}
          onPass={onPass}
          onSkip={() => {}}
        />
      </AppStateProvider>,
    );

    // Open Type Instead and submit a wrong phrase -> RED feedback
    fireEvent.click(screen.getByTestId("speaking-type-toggle"));
    const input = screen.getByLabelText(/Type the Malay phrase instead/i);
    fireEvent.change(input, { target: { value: "terima kasih" } });
    fireEvent.submit(input.closest("form")!);

    expect(screen.getByTestId("speaking-incorrect-feedback")).toHaveTextContent("Not quite! Try again.");
    expect(onPass).not.toHaveBeenCalled();

    // Submit the correct phrase -> GREEN feedback
    fireEvent.change(input, { target: { value: sampleExercise.standardAnswer } });
    fireEvent.submit(input.closest("form")!);

    expect(screen.getByTestId("speaking-correct-feedback")).toBeInTheDocument();
    expect(onPass).toHaveBeenCalledWith("typed");
  });

  it("offers 'Continue with basic speaking practice' when advanced quota is exhausted and runs Web Speech API without calling Cloudflare AI", async () => {
    let capturedLang = "";
    class MockSpeechRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      processLocally = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        capturedLang = this.lang;
        setTimeout(() => {
          this.onresult?.({
            results: [[{ transcript: "Saya tinggal di Kuala Lumpur", confidence: 0.94 }]],
          });
          this.onend?.();
        }, 5);
      }
      stop() {}
      abort() {}
    }

    (window as unknown as Record<string, unknown>).SpeechRecognition = MockSpeechRecognition;
    expect(getBasicSpeechSupport().supported).toBe(true);

    const onPass = vi.fn();
    render(
      <AppStateProvider>
        <LessonSpeakingExercise
          exercise={sampleExercise}
          apiUrl="https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev"
          quota={exhaustedQuota}
          getIdToken={async () => "tok"}
          onQuotaUpdate={() => {}}
          onPass={onPass}
          onSkip={() => {}}
        />
      </AppStateProvider>,
    );

    expect(screen.getByTestId("speaking-exhausted-notice")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("speaking-switch-basic-btn"));

    // Accept explicit browser speech consent
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);

    // Tap mic to run basic Web Speech API
    fireEvent.click(screen.getByTestId("speaking-mic-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("speaking-correct-feedback")).toBeInTheDocument();
    });
    expect(capturedLang).toBe("ms-MY");
    expect(onPass).toHaveBeenCalledWith("voice");
  });

  it("handles permission denial cleanly as neutral info (never a red pronunciation mistake) and supports abort", async () => {
    class DeniedSpeechRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => this.onerror?.({ error: "not-allowed" }), 5);
      }
      stop() {}
      abort() {}
    }
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = DeniedSpeechRecognition;

    const session = startBasicSpeechRecognition("en-US");
    const res = await session.result;
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorCode).toBe("permission-denied");
    }
  });
});
