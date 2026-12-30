/**
 * Connected Speaking Exercise component for real LearnMalayLah lessons (restricted beta).
 *
 * Uses Cloudflare Whisper Large V3 Turbo via the isolated Worker (`workers/speaking-api`)
 * and reuses LearnMalayLah's existing Firebase Auth session (Google Sign-In or Email/Password).
 *
 * Safeguards:
 *  - Explicit in-memory microphone & cloud-processing consent before first recording.
 *  - Compresses audio to 24 kbps Opus (Android/Chrome) or AAC/MP4 (iOS Safari), max 10 s.
 *  - Stops microphone tracks immediately and detects empty/silent clips before upload.
 *  - Zero heart loss, zero streak penalty, and zero blocked progression on skip, quota
 *    exhaustion, offline state, or recognition errors.
 *  - Never describes speech-to-text matching as a validated pronunciation score.
 */

import {
  AlertTriangle,
  Check,
  Cloud,
  Keyboard,
  Mic,
  RotateCcw,
  SkipForward,
  Square,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  isRecordingSupported,
  MAX_ONLINE_RECORDING_SECONDS,
  startCompressedRecording,
  type CompressedRecordingSession,
} from "../ai/speech/audio";
import {
  createCloudflareSpeechClient,
  OnlineSpeechError,
  type OnlineQuotaSnapshot,
} from "../ai/speech/cloudflareProvider";
import {
  compareSpokenToExpected,
  type SpeakingComparison,
} from "../ai/speech/compare";
import type { SpeakingExercise } from "../curriculum/types";
import { AudioButton } from "./AudioButton";
import { RimauMascot } from "./RimauMascot";
import "./SpeakingExerciseCard.css";

/** Remembered in memory for the current tab session only (never persisted to storage). */
let sessionVoiceConsent = false;

export interface LessonSpeakingExerciseProps {
  exercise: SpeakingExercise;
  apiUrl: string;
  quota: OnlineQuotaSnapshot | null;
  getIdToken: () => Promise<string | null>;
  onQuotaUpdate: (quota: OnlineQuotaSnapshot) => void;
  onPass: (mode: "voice" | "typed") => void;
  onSkip: () => void;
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
  const [consent, setConsent] = useState(sessionVoiceConsent);
  const [typedMode, setTypedMode] = useState(false);
  const [typedValue, setTypedValue] = useState("");
  const [phase, setPhase] = useState<"idle" | "recording" | "processing" | "done" | "error">("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [comparison, setComparison] = useState<SpeakingComparison | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadKb, setUploadKb] = useState<number | null>(null);
  const [passedOnce, setPassedOnce] = useState(false);

  const sessionRef = useRef<CompressedRecordingSession | null>(null);
  const micSupported = isRecordingSupported();
  const isOnline = typeof navigator === "undefined" || navigator.onLine !== false;

  useEffect(() => {
    if (phase !== "recording") return;
    const started = Date.now();
    const timer = window.setInterval(
      () => setElapsedSec(Math.floor((Date.now() - started) / 1000)),
      250,
    );
    return () => window.clearInterval(timer);
  }, [phase]);

  // Always stop microphone tracks on unmount or exercise switch
  useEffect(
    () => () => {
      sessionRef.current?.cancel();
      sessionRef.current = null;
    },
    [],
  );

  const handleConsentChange = (checked: boolean) => {
    sessionVoiceConsent = checked;
    setConsent(checked);
  };

  const resetAttempt = () => {
    setComparison(null);
    setErrorMsg(null);
    setUploadKb(null);
    setPhase("idle");
  };

  const handleStart = async () => {
    resetAttempt();
    if (!isOnline) {
      setErrorMsg("You are offline. Switch to Type instead or Skip speaking — no hearts lost.");
      setPhase("error");
      return;
    }
    try {
      sessionRef.current = await startCompressedRecording({
        maxSeconds: MAX_ONLINE_RECORDING_SECONDS,
        onAutoStop: () => void handleStop(),
      });
      setElapsedSec(0);
      setPhase("recording");
    } catch {
      setErrorMsg(
        "Microphone permission was not granted. You can type your answer or skip with no penalty.",
      );
      setPhase("error");
    }
  };

  const handleStop = async () => {
    const recSession = sessionRef.current;
    sessionRef.current = null;
    if (!recSession) return;
    try {
      const rec = await recSession.stop();
      if (rec.isEmpty) {
        setErrorMsg("That recording was empty. Tap Speak, say the phrase clearly, then tap Stop.");
        setPhase("error");
        return;
      }
      if (rec.isSilent) {
        setErrorMsg(
          "No speech detected (recording was silent). Nothing was uploaded — move closer and try again.",
        );
        setPhase("error");
        return;
      }

      setPhase("processing");
      const client = createCloudflareSpeechClient({
        baseUrl: apiUrl,
        getAuthToken: getIdToken,
      });
      const transcribeLang = exercise.audioLang === "en-US" ? "en" : "ms";
      const res = await client.transcribeBlob(rec.blob, transcribeLang);
      if (res.quota) onQuotaUpdate(res.quota);
      setUploadKb(Number((res.audioBytes / 1024).toFixed(1)));

      const cmp = compareSpokenToExpected(
        exercise.standardAnswer,
        res.text,
        exercise.acceptedVariants,
      );
      setComparison(cmp);
      setPhase("done");

      if ((cmp.verdict === "match" || cmp.verdict === "close") && !passedOnce) {
        setPassedOnce(true);
        onPass("voice");
      }
    } catch (err) {
      if (err instanceof OnlineSpeechError) {
        if (err.quota) onQuotaUpdate(err.quota);
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          "Could not check your recording right now. Try again, type your answer, or skip with no penalty.",
        );
      }
      setPhase("error");
    }
  };

