/**
 * Speaking Experience V2 — Simplified, mobile-first speaking exercise.
 *
 * Dual Speech Recognition Architecture:
 *  - Advanced AI: Cloudflare Workers AI (`@cf/openai/whisper-large-v3-turbo`) via isolated worker.
 *  - Basic Fallback: Browser Web Speech API (`ms-MY` for Malay, `en-US` for English) offered
 *    once confirmed advanced AI quota is exhausted — never calls Cloudflare AI or consumes quota.
 *
 * Pedagogical & Safety Guarantees:
 *  - Clearly recognizable green (recognized) and red ("Not quite! Try again.") feedback states.
 *  - Never deducts hearts for pronunciation mistakes.
 *  - Microphone errors, silence, permission denial, and network issues are shown in a neutral
 *    info state and NEVER presented as definite pronunciation mistakes.
 *  - Never claims precise pronunciation scoring from transcript matching alone.
 *  - Always offers minimal "Type instead" and "Skip speaking" actions.
 */

import {
  AlertCircle,
  CheckCircle2,
  Info,
  Keyboard,
  Loader2,
  Mic,
  SkipForward,
  Sparkles,
  Square,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  createCloudflareSpeechClient,
  OnlineSpeechError,
  type OnlineQuotaSnapshot,
} from "../ai/speech/cloudflareProvider";
import {
  compareSpokenToExpected,
  type SpeakingComparison,
} from "../ai/speech/compare";
import {
  startCompressedRecording,
  type CompressedRecordingSession,
} from "../ai/speech/audio";
import {
  getBasicSpeechSupport,
  startBasicSpeechRecognition,
  type BasicSpeechLang,
  type BasicSpeechSession,
} from "../ai/speech/webSpeechFallback";
import type { SpeakingExercise } from "../curriculum/types";
import { stopSpeech } from "../engine/speech";
import { useFeedback } from "../hooks/useFeedback";
import { AudioButton } from "./AudioButton";
import { RimauMascot } from "./RimauMascot";
import "./SpeakingExerciseCard.css";

const MAX_RECORD_SEC = 10;
const ADVANCED_CONSENT_KEY = "lml_speaking_consent_v1";
const BASIC_CONSENT_KEY = "lml_basic_speaking_consent_v1";

export interface LessonSpeakingExerciseProps {
  exercise: SpeakingExercise;
  apiUrl: string;
  quota: OnlineQuotaSnapshot | null;
  getIdToken: () => Promise<string | null>;
  onQuotaUpdate: (quota: OnlineQuotaSnapshot) => void;
  onPass: (method: "voice" | "typed") => void;
  onSkip: () => void;
}

type Phase = "idle" | "recording" | "processing" | "done" | "info";
type RecognitionEngineMode = "advanced" | "basic";

function readConsent(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "yes";
  } catch {
    return false;
  }
}

function saveConsent(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, value ? "yes" : "no");
  } catch {
    // ignore storage errors
  }
}

