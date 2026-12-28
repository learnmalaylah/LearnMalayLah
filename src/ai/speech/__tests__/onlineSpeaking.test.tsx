import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SpeakingExerciseCard } from "../../../components/SpeakingExerciseCard";
import { AppStateProvider } from "../../../context/AppStateContext";
import SpeakingLabPage from "../../../pages/SpeakingLabPage";
import { pickBestRecordingMimeType } from "../audio";
import {
  calculateDailyCapacity,
  maxFreeTierDailyUsers,
} from "../capacityCalculator";
import {
  createCloudflareSpeechClient,
  OnlineSpeechError,
} from "../cloudflareProvider";

describe("mobile recording codec selection", () => {
  it("prefers WebM/Opus on Chromium/Android and MP4/AAC on iOS Safari", () => {
    const chromeMime = pickBestRecordingMimeType(
      (m) => m === "audio/webm;codecs=opus" || m === "audio/webm",
    );
    expect(chromeMime).toBe("audio/webm;codecs=opus");

    const iosMime = pickBestRecordingMimeType(
      (m) => m === "audio/mp4;codecs=mp4a.40.2" || m === "audio/mp4",
    );
    expect(iosMime).toBe("audio/mp4;codecs=mp4a.40.2");
  });
});

describe("Cloudflare online speech client", () => {
  it("sends cache: no-store and handles quota exhaustion with typed fallback", async () => {
    const fakeFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: "USER_QUOTA_EXHAUSTED",
          message: "Daily quota reached",
          fallback: "typed",
        }),
        { status: 429, headers: { "Content-Type": "application/json" } },
      ),
    );
    const client = createCloudflareSpeechClient({
      baseUrl: "https://worker.example",
      getAuthToken: () => "fake-jwt",
      fetchImpl: fakeFetch,
    });

    await expect(
      client.transcribeBlob(new Blob([new Uint8Array(600)], { type: "audio/webm" }), "ms"),
    ).rejects.toMatchObject({
      code: "USER_QUOTA_EXHAUSTED",
      fallback: "typed",
    });

    const [, init] = fakeFetch.mock.calls[0];
    expect(init?.cache).toBe("no-store");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer fake-jwt");
  });

  it("maps network failure to OnlineSpeechError with typed fallback", async () => {
    const fakeFetch = vi.fn<typeof fetch>().mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const client = createCloudflareSpeechClient({
      baseUrl: "https://worker.example",
      fetchImpl: fakeFetch,
    });
    await expect(
      client.transcribeBlob(new Blob([new Uint8Array(600)], { type: "audio/webm" }), "ms"),
    ).rejects.toBeInstanceOf(OnlineSpeechError);
  });
});

describe("free-tier capacity and scaling cost calculator", () => {
  it("computes conservative and proportional capacity accurately", () => {
    // 10 attempts/user * 5s/clip = 50s/user/day => 38.86 Neurons/user/day => 8000/38.86 = 205 users
    expect(
      maxFreeTierDailyUsers({
        attemptsPerUserPerDay: 10,
        avgClipSeconds: 5,
        billingModel: "proportional",
      }),
    ).toBe(205);

    // 100 daily users fits comfortably inside free tier with 20% reserve
    const c100 = calculateDailyCapacity({
      dailyUsers: 100,
      attemptsPerUserPerDay: 10,
      avgClipSeconds: 5,
      billingModel: "proportional",
    });
    expect(c100.fitsFreeTierWithReserve).toBe(true);
    expect(c100.cloudflareMonthlyUsd).toBe(0);
    expect(c100.azureS0MonthlyUsd).toBeGreaterThan(35);

    // 10,000 daily users scales predictably
    const c10k = calculateDailyCapacity({
      dailyUsers: 10_000,
      attemptsPerUserPerDay: 10,
      avgClipSeconds: 5,
      billingModel: "proportional",
    });
    expect(c10k.fitsRawFreeTier).toBe(false);
    expect(c10k.cloudflareMonthlyUsd).toBeGreaterThan(100);
    expect(c10k.azureS0MonthlyUsd).toBeGreaterThan(c10k.cloudflareMonthlyUsd * 25);
  });
});

describe("SpeakingExerciseCard (reusable lesson component)", () => {
  it("supports typed fallback and optional skip without punishing the learner", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const onSkip = vi.fn();
    render(
      <AppStateProvider>
        <SpeakingExerciseCard
          prompt={{
            id: "ex-1",
            variant: "complete-phrase",
            expected: "Terima kasih",
            promptTemplate: "Terima ___",
            meaning: "Thank you",
            audioId: "terima-kasih",
          }}
          optional
          onComplete={onComplete}
          onSkip={onSkip}
        />
      </AppStateProvider>,
    );

    expect(screen.getByText(/complete the phrase aloud/i)).toBeInTheDocument();
    expect(screen.getByText(/optional practice/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /type instead/i }));
    await user.type(screen.getByLabelText(/type the malaysian malay phrase/i), "Terima kasih");
    await user.click(screen.getByRole("button", { name: /^check$/i }));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ mode: "typed" }),
    );

    await user.click(screen.getByRole("button", { name: /skip speaking/i }));
    expect(onSkip).toHaveBeenCalled();
  });
});

describe("SpeakingLabPage V3 multi-mode flow", () => {
  it("supports Cloudflare Online, Azure research mode, and Typed fallback", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MemoryRouter>
          <SpeakingLabPage />
        </MemoryRouter>
      </AppStateProvider>,
    );

    const engineSelect = screen.getByLabelText(/recognition model/i) as HTMLSelectElement;

    await user.selectOptions(engineSelect, "cloudflare");
    expect(screen.getByTestId("cloudflare-panel")).toBeInTheDocument();
    expect(screen.getByTestId("beta-signin-form")).toBeInTheDocument();
    expect(screen.queryByLabelText(/api key/i)).not.toBeInTheDocument();

    await user.selectOptions(engineSelect, "azure");
    expect(screen.getByTestId("azure-research-panel")).toBeInTheDocument();

    await user.selectOptions(engineSelect, "typed");
    const input = screen.getByLabelText(/malaysian malay phrase/i);
    await user.type(input, "Selamat pagi");
    await user.click(screen.getByRole("button", { name: /check typed answer/i }));
    expect(screen.getByText(/typed answer check/i)).toBeInTheDocument();
  });
});

describe("Firebase beta auth REST helper", () => {
  it("signs in, checks emailVerified, and supports resending verification email", async () => {
    const { signInBetaTester, resendVerificationEmail } = await import(
      "../firebaseAuth"
    );
    const fakeFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            idToken: "id-1",
            refreshToken: "ref-1",
            email: "tester@example.com",
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ users: [{ emailVerified: false }] }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

    const session = await signInBetaTester("tester@example.com", "secret", {
      apiKey: "test-key",
      fetchImpl: fakeFetch,
    });
    expect(session.email).toBe("tester@example.com");
    expect(session.emailVerified).toBe(false);

    await expect(
      resendVerificationEmail(session.idToken, {
        apiKey: "test-key",
        fetchImpl: fakeFetch,
      }),
    ).resolves.toBeUndefined();
    expect(fakeFetch).toHaveBeenCalledTimes(3);
  });
});
