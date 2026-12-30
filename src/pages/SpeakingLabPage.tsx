import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Cloud,
  Download,
  Equal,
  Keyboard,
  Loader2,
  Minus,
  Mic,
  Plus,
  Square,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Link } from "react-router-dom";
import { AudioButton } from "../components/AudioButton";
import { RimauMascot } from "../components/RimauMascot";
import {
  AudioTooLongError,
  decodeAudioBlob,
  isRecordingSupported,
  MAX_AUDIO_SECONDS,
  MAX_ONLINE_RECORDING_SECONDS,
  MAX_RECORDING_SECONDS,
  rmsLevel,
  startCompressedRecording,
  startRecording,
  type CompressedRecordingSession,
  type PcmAudio,
  type RecordingSession,
} from "../ai/speech/audio";
import {
  createCloudflareSpeechClient,
  OnlineSpeechError,
  type OnlineQuotaSnapshot,
} from "../ai/speech/cloudflareProvider";
import {
  refreshBetaSession,
  resendVerificationEmail,
  signInBetaTester,
  type BetaAuthSession,
} from "../ai/speech/firebaseAuth";
import {
  compareSpokenToExpected,
  type AlignedWord,
  type SpeakingComparison,
} from "../ai/speech/compare";
import { getSpeakingPhrases } from "../ai/speech/phrases";
import {
  checkServerHealth,
  createLocalEndpointProvider,
  type ServerHealth,
} from "../ai/speech/providers";
import {
  formatMB,
  getAssetSpecs,
  MODEL_REPO,
  MODEL_REVISION,
  totalDownloadBytes,
} from "../ai/speech/onDevice/assets";
import { RecogniserMemoryError } from "../ai/speech/onDevice/provider";
import { useOnDeviceModel } from "../ai/speech/onDevice/useOnDeviceModel";
import "./SpeakingLabPage.css";

type Phase = "idle" | "recording" | "processing" | "done" | "error";

const DEFAULT_CLOUDFLARE_URL =
  (import.meta.env.VITE_SPEAKING_API_URL as string | undefined)?.trim() ?? "";

/**
 * Speaking Lab V3 recognition modes:
 *  1. Cloudflare Whisper Large V3 Turbo — Online (lightweight compressed upload, zero WASM)
 *  2. Tiny Malaysian STT — Experimental Offline (on-device WASM, 57.1 MB opt-in)
 *  3. Azure Pronunciation Assessment — Optional (research/unconfigured, genuine phoneme/word assessment)
 *  4. Typed-answer fallback — Always available (zero quota, zero network, zero mic)
 *  5. Dev-server Malaysian Whisper Base / Small v3 (local development only)
 */
const ENGINES = [
  {
    id: "cloudflare",
    label: "Cloudflare Whisper Large V3 Turbo — Online",
    endpoint: DEFAULT_CLOUDFLARE_URL,
  },
  {
    id: "device",
    label: "On this device — Tiny Malaysian STT (offline, experimental)",
    endpoint: "",
  },
  {
    id: "azure",
    label: "Azure Pronunciation Assessment — Optional (not configured)",
    endpoint: "",
  },
  {
    id: "typed",
    label: "Typed-answer fallback (no microphone needed)",
    endpoint: "",
  },
  {
    id: "base",
    label: "Malaysian Whisper Base — faster (dev server)",
    endpoint: "/asr/base",
  },
  {
    id: "small",
    label: "Malaysian Whisper Small v3 — more accurate, slower (dev server)",
    endpoint: "/asr/small",
  },
] as const;

type EngineId = (typeof ENGINES)[number]["id"];
const QUIET_RMS = 0.004;

const STATUS_META: Record<
  AlignedWord["status"],
  { icon: typeof Check; label: string }
> = {
  match: { icon: Check, label: "heard correctly" },
  near: { icon: Equal, label: "close — spelled differently" },
  different: { icon: X, label: "heard something different" },
  missing: { icon: Minus, label: "not heard" },
  extra: { icon: Plus, label: "extra word" },
};

const VERDICT_COPY: Record<SpeakingComparison["verdict"], string> = {
  match: "Transcript matches the phrase",
  close: "Transcript is close to the phrase",
  mismatch: "Transcript differs from the phrase",
  "no-speech": "No speech detected",
};

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}
const useOnline = () =>
  useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

/** Devices that report <= 2 GB of RAM (Chromium only) may not manage the ~400 MB the offline recogniser needs. */
function lowMemoryDevice(): boolean {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof mem === "number" && mem <= 2;
}