export function LessonSpeakingExercise({
  exercise,
  apiUrl,
  quota,
  getIdToken,
  onQuotaUpdate,
  onPass,
  onSkip,
}: LessonSpeakingExerciseProps) {
  const { playSfx, vibrate } = useFeedback();
  const [advancedConsent, setAdvancedConsent] = useState<boolean>(() =>
    readConsent(ADVANCED_CONSENT_KEY),
  );
  const [basicConsent, setBasicConsent] = useState<boolean>(() =>
    readConsent(BASIC_CONSENT_KEY),
  );
  const [engineMode, setEngineMode] = useState<RecognitionEngineMode>("advanced");
  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [comparison, setComparison] = useState<SpeakingComparison | null>(null);
  const [rawHeard, setRawHeard] = useState<string>("");
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showTypedFallback, setShowTypedFallback] = useState<boolean>(false);
  const [typedValue, setTypedValue] = useState<string>("");
  const [passedOnce, setPassedOnce] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  const advancedRecRef = useRef<CompressedRecordingSession | null>(null);
  const basicSessionRef = useRef<BasicSpeechSession | null>(null);
  const timerRef = useRef<number | null>(null);

  const targetLang: BasicSpeechLang =
    exercise.audioLang === "en-US" ? "en-US" : "ms-MY";
  const basicSupport = getBasicSpeechSupport();

  const micSupported =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined";

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Release microphone cleanly on unmount or page backgrounding
  useEffect(() => {
    const abortActive = () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      advancedRecRef.current?.cancel();
      advancedRecRef.current = null;
      basicSessionRef.current?.abort();
      basicSessionRef.current = null;
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") abortActive();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      abortActive();
    };
  }, []);

  const isExhausted = Boolean(
    quota &&
      (quota.userAttemptsRemaining <= 0 ||
        quota.userAttemptsLimit <= 0 ||
        quota.globalCutoffActive),
  );
  const isServicePaused = Boolean(
    quota && (quota.emergencyDisabled || quota.speakingEnabled === false),
  );

  const activeConsent =
    engineMode === "basic" ? basicConsent : advancedConsent;

  const handleToggleConsent = (checked: boolean) => {
    if (engineMode === "basic") {
      setBasicConsent(checked);
      saveConsent(BASIC_CONSENT_KEY, checked);
    } else {
      setAdvancedConsent(checked);
      saveConsent(ADVANCED_CONSENT_KEY, checked);
    }
  };

  const evaluateTranscript = (transcript: string, method: "voice" | "typed") => {
    const cmp = compareSpokenToExpected(
      exercise.standardAnswer,
      transcript,
      exercise.acceptedVariants,
    );
    setRawHeard(transcript.trim());
    if (cmp.verdict === "no-speech") {
      setComparison(null);
      setInfoMsg("Speech could not be heard clearly. Try again, type your answer, or skip.");
      setPhase("info");
      return;
    }
    setComparison(cmp);
    setInfoMsg(null);
    setPhase("done");

    if (cmp.verdict === "match" || cmp.verdict === "close") {
      playSfx("correct");
      vibrate("correct");
      if (!passedOnce) {
        setPassedOnce(true);
        onPass(method);
      }
    } else {
      playSfx("incorrect");
      vibrate("incorrect");
    }
  };

  const handleStartRecording = async () => {
    if (!activeConsent) return;
    stopSpeech();
    setInfoMsg(null);
    setComparison(null);

    // Basic Web Speech API fallback (NEVER calls Cloudflare AI or consumes quota)
    if (engineMode === "basic") {
      setPhase("recording");
      setElapsedSec(0);
      const session = startBasicSpeechRecognition(targetLang, {
        maxDurationMs: 8_000,
      });
      basicSessionRef.current = session;
      const res = await session.result;
      basicSessionRef.current = null;
      if (res.ok) {
        evaluateTranscript(res.transcript, "voice");
      } else if (res.errorCode === "aborted") {
        setPhase("idle");
      } else {
        setInfoMsg(res.message);
        setPhase("info");
      }
      return;
    }

    // Advanced Cloudflare Whisper path
    if (!isOnline) {
      setInfoMsg("You appear to be offline. You can type your answer or skip with no penalty.");
      setPhase("info");
      return;
    }
    if (isExhausted || isServicePaused) return;

    try {
      const recSession = await startCompressedRecording({ maxSeconds: MAX_RECORD_SEC });
      advancedRecRef.current = recSession;
      setPhase("recording");
      setElapsedSec(0);
      let elapsed = 0;
      timerRef.current = window.setInterval(() => {
        elapsed = Math.min(MAX_RECORD_SEC, elapsed + 0.15);
        setElapsedSec(elapsed);
        if (elapsed >= MAX_RECORD_SEC) {
          void handleStopRecording();
        }
      }, 150);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setInfoMsg(
        /denied|permission|NotAllowed/i.test(raw)
          ? "Microphone permission was denied. Allow access in browser settings, type your answer, or skip."
          : "Could not access your microphone right now. You can type your answer or skip with no penalty.",
      );
      setPhase("info");
    }
  };

  const handleStopRecording = async () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (engineMode === "basic") {
      basicSessionRef.current?.stop();
      return;
    }

    const recSession = advancedRecRef.current;
    if (!recSession) return;
    advancedRecRef.current = null;

    try {
      const rec = await recSession.stop();
      if (rec.isEmpty) {
        setInfoMsg("That recording was empty. Tap the mic, speak clearly, then tap stop.");
        setPhase("info");
        return;
      }
      if (rec.isSilent) {
        setInfoMsg("No speech was detected. Move closer and try again, or type your answer.");
        setPhase("info");
        return;
      }

      setPhase("processing");
      const client = createCloudflareSpeechClient({
        baseUrl: apiUrl,
        getAuthToken: getIdToken,
      });
      const transcribeLang = targetLang === "en-US" ? "en" : "ms";
      const res = await client.transcribeBlob(rec.blob, transcribeLang);
      if (res.quota) onQuotaUpdate(res.quota);

      if (!res.text.trim()) {
        setInfoMsg("Speech could not be heard clearly. Try again, type your answer, or skip.");
        setPhase("info");
        return;
      }
      evaluateTranscript(res.text, "voice");
    } catch (err) {
      if (err instanceof OnlineSpeechError) {
        if (err.quota) onQuotaUpdate(err.quota);
        setInfoMsg(err.message);
      } else {
        setInfoMsg(
          "Could not check your recording right now. Try again, type your answer, or skip.",
        );
      }
      setPhase("info");
    }
  };

  const handleTypedSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!typedValue.trim()) return;
    evaluateTranscript(typedValue, "typed");
  };

  const canRecordAdvanced =
    advancedConsent &&
    micSupported &&
    isOnline &&
    phase !== "processing" &&
    !isExhausted &&
    !isServicePaused;

  const canRecordBasic =
    basicConsent && basicSupport.supported && phase !== "processing";

  const canRecord =
    engineMode === "basic" ? canRecordBasic : canRecordAdvanced;

  const quotaLabel =
    engineMode === "basic"
      ? "Basic browser speaking"
      : quota
        ? `${quota.userAttemptsRemaining} of ${quota.userAttemptsLimit} speaking attempts left today`
        : !isOnline
          ? "Offline · Type or skip freely"
          : "No heart penalty";

  const isCorrectVerdict =
    comparison && (comparison.verdict === "match" || comparison.verdict === "close");
  const isMismatchVerdict = comparison && comparison.verdict === "mismatch";

  return (
    <section
      className="spk-v2"
      aria-label="Speaking practice exercise"
      data-testid="lesson-speaking-card"
    >
      {/* Top row: 1 clear instruction + discreet remaining counter */}
      <div className="spk-v2__header">
        <p className="spk-v2__instruction">{exercise.prompt}</p>
        <span className="spk-v2__quota" data-testid="speaking-attempts-remaining">
          {quotaLabel}
        </span>
      </div>

      {/* Large target phrase + small translation + Normal/Slow audio */}
      <div className="spk-v2__phrase-block">
        <p className="spk-v2__phrase" lang={targetLang}>
          {exercise.standardAnswer}
        </p>
        <p className="spk-v2__meaning">{exercise.meaning}</p>
        <div className="spk-v2__audio-row">
          <AudioButton
            audioId={exercise.audioId}
            text={exercise.audioText ?? exercise.standardAnswer}
            lang={targetLang}
            label="Listen"
            showSlow
          />
        </div>
      </div>

      {/* Consent checkbox (shown only until accepted for the active engine) */}
      {!activeConsent && !(engineMode === "advanced" && isExhausted) && (
        <label className="spk-v2__consent">
          <input
            type="checkbox"
            checked={activeConsent}
            onChange={(e) => handleToggleConsent(e.target.checked)}
          />
          <span>
            {engineMode === "basic"
              ? `Allow browser speech recognition (${targetLang}). Depending on your browser, audio may be processed by your browser's speech service.`
              : "Allow short recordings (up to 10s) to be sent securely for speech recognition. Recordings are never stored."}
          </span>
        </label>
      )}

      {/* Large central microphone button */}
      {!(engineMode === "advanced" && (isExhausted || isServicePaused)) && (
        <div className="spk-v2__mic-zone">
          <button
            type="button"
            className={`spk-v2__mic-btn ${
              phase === "recording"
                ? "spk-v2__mic-btn--recording"
                : engineMode === "basic"
                  ? "spk-v2__mic-btn--basic"
                  : ""
            }`}
            onClick={
              phase === "recording"
                ? () => void handleStopRecording()
                : () => void handleStartRecording()
            }
            disabled={phase !== "recording" && !canRecord}
            aria-label={
              phase === "recording"
                ? "Stop recording"
                : phase === "processing"
                  ? "Checking speech"
                  : "Start speaking"
            }
            data-testid="speaking-mic-btn"
          >
            {phase === "processing" ? (
              <Loader2 size={32} className="spin" aria-hidden="true" />
            ) : phase === "recording" ? (
              <Square size={28} fill="currentColor" aria-hidden="true" />
            ) : (
              <Mic size={34} aria-hidden="true" />
            )}
          </button>
          <p className="spk-v2__mic-caption">
            {phase === "recording"
              ? engineMode === "basic"
                ? "Listening… Tap to stop"
                : `Listening (${elapsedSec.toFixed(0)}s / ${MAX_RECORD_SEC}s) · Tap to stop`
              : phase === "processing"
                ? "Checking what was heard…"
                : isMismatchVerdict
                  ? "Tap the mic to try again"
                  : "Tap the mic and speak"}
          </p>
        </div>
      )}

      {/* Single Unified Feedback Area */}
      {!isOnline && !comparison && !infoMsg && (
        <div className="spk-v2__feedback spk-v2__feedback--info" role="status">
          <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="spk-v2__feedback-body">
            <p className="spk-v2__feedback-title">
              You&apos;re offline right now — use Type instead or Skip speaking with no penalty.
            </p>
          </div>
        </div>
      )}

      {engineMode === "advanced" && isExhausted && !comparison && (
        <div
          className="spk-v2__feedback spk-v2__feedback--info"
          role="status"
          data-testid="speaking-exhausted-notice"
        >
          <RimauMascot size="sm" mood="idle" />
          <div className="spk-v2__feedback-body">
            <p className="spk-v2__feedback-title">
              <Info size={16} aria-hidden="true" />
              You&apos;ve used your speaking practice for today. You can still continue learning!
            </p>
            {basicSupport.supported && (
              <div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  data-testid="speaking-switch-basic-btn"
                  onClick={() => {
                    setEngineMode("basic");
                    setInfoMsg(null);
                    setComparison(null);
                    setPhase("idle");
                  }}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  Continue with basic speaking practice
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {engineMode === "advanced" && isServicePaused && !isExhausted && !comparison && (
        <div className="spk-v2__feedback spk-v2__feedback--info" role="status">
          <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="spk-v2__feedback-body">
            <p className="spk-v2__feedback-title">
              Speaking practice is temporarily paused. Use Type instead or Skip with no penalty.
            </p>
          </div>
        </div>
      )}

      {infoMsg && phase === "info" && (
        <div
          className="spk-v2__feedback spk-v2__feedback--info"
          role="status"
          data-testid="speaking-info-feedback"
        >
          <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="spk-v2__feedback-body">
            <p className="spk-v2__feedback-title">{infoMsg}</p>
          </div>
        </div>
      )}

      {isCorrectVerdict && comparison && (
        <div
          className="spk-v2__feedback spk-v2__feedback--correct"
          role="status"
          data-testid="speaking-correct-feedback"
        >
          <RimauMascot size="sm" mood={comparison.verdict === "match" ? "cheering" : "correct"} />
          <div className="spk-v2__feedback-body">
            <p className="spk-v2__feedback-title">
              <CheckCircle2 size={17} aria-hidden="true" />
              {comparison.verdict === "match" ? "Bagus! Recognized clearly." : "Close! Recognized well."}
            </p>
            <p className="spk-v2__heard">
              Heard: <strong>&ldquo;{rawHeard || comparison.heardNormalized}&rdquo;</strong>
            </p>
            <div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setComparison(null);
                  setInfoMsg(null);
                  setPhase("idle");
                }}
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {isMismatchVerdict && comparison && (
        <div
          className="spk-v2__feedback spk-v2__feedback--incorrect"
          role="status"
          data-testid="speaking-incorrect-feedback"
        >
          <RimauMascot size="sm" mood="incorrect" />
          <div className="spk-v2__feedback-body">
            <p className="spk-v2__feedback-title">
              <AlertCircle size={17} aria-hidden="true" />
              Not quite! Try again.
            </p>
            <p className="spk-v2__heard">
              Heard: <strong>&ldquo;{rawHeard || comparison.heardNormalized}&rdquo;</strong> (No hearts lost)
            </p>
            {comparison.alignment.length > 0 && (
              <div className="spk-v2__diff-chips" aria-label="Word comparison">
                {comparison.alignment.map((w, i) => {
                  if (w.status === "match" || w.status === "near") {
                    return (
                      <span key={`w-${i}`} className="spk-v2__chip spk-v2__chip--matched">
                        ✓ {w.expected ?? w.heard}
                      </span>
                    );
                  }
                  if (w.status === "missing" || w.status === "different") {
                    return (
                      <span key={`w-${i}`} className="spk-v2__chip spk-v2__chip--missing">
                        Try: {w.expected}
                      </span>
                    );
                  }
                  return null;
                })}
              </div>
            )}
            <div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setComparison(null);
                  setInfoMsg(null);
                  setPhase("idle");
                }}
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional inline typed alternative */}
      {showTypedFallback && (
        <form onSubmit={handleTypedSubmit} className="spk-v2__typed-form">
          <input
            type="text"
            className="spk-v2__typed-input"
            value={typedValue}
            onChange={(e) => setTypedValue(e.target.value)}
            placeholder={`Type: ${exercise.standardAnswer}`}
            aria-label={
              targetLang === "en-US"
                ? "Type the English phrase instead of speaking"
                : "Type the Malay phrase instead of speaking"
            }
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={!typedValue.trim()}
          >
            Check
          </button>
        </form>
      )}

      {/* Minimal secondary actions */}
      <div className="spk-v2__actions">
        <button
          type="button"
          className="spk-v2__text-action"
          onClick={() => setShowTypedFallback((v) => !v)}
          data-testid="speaking-type-toggle"
        >
          <Keyboard size={15} aria-hidden="true" />
          <span>{showTypedFallback ? "Hide typing" : "Type instead"}</span>
        </button>

        <button
          type="button"
          className="spk-v2__text-action"
          onClick={() => {
            advancedRecRef.current?.cancel();
            basicSessionRef.current?.abort();
            onSkip();
          }}
          data-testid="speaking-skip-btn"
        >
          <SkipForward size={15} aria-hidden="true" />
          <span>Skip speaking</span>
        </button>
      </div>
    </section>
  );
}
