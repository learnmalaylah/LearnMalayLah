import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LessonSpeakingExercise } from "../../../components/LessonSpeakingExercise";
import { AppStateProvider } from "../../../context/AppStateContext";
import {
  getLessonSpeakingExercises,
  LESSON_SPEAKING_EXERCISES,
} from "../../../curriculum/speakingExercises";
import { PrivacyPage } from "../../../pages/PrivacyPage";

describe("curated Unit 1-20 speaking exercises", () => {
  it("contains 2 complete multi-word ms-MY phrases per selected lesson with REVIEW_REQUIRED", () => {
    const lessonIds = Object.keys(LESSON_SPEAKING_EXERCISES);
    expect(lessonIds).toEqual([
      "en-ms-u1-l2b",
      "ms-en-u1-l3",
      "en-ms-u1-l4",
      "en-ms-u2-l8",
      "en-ms-u2-l10",
      "en-ms-u3-l12",
      "en-ms-u3-l14",
      "en-ms-u4-l4",
      "en-ms-u5-l4",
      "en-ms-u6-l4",
      "en-ms-u7-l4",
      "en-ms-u8-l4",
      "en-ms-u9-l4",
      "en-ms-u10-l4",
      "en-ms-u11-l8",
      "en-ms-u12-l8",
      "en-ms-u13-l8",
      "en-ms-u14-l8",
      "en-ms-u15-l8",
      "en-ms-u16-l8",
      "en-ms-u17-l8",
      "en-ms-u18-l8",
      "en-ms-u19-l8",
      "en-ms-u20-l8",
    ]);

    for (const lid of lessonIds) {
      const items = getLessonSpeakingExercises(lid);
      const expectedLang = lid.startsWith("ms-en-") ? "en-US" : "ms-MY";
      expect(items).toHaveLength(2);
      for (const ex of items) {
        expect(ex.type).toBe("speaking");
        expect(ex.reviewStatus).toBe("REVIEW_REQUIRED");
        expect(ex.audioLang).toBe(expectedLang);
        expect(ex.audioId).toBeTruthy();
        expect(ex.standardAnswer.trim().split(/\s+/).length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("LessonSpeakingExercise safeguards", () => {
  const sampleExercise = getLessonSpeakingExercises("en-ms-u1-l4")[0];

  it("prevents duplicate speaking XP on retries and awards zero XP on skip", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onSkip = vi.fn();

    render(
      <AppStateProvider>
        <LessonSpeakingExercise
          exercise={sampleExercise}
          apiUrl="https://worker.example"
          quota={{
            utcDay: "2026-12-30",
            userAttemptsUsed: 2,
            userAttemptsLimit: 2,
            userAttemptsRemaining: 0,
            globalNeuronsUsed: 40,
            globalNeuronsUsableLimit: 8000,
            globalNeuronsRemaining: 7960,
            globalReserveRatio: 0.2,
            emergencyDisabled: false,
          }}
          getIdToken={async () => "fake-token"}
          onQuotaUpdate={vi.fn()}
          onPass={onPass}
          onSkip={onSkip}
        />
      </AppStateProvider>,
    );

    // Exhausted daily quota shows exact friendly notice without blocking
    expect(
      screen.getByTestId("speaking-exhausted-notice"),
    ).toHaveTextContent(
      "You've used your speaking practice for today. You can still continue learning!",
    );
    expect(screen.getByTestId("speaking-attempts-remaining")).toHaveTextContent(
      "0 of 2 speaking attempts left today",
    );

    // Switch to typed fallback and pass
    await user.click(screen.getByRole("button", { name: /type instead/i }));
    const input = screen.getByLabelText(/type the malay phrase/i);
    await user.type(input, "Tidak, terima kasih.");
    await user.click(screen.getByRole("button", { name: /^check$/i }));
    expect(onPass).toHaveBeenCalledTimes(1);
    expect(onPass).toHaveBeenCalledWith("typed");

    // Retrying and checking again must NOT trigger duplicate XP credit
    await user.click(screen.getByRole("button", { name: /try again/i }));
    await user.click(screen.getByRole("button", { name: /^check$/i }));
    expect(onPass).toHaveBeenCalledTimes(1);

    // Skip advances cleanly
    await user.click(screen.getByRole("button", { name: /skip speaking/i }));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it("never calls onPass when skipped without answering", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onSkip = vi.fn();

    render(
      <AppStateProvider>
        <LessonSpeakingExercise
          exercise={sampleExercise}
          apiUrl="https://worker.example"
          quota={null}
          getIdToken={async () => "fake-token"}
          onQuotaUpdate={vi.fn()}
          onPass={onPass}
          onSkip={onSkip}
        />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole("button", { name: /skip speaking/i }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onPass).not.toHaveBeenCalled();
  });
});

describe("PrivacyPage voice-processing disclosures", () => {
  it("discloses Cloudflare Workers AI zero-retention voice processing and optional skip/typed fallback", () => {
    render(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/optional speaking practice/i)).toBeInTheDocument();
    expect(screen.getByText(/zero data retention/i)).toBeInTheDocument();
    expect(screen.getByText(/never stores raw voice recordings/i)).toBeInTheDocument();
  });
});
