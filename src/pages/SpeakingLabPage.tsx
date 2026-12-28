import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  Equal,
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
} from "react";
import { Link } from "react-router-dom";
import { AudioButton } from "../components/AudioButton";
import {
  AudioTooLongError,
  decodeAudioBlob,
  isRecordingSupported,
  MAX_AUDIO_SECONDS,
  MAX_RECORDING_SECONDS,
  rmsLevel,
  startRecording,
  type PcmAudio,
  type RecordingSession,
} from "../ai/speech/audio";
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

/** Same-origin dev routes (proxied by Vite to ai/asr/serve.py). Base is the default: fastest on CPU. */
const ENGINES = [
  {
    id: "device",
    label: "On this device — Tiny Malaysian STT (offline, experimental)",
    endpoint: "",
  },
  {
    id: "base",
    label: "Malaysian Whisper Base — faster",
    endpoint: "/asr/base",
  },
  {
    id: "small",
    label: "Malaysian Whisper Small v3 — more accurate, slower",
    endpoint: "/asr/small",
  },
] as const;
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

/** Devices that report <= 2 GB of RAM (Chromium only) may not manage the ~400 MB the recogniser needs. */
function lowMemoryDevice(): boolean {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof mem === "number" && mem <= 2;
}

export default function SpeakingLabPage() {
  const phrases = useMemo(() => getSpeakingPhrases(), []);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [engineId, setEngineId] =
    useState<(typeof ENGINES)[number]["id"]>("device");
  const [customEndpoint, setCustomEndpoint] = useState("");
  const onDevice = engineId === "device";
  const device = useOnDeviceModel();
  const endpoint =
    customEndpoint.trim() || ENGINES.find((e) => e.id === engineId)!.endpoint;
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
  } | null>(null);
  const online = useOnline();
  const [elapsed, setElapsed] = useState(0);
  const sessionRef = useRef<RecordingSession | null>(null);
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

  // Leaving the page must stop the microphone (the provider itself is released by the model hook).
  useEffect(
    () => () => {
      sessionRef.current?.cancel();
      sessionRef.current = null;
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
    setPhase("idle");
  };

  const runPipeline = async (audio: PcmAudio) => {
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
          ? "This device ran out of memory while listening. Close other tabs or apps and tap Try again — the recogniser will reload."
          : err instanceof Error
            ? onDevice
              ? `The on-device recogniser could not run (${err.message}). Try a shorter recording, or delete and re-download the model.`
              : `Could not reach the speech recogniser (${err.message}). Is the recogniser server running?`
            : "Speech recognition failed.",
      );
      setPhase("error");
    }
  };

  const handleStart = async () => {
    reset();
    try {
      sessionRef.current = await startRecording(() => void handleStop());
      setElapsed(0);
      setPhase("recording");
      // Load the model while the learner speaks so the result appears sooner.
      if (onDevice) void device.provider.warmUp().catch(() => undefined);
    } catch {
      setError(
        "Microphone permission was not granted. You can still test with an audio file below.",
      );
      setPhase("error");
    }
  };

  const handleStop = async () => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (!session) return;
    try {
      await runPipeline(await session.stop());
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
      await runPipeline(await decodeAudioBlob(file));
    } catch (err) {
      setError(
        err instanceof AudioTooLongError
          ? `That recording is longer than ${MAX_AUDIO_SECONDS} seconds. Please use a shorter clip.`
          : "That audio file could not be decoded by this browser.",
      );
      setPhase("error");
    }
  };

  const busy = phase === "recording" || phase === "processing";
  const skip = () => {
    sessionRef.current?.cancel();
    sessionRef.current = null;
    setPhraseIdx((i) => (i + 1) % phrases.length);
    reset();
  };

  const deviceReady = onDevice && device.state === "ready";
  const needsSetup = onDevice ? device.state !== "ready" : false;
  const canSpeak =
    consent && supported && !busy && (!onDevice || device.state === "ready");
  const matched = comparison
    ? comparison.alignment.filter(
        (w) => w.expected && (w.status === "match" || w.status === "near"),
      ).length
    : 0;
  const expectedCount = comparison
    ? comparison.alignment.filter((w) => w.expected).length
    : 0;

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
          <h2 id="lab-record">Now you say it</h2>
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
              ? "Online"
              : deviceReady
                ? "Offline — your downloaded model still works."
                : onDevice
                  ? "Offline — connect once to download the model."
                  : "Offline — this recogniser needs the development server."}
          </p>
          <label className="lab-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              {onDevice
                ? `I agree to use my microphone (up to ${MAX_RECORDING_SECONDS} seconds). The recording is processed on this device only, is not uploaded and is discarded after the result appears.`
                : `I agree that my voice recording (up to ${MAX_RECORDING_SECONDS} seconds) is sent to the address below (the LearnMalayLah development recogniser) to be turned into text. LearnMalayLah does not save recordings; it is discarded after the result appears.`}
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
                  <Loader2 size={30} className="lab-spin" aria-hidden="true" />
                ) : (
                  <Mic size={30} aria-hidden="true" />
                )}
                <span>{phase === "processing" ? "Listening…" : "Record"}</span>
              </button>
            )}
          </div>
          <p className="lab-live" role="status" aria-live="polite">
            {phase === "recording"
              ? `Recording… ${elapsed}s of ${MAX_RECORDING_SECONDS}s. Speak now, then tap Stop.`
              : null}
            {phase === "processing"
              ? onDevice && !device.provider.isLoaded()
                ? "Loading the speech model on this device (a few seconds the first time), then listening to your recording…"
                : "Listening to your recording…"
              : null}
          </p>
          <div className="lab-row">
            {phase === "done" || phase === "error" ? (
              <button type="button" className="btn btn-gold" onClick={reset}>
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
              disabled={
                !consent || busy || (onDevice && device.state !== "ready")
              }
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={18} aria-hidden="true" /> Use an audio file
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
            <p className="lab-hint">Tick the box above to turn on recording.</p>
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
              This browser cannot record audio. Use an audio file instead.
            </p>
          ) : null}
          {error ? (
            <p className="lab-status bad" role="alert">
              <X size={16} aria-hidden="true" /> {error}
            </p>
          ) : null}
        </section>

        {comparison && transcript !== null ? (
          <section
            className="card card-padded lab-section lab-result"
            aria-labelledby="lab-result"
            aria-live="polite"
            style={{ order: 3 }}
          >
            <h2 id="lab-result">What the recogniser heard</h2>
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
              <span className="lab-label">Written down as</span>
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
            <p className="lab-hint">
              This shows what the recogniser wrote down, not how good your
              pronunciation is. Background noise and quiet microphones also
              change the result.
            </p>
            {meta ? (
              <p className="lab-meta">
                {meta.seconds.toFixed(1)}s of audio · recogniser took {meta.ms}{" "}
                ms · model {meta.model ?? "unknown"}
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
                setEngineId(e.target.value as (typeof ENGINES)[number]["id"]);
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
            {!onDevice ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={async () =>
                  setHealth(await checkServerHealth(endpoint))
                }
              >
                Check connection
              </button>
            ) : null}
          </div>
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
                  fail.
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
                    You can pick a development server model above, or use “Use
                    an audio file”.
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
                      model.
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
          ) : (
            <p className="lab-hint">
              Development server models send your recording to the address
              below. Use only on your own network.
            </p>
          )}
          <details className="lab-advanced" hidden={onDevice}>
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
      </div>
    </main>
  );
}