  const handleTypedSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!typedValue.trim()) return;
    const cmp = compareSpokenToExpected(
      exercise.standardAnswer,
      typedValue,
      exercise.acceptedVariants,
    );
    setComparison(cmp);
    setErrorMsg(null);
    setPhase("done");
    if ((cmp.verdict === "match" || cmp.verdict === "close") && !passedOnce) {
      setPassedOnce(true);
      onPass("typed");
    }
  };

  const isExhausted = Boolean(
    quota &&
      (quota.userAttemptsRemaining <= 0 ||
        quota.userAttemptsLimit <= 0 ||
        quota.globalCutoffActive),
  );
  const isServicePaused = Boolean(
    quota && (quota.emergencyDisabled || quota.speakingEnabled === false),
  );

  const rimauSpeech =
    phase === "recording"
      ? "Listening… speak naturally at your own pace!"
      : phase === "processing"
        ? "Checking what was heard…"
        : isExhausted
          ? "You've used your speaking practice for today. You can still continue learning!"
          : !isOnline
            ? "You're offline right now — use Type instead or Skip speaking with no penalty."
            : comparison
              ? comparison.verdict === "match"
                ? "Mantap! Clear and right on target."
                : comparison.verdict === "close"
                  ? "Hampir tepat! Very close — great effort!"
                  : "Good try! Replay the audio, try once more, or type it — no hearts lost."
              : "Tap Hear it first, then try saying this Malay phrase aloud.";

  const canRecord =
    consent &&
    micSupported &&
    isOnline &&
    phase !== "processing" &&
    !isExhausted &&
    !isServicePaused;

  return (
    <section className="spk-card" aria-label="Speaking practice exercise" data-testid="lesson-speaking-card">
      <div className="spk-card__top">
        <span className="spk-card__badge">
          {exercise.speakingVariant === "listen-repeat"
            ? "Listen & Repeat"
            : "Read Aloud"}
        </span>
        <span className="spk-card__optional" data-testid="speaking-attempts-remaining">
          {quota
            ? `${quota.userAttemptsRemaining} of ${quota.userAttemptsLimit} speaking attempts left today`
            : !isOnline
              ? "Offline · Type or skip freely"
              : "Optional · No heart penalty"}
        </span>
      </div>

      <div className="spk-card__target">
        <p className="spk-card__phrase" lang="ms-MY">
          {exercise.standardAnswer}
        </p>
        <p className="spk-card__meaning">{exercise.meaning}</p>
        <div className="spk-card__audio">
          <AudioButton
            text={exercise.audioText ?? exercise.standardAnswer}
            lang={exercise.audioLang ?? "ms-MY"}
            audioId={exercise.audioId}
            label="Hear it"
            showSlow
          />
        </div>
      </div>

      <div className="spk-card__guide">
        <RimauMascot size="xs" speech={rimauSpeech} />
      </div>

      {!typedMode ? (
        <div className="spk-card__controls">
          {!consent && !isExhausted && !isServicePaused ? (
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                textAlign: "left",
                lineHeight: 1.4,
              }}
            >
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => handleConsentChange(e.target.checked)}
                style={{ marginTop: "3px" }}
              />
              <span>
                I agree to send short (≤10 s) compressed voice clips to
                Cloudflare Workers AI for speech-to-text (zero retention, never
                saved or used for training).
              </span>
            </label>
          ) : null}

          {phase !== "recording" ? (
            <button
              type="button"
              className="btn btn-primary spk-card__mic-btn"
              onClick={() => void handleStart()}
              disabled={!canRecord}
            >
              <Mic size={20} aria-hidden="true" />
              <span>
                {phase === "processing"
                  ? "Checking…"
                  : isExhausted
                    ? "Daily limit reached"
                    : "Speak"}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn spk-card__mic-btn spk-card__mic-btn--recording"
              onClick={() => void handleStop()}
            >
              <Square size={18} aria-hidden="true" />
              <span>
                Stop ({elapsedSec}s / {MAX_ONLINE_RECORDING_SECONDS}s)
              </span>
            </button>
          )}

          {isExhausted ? (
            <p className="spk-card__status" role="status" data-testid="speaking-exhausted-notice">
              <Cloud size={14} aria-hidden="true" /> You&apos;ve used your speaking practice for today. You can still continue learning!
            </p>
          ) : isServicePaused ? (
            <p className="spk-card__status" role="status">
              <Cloud size={14} aria-hidden="true" /> Online speaking practice is paused right now. Use Type instead or Skip speaking — no hearts lost!
            </p>
          ) : !isOnline ? (
            <p className="spk-card__status" role="status">
              <Cloud size={14} aria-hidden="true" /> You&apos;re offline. Use Type instead or Skip speaking to continue learning!
            </p>
          ) : null}

          {errorMsg ? (
            <p className="spk-card__status" role="alert" style={{ color: "var(--status-error-ink, #b42318)" }}>
              <AlertTriangle size={14} aria-hidden="true" /> {errorMsg}
            </p>
          ) : null}
        </div>
      ) : (
        <form className="spk-card__typed" onSubmit={handleTypedSubmit}>
          <label htmlFor={`spk-typed-${exercise.id}`} className="spk-card__typed-label">
            Type the Malay phrase instead
          </label>
          <div className="spk-card__typed-row">
            <input
              id={`spk-typed-${exercise.id}`}
              type="text"
              className="spk-card__typed-input"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              placeholder="Type the phrase…"
              autoComplete="off"
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!typedValue.trim()}
            >
              <Check size={16} aria-hidden="true" /> Check
            </button>
          </div>
        </form>
      )}

      {comparison ? (
        <div className={`spk-card__result spk-card__result--${comparison.verdict}`} aria-live="polite">
          <p className="spk-card__result-heard">
            {typedMode ? "You typed: " : "Recogniser heard: "}
            <strong lang="ms-MY">{comparison.heardNormalized || "(no words detected)"}</strong>
          </p>
          <p className="spk-card__result-note">
            {comparison.feedback[0]}
            {uploadKb ? ` (${uploadKb} KB uploaded)` : ""}
          </p>
          {!typedMode ? (
            <p className="spk-card__result-note">
              Speech-to-text transcript check — not a validated pronunciation score.
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="spk-card__footer">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setTypedMode((m) => !m);
            resetAttempt();
          }}
        >
          <Keyboard size={16} aria-hidden="true" />
          <span>{typedMode ? "Use microphone" : "Type instead"}</span>
        </button>

        {comparison || errorMsg ? (
          <button type="button" className="btn btn-ghost" onClick={resetAttempt}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>Try again</span>
          </button>
        ) : null}

        <button type="button" className="btn btn-ghost" onClick={onSkip}>
          <SkipForward size={16} aria-hidden="true" />
          <span>Skip speaking</span>
        </button>
      </div>
    </section>
  );
}