export default function SpeakingLabPage() {
  const phrases = useMemo(() => getSpeakingPhrases(), []);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [engineId, setEngineId] = useState<EngineId>(
    DEFAULT_CLOUDFLARE_URL ? "cloudflare" : "device",
  );
  const [customEndpoint, setCustomEndpoint] = useState("");
  const [betaSession, setBetaSession] = useState<BetaAuthSession | null>(null);
  const [fbEmail, setFbEmail] = useState("");
  const [fbPassword, setFbPassword] = useState("");
  const [fbStatus, setFbStatus] = useState<string | null>(null);
  const [fbBusy, setFbBusy] = useState(false);
  const [quota, setQuota] = useState<OnlineQuotaSnapshot | null>(null);
  const [typedInput, setTypedInput] = useState("");
  const [suggestTyped, setSuggestTyped] = useState(false);

  const isCloudflare = engineId === "cloudflare";
  const onDevice = engineId === "device";
  const isAzure = engineId === "azure";
  const isTyped = engineId === "typed";
  const isDevServer = engineId === "base" || engineId === "small";

  const device = useOnDeviceModel();
  const endpoint =
    customEndpoint.trim() || ENGINES.find((e) => e.id === engineId)!.endpoint;
  const maxRecSeconds = isCloudflare
    ? MAX_ONLINE_RECORDING_SECONDS
    : MAX_RECORDING_SECONDS;

  const [consent, setConsent] = useState(false);
  const [health, setHealth] = useState<ServerHealth | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [comparison, setComparison] = useState<SpeakingComparison | null>(null);
  const [meta, setMeta] = useState<{
    ms: number;
    model?: string;
    seconds: number;
    quiet: boolean;
    loadMs?: number;
    uploadBytes?: number;
    audioFormat?: string;
  } | null>(null);
  const online = useOnline();
  const [elapsed, setElapsed] = useState(0);

  const pcmSessionRef = useRef<RecordingSession | null>(null);
  const compressedSessionRef = useRef<CompressedRecordingSession | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (phase !== "recording") return;
    const started = Date.now();
    const timer = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - started) / 1000)),
      250,
    );
    return () => window.clearInterval(timer);
  }, [phase]);

  // Leaving the page must stop any active microphone stream immediately.
  useEffect(
    () => () => {
      pcmSessionRef.current?.cancel();
      pcmSessionRef.current = null;
      compressedSessionRef.current?.cancel();
      compressedSessionRef.current = null;
    },
    [],
  );

  const phrase = phrases[phraseIdx];
  const supported = isRecordingSupported();

  const reset = () => {
    setTranscript(null);
    setComparison(null);
    setMeta(null);
    setError(null);
    setSuggestTyped(false);
    setPhase("idle");
  };

  const switchToTyped = () => {
    pcmSessionRef.current?.cancel();
    pcmSessionRef.current = null;
    compressedSessionRef.current?.cancel();
    compressedSessionRef.current = null;
    setEngineId("typed");
    setTypedInput("");
    reset();
  };

  const runCloudflarePipeline = async (
    blob: Blob,
    durationSec: number,
    quiet: boolean,
  ) => {
    if (!endpoint) {
      setError(
        "No Cloudflare Worker URL is configured yet. Enter a Worker URL under Set-up & privacy, or switch to offline or typed mode.",
      );
      setSuggestTyped(true);
      setPhase("error");
      return;
    }
    if (!online) {
      setError(
        "You are offline. Switch to Tiny Malaysian STT (offline) or type your answer instead.",
      );
      setSuggestTyped(true);
      setPhase("error");
      return;
    }

    setPhase("processing");
    try {
      const client = createCloudflareSpeechClient({
        baseUrl: endpoint,
        getAuthToken: () => betaSession?.idToken ?? null,
      });
      const res = await client.transcribeBlob(blob, "ms");
      if (res.quota) setQuota(res.quota);
      setTranscript(res.text);
      setComparison(
        compareSpokenToExpected(
          phrase.expected,
          res.text,
          phrase.acceptedVariants,
        ),
      );
      setMeta({
        ms: res.elapsedMs,
        model: res.model,
        seconds: res.durationSec || durationSec,
        quiet,
        uploadBytes: res.audioBytes,
        audioFormat: res.audioFormat,
      });
      setPhase("done");
    } catch (err) {
      if (err instanceof OnlineSpeechError) {
        if (err.quota) setQuota(err.quota);
        setError(err.message);
        setSuggestTyped(err.fallback === "typed");
      } else {
        setError(
          "Online speech recognition could not complete. Try again or switch to typed answer.",
        );
        setSuggestTyped(true);
      }
      setPhase("error");
    }
  };

  const runPcmPipeline = async (audio: PcmAudio) => {
    setPhase("processing");
    try {
      const provider = onDevice
        ? device.provider
        : createLocalEndpointProvider(endpoint);
      const res = await provider.transcribe(audio, "ms");
      const stats = onDevice ? device.provider.getStats() : null;
      setTranscript(res.text);
      setComparison(
        compareSpokenToExpected(
          phrase.expected,
          res.text,
          phrase.acceptedVariants,
        ),
      );
      setMeta({
        ms: res.elapsedMs,
        model: res.model,
        seconds: audio.durationSec,
        quiet: rmsLevel(audio.samples) < QUIET_RMS,
        loadMs: stats?.loadMs,
      });
      setPhase("done");
    } catch (err) {
      setError(
        err instanceof RecogniserMemoryError
          ? "This device ran out of memory while listening. Close other tabs or apps and tap Try again — or switch to typed answer."
          : err instanceof Error
            ? onDevice
              ? `The on-device recogniser could not run (${err.message}). Try a shorter recording, or delete and re-download the model.`
              : `Could not reach the speech recogniser (${err.message}). Is the recogniser server running?`
            : "Speech recognition failed.",
      );
      setSuggestTyped(true);
      setPhase("error");
    }
  };

  const handleStart = async () => {
    reset();
    try {
      if (isCloudflare) {
        // Lightweight compressed recording — NEVER loads WASM or ONNX Runtime.
        compressedSessionRef.current = await startCompressedRecording({
          maxSeconds: MAX_ONLINE_RECORDING_SECONDS,
          onAutoStop: () => void handleStop(),
        });
      } else {
        pcmSessionRef.current = await startRecording(() => void handleStop());
        // Warm up the on-device model only when actually using on-device mode.
        if (onDevice) void device.provider.warmUp().catch(() => undefined);
      }
      setElapsed(0);
      setPhase("recording");
    } catch {
      setError(
        "Microphone permission was not granted. You can still use an audio file or switch to typed answer.",
      );
      setSuggestTyped(true);
      setPhase("error");
    }
  };

  const handleStop = async () => {
    if (compressedSessionRef.current) {
      const session = compressedSessionRef.current;
      compressedSessionRef.current = null;
      try {
        const rec = await session.stop();
        if (rec.isEmpty) {
          setError(
            "The recording was empty. Tap Record, speak clearly, then tap Stop.",
          );
          setPhase("error");
          return;
        }
        if (rec.isSilent) {
          setError(
            "We could not hear any speech (the recording was silent). Move closer to your microphone and try again — nothing was uploaded.",
          );
          setPhase("error");
          return;
        }
        await runCloudflarePipeline(rec.blob, rec.durationSec, false);
      } catch {
        setError("We could not read that recording. Please try again.");
        setPhase("error");
      }
      return;
    }

    const session = pcmSessionRef.current;
    pcmSessionRef.current = null;
    if (!session) return;
    try {
      await runPcmPipeline(await session.stop());
    } catch {
      setError("We could not read that recording. Please try again.");
      setPhase("error");
    }
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    reset();
    try {
      if (isCloudflare) {
        await runCloudflarePipeline(file, 0, false);
      } else {
        await runPcmPipeline(await decodeAudioBlob(file));
      }
    } catch (err) {
      setError(
        err instanceof AudioTooLongError
          ? `That recording is longer than ${MAX_AUDIO_SECONDS} seconds. Please use a shorter clip.`
          : "That audio file could not be decoded by this browser.",
      );
      setPhase("error");
    }
  };

  const handleTypedSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned || !phrase) return;
    setTranscript(cleaned);
    setComparison(
      compareSpokenToExpected(phrase.expected, cleaned, phrase.acceptedVariants),
    );
    setMeta({
      ms: 0,
      model: "typed-fallback",
      seconds: 0,
      quiet: false,
    });
    setError(null);
    setPhase("done");
  };

  const busy = phase === "recording" || phase === "processing";
  const skip = () => {
    pcmSessionRef.current?.cancel();
    pcmSessionRef.current = null;
    compressedSessionRef.current?.cancel();
    compressedSessionRef.current = null;
    setPhraseIdx((i) => (i + 1) % phrases.length);
    setTypedInput("");
    reset();
  };

  const deviceReady = onDevice && device.state === "ready";
  const cloudflareReady = isCloudflare && Boolean(endpoint) && online;
  const needsSetup = onDevice
    ? device.state !== "ready"
    : isCloudflare
      ? !endpoint || !betaSession
      : isAzure;

  const canSpeak =
    !isTyped &&
    !isAzure &&
    consent &&
    supported &&
    !busy &&
    (onDevice
      ? device.state === "ready"
      : isCloudflare
        ? cloudflareReady
        : true);

  const canUseFile =
    !isTyped &&
    !isAzure &&
    consent &&
    !busy &&
    (onDevice
      ? device.state === "ready"
      : isCloudflare
        ? cloudflareReady
        : true);

  const matched = comparison
    ? comparison.alignment.filter(
        (w) => w.expected && (w.status === "match" || w.status === "near"),
      ).length
    : 0;
  const expectedCount = comparison
    ? comparison.alignment.filter((w) => w.expected).length
    : 0;

  const rimauMessage =
    phase === "recording"
      ? "Listening closely — speak naturally, no rush!"
      : phase === "processing"
        ? "Checking what was heard…"
        : comparison
          ? comparison.verdict === "match"
            ? "Mantap! Clear and right on target."
            : comparison.verdict === "close"
              ? "Hampir tepat! Almost there — try once more or skip ahead anytime."
              : "Good effort! Speaking out loud builds confidence. Replay the audio or type it if you like."
          : "Tap Hear it first, then try saying the phrase aloud — or type your answer anytime.";

  return (
    <main className="container-narrow speaking-lab">
      <Link to="/settings" className="btn btn-ghost btn-sm">
        <ArrowLeft size={16} aria-hidden="true" /> Back
      </Link>
      <h1>Speaking lab</h1>
      <p className="lab-banner" role="note">
        <AlertTriangle size={18} aria-hidden="true" />
        <span>
          <strong>Experimental.</strong> This compares what a speech-to-text
          model heard with the phrase you were asked to say. It is{" "}
          <strong>not a pronunciation score</strong>.
        </span>
      </p>

      <div className="lab-rimau">
        <RimauMascot size="xs" speech={rimauMessage} />
      </div>

      <div className="lab-flow">
        {phrase ? (
          <section
            className="card card-padded lab-section lab-say"
            aria-labelledby="lab-phrase"
            style={{ order: 1 }}
          >
            <p className="lab-step">
              Phrase {phraseIdx + 1} of {phrases.length}
            </p>
            <h2 id="lab-phrase" className="sr-only">
              Say this phrase
            </h2>
            <p className="lab-target" lang="ms-MY">
              {phrase.expected}
            </p>
            <p className="lab-meaning">{phrase.meaning}</p>
            <AudioButton
              audioId={phrase.audioId}
              text={phrase.expected}
              lang="ms-MY"
              showSlow
              label="Hear it"
            />
            <details className="lab-advanced">
              <summary>Choose a different phrase</summary>
              <label htmlFor="phrase-select" className="lab-label">
                Phrase
              </label>
              <select
                id="phrase-select"
                className="lab-input"
                value={phraseIdx}
                disabled={busy}
                onChange={(e) => {
                  setPhraseIdx(Number(e.target.value));
                  setTypedInput("");
                  reset();
                }}
              >
                {phrases.map((p, i) => (
                  <option key={p.id} value={i}>
                    {p.expected} — {p.meaning}
                  </option>
                ))}
              </select>
            </details>
          </section>
        ) : null}

        <section
          className="card card-padded lab-section lab-speak"
          aria-labelledby="lab-record"
          style={{ order: 2 }}
        >
          <h2 id="lab-record">
            {isTyped ? "Type your answer" : "Now you say it"}
          </h2>

          <p
            className={`lab-net ${online ? "online" : "offline"}`}
            role="status"
          >
            {online ? (
              <Wifi size={16} aria-hidden="true" />
            ) : (
              <WifiOff size={16} aria-hidden="true" />
            )}
            {online
              ? isCloudflare
                ? "Online — Cloudflare Whisper Large V3 Turbo (compressed upload, zero WASM)"
                : "Online"
              : isTyped
                ? "Offline — typed practice always works."
                : deviceReady
                  ? "Offline — your downloaded model still works."
                  : onDevice
                    ? "Offline — connect once to download the model, or switch to typed answer."
                    : "Offline — switch to offline mode or typed answer to keep practising."}
          </p>

          {isCloudflare && quota ? (
            <p className="lab-quota" data-testid="online-quota-pill">
              <Cloud size={15} aria-hidden="true" /> Daily online checks:{" "}
              <strong>
                {quota.userAttemptsRemaining} of {quota.userAttemptsLimit}
              </strong>{" "}
              remaining today (resets 00:00 UTC)
            </p>
          ) : null}

          {isTyped ? (
            <form className="lab-typed-form" onSubmit={handleTypedSubmit}>
              <label htmlFor="lab-typed-input" className="lab-label">
                Malay phrase
              </label>
              <div className="lab-row">
                <input
                  id="lab-typed-input"
                  type="text"
                  className="lab-input"
                  value={typedInput}
                  onChange={(e) => setTypedInput(e.target.value)}
                  placeholder="Type the phrase here…"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!typedInput.trim()}
                >
                  <Check size={16} aria-hidden="true" /> Check typed answer
                </button>
              </div>
              <div className="lab-row">
                <button type="button" className="btn btn-ghost" onClick={skip}>
                  Skip to next phrase
                </button>
              </div>
            </form>
          ) : isAzure ? (
            <div className="lab-azure-note" data-testid="azure-research-panel">
              <p className="lab-hint">
                <strong>Azure Pronunciation Assessment (Optional — Research):</strong>{" "}
                Unlike speech-to-text, Azure provides genuine scripted
                pronunciation scoring (accuracy, fluency, completeness, and
                word-level miscues) for Malaysian Malay (<code>ms-MY</code>).
                However, phoneme names, syllables, and prosody are{" "}
                <code>en-US</code> only, the F0 free tier is non-commercial
                evaluation only, and Standard S0 costs $1.00/hour. No Azure
                billing or credentials are active in this build.
              </p>
              <div className="lab-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEngineId("cloudflare");
                    reset();
                  }}
                >
                  Use Cloudflare Online
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={switchToTyped}
                >
                  <Keyboard size={16} aria-hidden="true" /> Type instead
                </button>
              </div>
            </div>
          ) : (
            <>
              <label className="lab-consent">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  {onDevice
                    ? `I agree to use my microphone (up to ${maxRecSeconds} seconds). The recording is processed on this device only, is not uploaded and is discarded after the result appears.`
                    : isCloudflare
                      ? `I agree to use my microphone (up to ${maxRecSeconds} seconds) and send a short compressed clip to LearnMalayLah's Cloudflare Worker for transcription via Cloudflare Workers AI (zero data retention, never stored or used for training).`
                      : `I agree that my voice recording (up to ${maxRecSeconds} seconds) is sent to the address below (the LearnMalayLah development recogniser) to be turned into text. LearnMalayLah does not save recordings; it is discarded after the result appears.`}
                </span>
              </label>

              <div className="lab-mic-wrap">
                {phase === "recording" ? (
                  <button
                    type="button"
                    className="lab-mic is-recording"
                    onClick={() => void handleStop()}
                  >
                    <Square size={30} aria-hidden="true" />
                    <span>Stop &amp; check</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`lab-mic ${phase === "processing" ? "is-busy" : ""}`}
                    disabled={!canSpeak}
                    onClick={() => void handleStart()}
                  >
                    {phase === "processing" ? (
                      <Loader2
                        size={30}
                        className="lab-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Mic size={30} aria-hidden="true" />
                    )}
                    <span>
                      {phase === "processing" ? "Listening…" : "Record"}
                    </span>
                  </button>
                )}
              </div>

              <p className="lab-live" role="status" aria-live="polite">
                {phase === "recording"
                  ? `Recording… ${elapsed}s of ${maxRecSeconds}s. Speak now, then tap Stop.`
                  : null}
                {phase === "processing"
                  ? onDevice && !device.provider.isLoaded()
                    ? "Loading the speech model on this device (a few seconds the first time), then listening to your recording…"
                    : isCloudflare
                      ? "Sending compressed clip to Cloudflare Workers AI…"
                      : "Listening to your recording…"
                  : null}
              </p>

              <div className="lab-row">
                {phase === "done" || phase === "error" ? (
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={reset}
                  >
                    Try again
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={phase === "processing"}
                  onClick={skip}
                >
                  Skip to next phrase
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={!canUseFile}
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={18} aria-hidden="true" /> Use an audio file
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={switchToTyped}
                >
                  <Keyboard size={16} aria-hidden="true" /> Type instead
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*"
                  hidden
                  aria-label="Choose an audio file to check"
                  onChange={(e) => void handleFile(e)}
                />
              </div>

              {!consent ? (
                <p className="lab-hint">
                  Tick the box above to turn on recording.
                </p>
              ) : null}
              {onDevice &&
              device.state !== "ready" &&
              device.state !== "unsupported" ? (
                <p className="lab-hint">
                  Set up on-device speaking first (a one-time download) — see
                  “Set-up &amp; privacy”, or choose another recogniser.
                </p>
              ) : null}
              {!supported ? (
                <p className="lab-hint">
                  This browser cannot record audio. Use an audio file or switch
                  to typed answer instead.
                </p>
              ) : null}
              {error ? (
                <div className="lab-error-box" role="alert">
                  <p className="lab-status bad">
                    <X size={16} aria-hidden="true" /> {error}
                  </p>
                  {suggestTyped ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={switchToTyped}
                    >
                      <Keyboard size={15} aria-hidden="true" /> Continue with
                      typed answer
                    </button>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </section>

        {comparison && transcript !== null ? (
          <section
            className="card card-padded lab-section lab-result"
            aria-labelledby="lab-result"
            aria-live="polite"
            style={{ order: 3 }}
          >
            <h2 id="lab-result">
              {isTyped ? "Typed answer check" : "What the recogniser heard"}
            </h2>
            <p className={`lab-verdict verdict-${comparison.verdict}`}>
              {comparison.verdict === "match" ? (
                <Check size={18} aria-hidden="true" />
              ) : (
                <AlertTriangle size={18} aria-hidden="true" />
              )}
              {VERDICT_COPY[comparison.verdict]}
              {expectedCount
                ? ` · ${matched} of ${expectedCount} words matched`
                : ""}
            </p>
            <p>
              <span className="lab-label">
                {isTyped ? "You typed" : "Written down as"}
              </span>
              <span className="lab-heard" lang="ms-MY">
                {transcript || "(nothing)"}
              </span>
            </p>
            {comparison.alignment.length ? (
              <ul className="lab-words" aria-label="Word by word comparison">
                {comparison.alignment.map((w, i) => {
                  const { icon: Icon, label } = STATUS_META[w.status];
                  return (
                    <li key={i} className={`lab-word word-${w.status}`}>
                      <span>
                        <Icon size={14} aria-hidden="true" />
                        <span lang="ms-MY">{w.expected ?? w.heard}</span>
                      </span>
                      <span className="lab-word-label">
                        {w.status === "different" || w.status === "near"
                          ? `${label}: “${w.heard}”`
                          : label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <ul className="lab-feedback">
              {comparison.feedback.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {!isTyped ? (
              <p className="lab-hint">
                This shows what the recogniser wrote down, not how good your
                pronunciation is. Background noise and quiet microphones also
                change the result.
              </p>
            ) : null}
            {meta && !isTyped ? (
              <p className="lab-meta">
                {meta.seconds.toFixed(1)}s of audio · recogniser took {meta.ms}{" "}
                ms · model {meta.model ?? "unknown"}
                {meta.uploadBytes
                  ? ` · uploaded ${(meta.uploadBytes / 1024).toFixed(1)} KB (${meta.audioFormat ?? "audio"})`
                  : ""}
                {meta.loadMs ? ` · model load ${meta.loadMs} ms` : ""}
                {meta.quiet ? " · the recording was very quiet" : ""}
              </p>
            ) : null}
          </section>
        ) : null}

        <section
          className="card card-padded lab-section"
          aria-labelledby="lab-privacy"
          style={{ order: needsSetup ? 0 : 4 }}
        >
          <h2 id="lab-privacy">Set-up &amp; privacy</h2>
          <label htmlFor="engine" className="lab-label">
            Recognition model
          </label>
          <div className="lab-row">
            <select
              id="engine"
              className="lab-input"
              value={engineId}
              disabled={busy}
              onChange={(e) => {
                setEngineId(e.target.value as EngineId);
                setHealth(null);
                reset();
              }}
            >
              {ENGINES.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
            {isCloudflare || isDevServer ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!endpoint}
                onClick={async () => {
                  if (isCloudflare) {
                    const c = createCloudflareSpeechClient({
                      baseUrl: endpoint,
                      getAuthToken: () => betaSession?.idToken ?? null,
                    });
                    const h = await c.checkHealth();
                    setHealth({
                      ok: h.ok,
                      model: h.model,
                      device: h.disabled
                        ? "paused by owner"
                        : "Cloudflare Workers AI",
                      error: h.error,
                    });
                  } else {
                    setHealth(await checkServerHealth(endpoint));
                  }
                }}
              >
                Check connection
              </button>
            ) : null}
          </div>

          {isCloudflare ? (
            <div className="lab-cloud-setup" data-testid="cloudflare-panel">
              <p className="lab-hint">
                Uses <code>@cf/openai/whisper-large-v3-turbo</code> via
                LearnMalayLah&apos;s isolated Cloudflare Worker. Sends a small
                compressed Opus/AAC clip (target 15–30 KB per 5 s, max 10 s),
                loads <strong>zero</strong> WASM or model weights on your phone,
                and enforces free-tier daily quotas (10 checks/user/day, 8,000
                Neurons/day global cap).
              </p>

              {betaSession ? (
                <div className="lab-beta-signed-in" data-testid="beta-signed-in">
                  <p className="lab-status ok" role="status">
                    <Check size={16} aria-hidden="true" /> Signed in as{" "}
                    <strong>{betaSession.email}</strong>
                  </p>
                  {!betaSession.emailVerified ? (
                    <div className="lab-error-box" role="alert">
                      <p className="lab-status bad">
                        <AlertTriangle size={16} aria-hidden="true" /> Your
                        email is not verified yet. Verify it to unlock online
                        speaking checks.
                      </p>
                      <div className="lab-row">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={fbBusy}
                          onClick={async () => {
                            setFbBusy(true);
                            setFbStatus(null);
                            try {
                              await resendVerificationEmail(
                                betaSession.idToken,
                              );
                              setFbStatus(
                                "Verification email sent. Check your inbox (and spam folder), click the link, then tap Refresh status.",
                              );
                            } catch (err) {
                              setFbStatus(
                                err instanceof Error
                                  ? err.message
                                  : "Could not send verification email.",
                              );
                            } finally {
                              setFbBusy(false);
                            }
                          }}
                        >
                          {fbBusy ? "Sending…" : "Resend verification email"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={fbBusy || !betaSession.refreshToken}
                          onClick={async () => {
                            setFbBusy(true);
                            setFbStatus(null);
                            try {
                              const updated =
                                await refreshBetaSession(betaSession);
                              setBetaSession(updated);
                              setFbStatus(
                                updated.emailVerified
                                  ? "Email verified! You are ready to record."
                                  : "Still unverified. Click the link in your inbox, then tap Refresh status again.",
                              );
                              if (updated.emailVerified && endpoint) {
                                const c = createCloudflareSpeechClient({
                                  baseUrl: endpoint,
                                  getAuthToken: () => updated.idToken,
                                });
                                setQuota(
                                  await c.fetchQuota().catch(() => null),
                                );
                              }
                            } catch (err) {
                              setFbStatus(
                                err instanceof Error
                                  ? err.message
                                  : "Could not refresh status.",
                              );
                            } finally {
                              setFbBusy(false);
                            }
                          }}
                        >
                          Refresh status
                        </button>
                      </div>
                    </div>
                  ) : null}
                  <div className="lab-row">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setBetaSession(null);
                        setQuota(null);
                        setFbStatus("Signed out.");
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  className="lab-typed-form"
                  data-testid="beta-signin-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!fbEmail.trim() || !fbPassword) return;
                    setFbBusy(true);
                    setFbStatus(null);
                    try {
                      const session = await signInBetaTester(
                        fbEmail,
                        fbPassword,
                      );
                      setBetaSession(session);
                      setFbPassword("");
                      setFbStatus(
                        session.emailVerified
                          ? "Signed in. Your session stays in memory only."
                          : "Signed in, but your email needs verification before recording.",
                      );
                      if (session.emailVerified && endpoint) {
                        const c = createCloudflareSpeechClient({
                          baseUrl: endpoint,
                          getAuthToken: () => session.idToken,
                        });
                        setQuota(await c.fetchQuota().catch(() => null));
                      }
                    } catch (err) {
                      setFbStatus(
                        err instanceof Error
                          ? err.message
                          : "Could not sign in.",
                      );
                    } finally {
                      setFbBusy(false);
                    }
                  }}
                >
                  <p className="lab-hint">
                    <strong>Beta tester sign-in</strong> — restricted to
                    authorized LearnMalayLah test accounts.
                  </p>
                  <label htmlFor="cf-fb-email" className="lab-label">
                    Email
                  </label>
                  <input
                    id="cf-fb-email"
                    type="email"
                    className="lab-input"
                    value={fbEmail}
                    placeholder="you@example.com"
                    onChange={(e) => setFbEmail(e.target.value)}
                    autoComplete="username"
                    required
                  />
                  <label htmlFor="cf-fb-pass" className="lab-label">
                    Password
                  </label>
                  <input
                    id="cf-fb-pass"
                    type="password"
                    className="lab-input"
                    value={fbPassword}
                    placeholder="Enter your password"
                    onChange={(e) => setFbPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <div className="lab-row">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={fbBusy || !fbEmail.trim() || !fbPassword}
                    >
                      {fbBusy ? "Signing in…" : "Sign in"}
                    </button>
                  </div>
                </form>
              )}

              {fbStatus ? (
                <p className="lab-hint" role="status">
                  {fbStatus}
                </p>
              ) : null}

              <details className="lab-advanced" open={!DEFAULT_CLOUDFLARE_URL}>
                <summary>Advanced: custom Cloudflare Worker URL</summary>
                <label htmlFor="cf-endpoint" className="lab-label">
                  Cloudflare Worker URL
                </label>
                <input
                  id="cf-endpoint"
                  className="lab-input"
                  value={customEndpoint}
                  placeholder={
                    DEFAULT_CLOUDFLARE_URL ||
                    "https://learnmalaylah-speaking-lab-api.<subdomain>.workers.dev"
                  }
                  onChange={(e) => {
                    setCustomEndpoint(e.target.value);
                    setHealth(null);
                  }}
                  inputMode="url"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </details>
            </div>
          ) : null}

          {onDevice ? (
            <div className="lab-device" data-testid="on-device-panel">
              <p className="lab-hint">
                Runs in a background thread in your browser. After a one-time
                download of <strong>{formatMB(totalDownloadBytes())}</strong> (
                {formatMB(
                  getAssetSpecs().find((a) => a.key === "model")!.bytes,
                )}{" "}
                speech model +{" "}
                {formatMB(
                  getAssetSpecs().find((a) => a.key === "ortWasm")!.bytes,
                )}{" "}
                runtime) it works offline. While in use it needs roughly 400 MB
                of memory; it is released after 90 seconds of inactivity or when
                you leave this page.
              </p>
              {lowMemoryDevice() ? (
                <p className="lab-status bad" role="note">
                  <AlertTriangle size={16} aria-hidden="true" /> This device
                  reports 2 GB of memory or less, so on-device recognition may
                  fail. Try Cloudflare Online or Typed mode instead.
                </p>
              ) : null}
              {device.state === "checking" ? (
                <p className="lab-hint">Checking this browser…</p>
              ) : null}
              {device.state === "unsupported" ? (
                <div
                  className="lab-status bad"
                  role="alert"
                  data-testid="on-device-unsupported"
                >
                  <X size={16} aria-hidden="true" />
                  <span>
                    On-device recognition is not available in this browser.
                    <ul>
                      {device.unsupportedReasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                    You can pick Cloudflare Online, a development server model,
                    or Typed mode above.
                  </span>
                </div>
              ) : null}
              {device.state === "not-downloaded" || device.state === "error" ? (
                <>
                  <p className="lab-hint">
                    The model file is downloaded from huggingface.co (
                    {MODEL_REPO}, pinned revision {MODEL_REVISION.slice(0, 7)},
                    Apache-2.0). Hugging Face will see your IP address; no
                    recording is involved. Mobile data charges may apply.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!online}
                    onClick={() => void device.enable()}
                  >
                    <Download size={18} aria-hidden="true" /> Enable on-device
                    speaking ({formatMB(totalDownloadBytes())})
                  </button>
                  {!online ? (
                    <p className="lab-hint">
                      You are offline. Connect to the internet to download the
                      model, or switch to typed answer.
                    </p>
                  ) : null}
                </>
              ) : null}
              {device.state === "downloading" ? (
                <div data-testid="on-device-progress">
                  <progress
                    className="lab-progress"
                    max={100}
                    value={Math.round((device.progress?.fraction ?? 0) * 100)}
                    aria-label="Download progress"
                  />
                  <p className="lab-hint" role="status">
                    {formatMB(device.progress?.loadedBytes ?? 0)} of{" "}
                    {formatMB(
                      device.progress?.totalBytes ?? totalDownloadBytes(),
                    )}{" "}
                    ({Math.round((device.progress?.fraction ?? 0) * 100)}%) —{" "}
                    {device.progress?.currentLabel ?? "starting"}
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={device.cancel}
                  >
                    Cancel
                  </button>
                </div>
              ) : null}
              {device.state === "ready" ? (
                <div data-testid="on-device-ready">
                  <p className="lab-status ok" role="status">
                    <Check size={16} aria-hidden="true" /> Ready —{" "}
                    {formatMB(device.storedBytes)} saved on this device. Works
                    offline.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void device.remove()}
                  >
                    <Trash2 size={16} aria-hidden="true" /> Delete downloaded
                    model
                  </button>
                </div>
              ) : null}
              {device.error ? (
                <p className="lab-status bad" role="alert">
                  <X size={16} aria-hidden="true" /> {device.error}
                </p>
              ) : null}
            </div>
          ) : null}

          {isDevServer ? (
            <>
              <p className="lab-hint">
                Development server models send your recording to the address
                below. Use only on your own network.
              </p>
              <details className="lab-advanced">
                <summary>Advanced: custom recogniser address</summary>
                <input
                  id="endpoint"
                  aria-label="Custom recogniser address"
                  className="lab-input"
                  value={customEndpoint}
                  placeholder="http://127.0.0.1:8765"
                  onChange={(e) => {
                    setCustomEndpoint(e.target.value);
                    setHealth(null);
                  }}
                  inputMode="url"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </details>
            </>
          ) : null}

          {health ? (
            <p
              className={`lab-status ${health.ok ? "ok" : "bad"}`}
              role="status"
            >
              {health.ok ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <X size={16} aria-hidden="true" />
              )}
              {health.ok
                ? `Connected — model ${health.model ?? "unknown"} on ${health.device ?? "unknown device"}`
                : `Not reachable (${health.error})`}
            </p>
          ) : null}
        </section>

        <section className="lab-card" aria-label="Advanced vs Basic Speech Recognition Comparison">
          <h2>Advanced AI vs. Basic Browser Recognition</h2>
          <p className="lab-muted">
            LearnMalayLah uses Cloudflare Workers AI Whisper as the primary recognition engine
            (Public 3/day, Authorized Beta 10/day, Owner 30/day within the 8,000-Neuron cap),
            and offers browser Web Speech API as a zero-quota fallback once advanced attempts are used.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", marginTop: "10px" }}>
            <div style={{ padding: "12px", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
              <strong>Advanced AI (Cloudflare Whisper)</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.86rem", lineHeight: 1.5 }}>
                <li>Model: <code>@cf/openai/whisper-large-v3-turbo</code></li>
                <li>Server-verified Google sign-in + tiered daily quota</li>
                <li>Atomic 8,000-Neuron free-tier cap &amp; 10s audio limit</li>
                <li>Consistent Malay (<code>ms</code>) &amp; English (<code>en</code>) accuracy</li>
              </ul>
            </div>
            <div style={{ padding: "12px", borderRadius: "12px", border: "1px solid var(--border-subtle)" }}>
              <strong>Basic Fallback (Web Speech API)</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.86rem", lineHeight: 1.5 }}>
                <li>Uses exact <code>ms-MY</code> / <code>en-US</code> with local preference when supported</li>
                <li>Zero Cloudflare AI calls &amp; zero advanced quota usage</li>
                <li>Requires explicit browser consent; availability varies by browser/OS</li>
                <li>Always paired with Type Instead &amp; penalty-free Skip</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
