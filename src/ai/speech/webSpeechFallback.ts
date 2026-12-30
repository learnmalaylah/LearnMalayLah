/**
 * Basic Browser Speech Recognition Fallback (Web Speech API).
 *
 * Used ONLY after a learner's advanced Cloudflare Whisper AI quota is exhausted
 * (or for side-by-side comparison in Speaking Lab).
 *
 * Strict Guardrails:
 *  - NEVER calls the Cloudflare AI inference endpoint or consumes advanced AI quota.
 *  - Uses exact requested language: Malay (`ms-MY`) or English (`en-US`). Never secretly
 *    substitutes another language or paid API.
 *  - Prefers on-device recognition when supported (`processLocally = true` if available).
 *  - Requires explicit user consent before activating browser-provided recognition (since
 *    some browsers route audio to their own vendor speech service).
 *  - Cleanly aborts and releases the microphone on stop, cancel, unmount, or backgrounding.
 *  - Never guarantees offline availability or unlimited browser recognition.
 */

export type BasicSpeechLang = "ms-MY" | "en-US";

export type BasicSpeechErrorCode =
  | "unsupported"
  | "permission-denied"
  | "no-speech"
  | "network"
  | "language-unsupported"
  | "aborted"
  | "unknown";

export interface BasicSpeechSupportInfo {
  supported: boolean;
  implementation: "SpeechRecognition" | "webkitSpeechRecognition" | "none";
  /** True only when the browser exposes the `processLocally` hint (still not guaranteed offline). */
  supportsLocalPreferenceHint: boolean;
}

export type BasicSpeechResult =
  | {
      ok: true;
      transcript: string;
      confidence: number | null;
      lang: BasicSpeechLang;
      usedLocalHint: boolean;
    }
  | {
      ok: false;
      errorCode: BasicSpeechErrorCode;
      message: string;
    };

export interface BasicSpeechSession {
  stop: () => void;
  abort: () => void;
  result: Promise<BasicSpeechResult>;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<
    ArrayLike<{
      transcript?: string;
      confidence?: number;
    }>
  >;
}

interface BrowserSpeechRecognitionErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): {
  ctor: SpeechRecognitionCtor | null;
  implementation: BasicSpeechSupportInfo["implementation"];
} {
  if (typeof window === "undefined") {
    return { ctor: null, implementation: "none" };
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  if (typeof win.SpeechRecognition === "function") {
    return { ctor: win.SpeechRecognition, implementation: "SpeechRecognition" };
  }
  if (typeof win.webkitSpeechRecognition === "function") {
    return { ctor: win.webkitSpeechRecognition, implementation: "webkitSpeechRecognition" };
  }
  return { ctor: null, implementation: "none" };
}

export function getBasicSpeechSupport(): BasicSpeechSupportInfo {
  const { ctor, implementation } = getSpeechRecognitionCtor();
  if (!ctor) {
    return {
      supported: false,
      implementation: "none",
      supportsLocalPreferenceHint: false,
    };
  }
  const supportsLocalPreferenceHint =
    "processLocally" in ctor.prototype;
  return {
    supported: true,
    implementation,
    supportsLocalPreferenceHint,
  };
}

function mapRecognitionError(rawCode: string | undefined, lang: BasicSpeechLang): {
  errorCode: BasicSpeechErrorCode;
  message: string;
} {
  switch (rawCode) {
    case "not-allowed":
    case "service-not-allowed":
      return {
        errorCode: "permission-denied",
        message:
          "Microphone or speech recognition permission was denied. You can allow access in browser settings, type your answer, or skip.",
      };
    case "no-speech":
    case "audio-capture":
      return {
        errorCode: "no-speech",
        message:
          "No speech was heard. Move closer to the microphone and try again, or type your answer.",
      };
    case "language-not-supported":
      return {
        errorCode: "language-unsupported",
        message: `Your browser does not support basic speech recognition for ${lang}. You can type your answer or skip with no penalty.`,
      };
    case "network":
      return {
        errorCode: "network",
        message:
          "Browser speech recognition could not reach its service. Check your connection, type your answer, or skip.",
      };
    case "aborted":
      return {
        errorCode: "aborted",
        message: "Listening stopped.",
      };
    default:
      return {
        errorCode: "unknown",
        message:
          "Could not recognize speech right now. Try again, type your answer, or skip with no penalty.",
      };
  }
}

/**
 * Starts a single-utterance basic Web Speech API recognition session for `ms-MY` or `en-US`.
 * Automatically aborts and releases the microphone if the page is backgrounded or timeout elapses.
 */
export function startBasicSpeechRecognition(
  lang: BasicSpeechLang,
  options?: { maxDurationMs?: number },
): BasicSpeechSession {
  const { ctor } = getSpeechRecognitionCtor();
  if (!ctor) {
    return {
      stop: () => {},
      abort: () => {},
      result: Promise.resolve({
        ok: false,
        errorCode: "unsupported",
        message:
          "Basic browser speech recognition is not supported on this browser. You can type your answer or skip freely.",
      }),
    };
  }

  const maxDurationMs = Math.min(10_000, Math.max(2_000, options?.maxDurationMs ?? 8_000));
  let recognition: BrowserSpeechRecognition | null = null;
  let settled = false;
  let timerId: number | null = null;
  let latestTranscript = "";
  let latestConfidence: number | null = null;
  let usedLocalHint = false;
  let resolvePromise!: (res: BasicSpeechResult) => void;

  const result = new Promise<BasicSpeechResult>((resolve) => {
    resolvePromise = resolve;
  });

  const cleanup = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibility);
    }
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
    }
  };

  const finish = (res: BasicSpeechResult) => {
    if (settled) return;
    settled = true;
    cleanup();
    resolvePromise(res);
  };

  const abort = () => {
    try {
      recognition?.abort();
    } catch {
      // ignore
    }
    finish({
      ok: false,
      errorCode: "aborted",
      message: "Listening stopped.",
    });
  };

  const stop = () => {
    try {
      recognition?.stop();
    } catch {
      // ignore
    }
  };

  const onVisibility = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      abort();
    }
  };

  try {
    recognition = new ctor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    // Prefer on-device recognition when browser supports it (still never guaranteed offline)
    if ("processLocally" in recognition) {
      try {
        recognition.processLocally = true;
        usedLocalHint = true;
      } catch {
        usedLocalHint = false;
      }
    }

    recognition.onresult = (event) => {
      const first = event.results?.[0]?.[0];
      if (first && typeof first.transcript === "string") {
        latestTranscript = first.transcript.trim();
        latestConfidence =
          typeof first.confidence === "number" && Number.isFinite(first.confidence)
            ? first.confidence
            : null;
      }
    };

    recognition.onerror = (event) => {
      const mapped = mapRecognitionError(event.error, lang);
      finish({ ok: false, ...mapped });
    };

    recognition.onend = () => {
      if (settled) return;
      if (latestTranscript.length > 0) {
        finish({
          ok: true,
          transcript: latestTranscript,
          confidence: latestConfidence,
          lang,
          usedLocalHint,
        });
      } else {
        finish({
          ok: false,
          errorCode: "no-speech",
          message:
            "No speech was heard. Move closer to the microphone and try again, or type your answer.",
        });
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
    }

    timerId = window.setTimeout(() => {
      stop();
    }, maxDurationMs);

    recognition.start();
  } catch {
    finish({
      ok: false,
      errorCode: "unknown",
      message:
        "Could not start browser speech recognition. You can type your answer or skip with no penalty.",
    });
  }

  return { stop, abort, result };
}
