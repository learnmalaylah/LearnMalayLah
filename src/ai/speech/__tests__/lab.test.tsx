import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppStateProvider } from "../../../context/AppStateContext";
import SpeakingLabPage from "../../../pages/SpeakingLabPage";
import { encodeWavPcm16, rmsLevel } from "../audio";
import { createLocalEndpointProvider, createMockProvider } from "../providers";
import { getSpeakingPhrases } from "../phrases";

describe("audio helpers", () => {
  it("encodes a valid 16-bit mono WAV header", async () => {
    const wav = encodeWavPcm16(new Float32Array([0, 0.5, -0.5, 1]), 16000);
    const view = new DataView(await wav.arrayBuffer());
    const tag = (o: number) =>
      String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(o + i)));
    expect(tag(0)).toBe("RIFF");
    expect(tag(8)).toBe("WAVE");
    expect(view.getUint32(24, true)).toBe(16000);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(40, true)).toBe(8);
    expect(wav.size).toBe(44 + 8);
  });

  it("measures RMS level", () => {
    expect(rmsLevel(new Float32Array(100))).toBe(0);
    expect(rmsLevel(new Float32Array(100).fill(0.5))).toBeCloseTo(0.5);
  });
});

describe("providers", () => {
  it("discloses that a localhost endpoint stays on the device, a remote one does not", () => {
    expect(
      createLocalEndpointProvider("http://127.0.0.1:8765").sendsAudioOffDevice,
    ).toBe(false);
    expect(
      createLocalEndpointProvider("https://asr.example.com")
        .sendsAudioOffDevice,
    ).toBe(true);
  });

  it("mock provider returns fixed text", async () => {
    const r = await createMockProvider("selamat pagi").transcribe(
      { samples: new Float32Array(1), sampleRate: 16000, durationSec: 0 },
      "ms",
    );
    expect(r.text).toBe("selamat pagi");
  });
});

describe("speaking phrases come from the curriculum", () => {
  it("returns short unique ms-MY phrases with audio ids", () => {
    const phrases = getSpeakingPhrases();
    expect(phrases.length).toBeGreaterThan(5);
    expect(new Set(phrases.map((p) => p.expected.toLowerCase())).size).toBe(
      phrases.length,
    );
    expect(
      phrases.every((p) => p.audioId && p.expected.split(/\s+/).length <= 6),
    ).toBe(true);
  });
});

describe("SpeakingLabPage", () => {
  it("is clearly experimental, requires consent, and supports model switching and skipping", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MemoryRouter>
          <SpeakingLabPage />
        </MemoryRouter>
      </AppStateProvider>,
    );
    expect(screen.getByText(/not a pronunciation score/i)).toBeInTheDocument();
    const record = screen.getByRole("button", { name: /^record$/i });
    expect(record).toBeDisabled();

    // Default engine is the on-device model. jsdom has no Web Worker / Cache API, so it must degrade
    // gracefully with a clear message instead of crashing, and recording must stay disabled.
    const engineSelect = screen.getByLabelText(
      /recognition model/i,
    ) as HTMLSelectElement;
    expect(engineSelect.value).toBe("device");
    expect(
      await screen.findByTestId("on-device-unsupported"),
    ).toHaveTextContent(/not available in this browser/i);
    expect(screen.getByText(/57\.1 MB/)).toBeInTheDocument();

    // The development server models remain selectable.
    await user.selectOptions(engineSelect, "small");
    expect(engineSelect.value).toBe("small");

    // Skip advances to the next curriculum phrase
    const phraseSelect = screen.getByLabelText(
      /^phrase$/i,
    ) as HTMLSelectElement;
    expect(phraseSelect.value).toBe("0");
    await user.click(
      screen.getByRole("button", { name: /skip to next phrase/i }),
    );
    expect(phraseSelect.value).toBe("1");

    await user.click(
      screen.getByRole("checkbox", { name: /sent to the address below/i }),
    );
    // jsdom has no MediaRecorder, so recording stays unavailable but the file fallback unlocks.
    expect(
      screen.getByRole("button", { name: /use an audio file/i }),
    ).toBeEnabled();
  });
});
