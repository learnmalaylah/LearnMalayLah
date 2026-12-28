/**
 * Reusable Speaking Exercise component for future lesson integration (Stage 7).
 *
 * Supports four pedagogical exercise formats:
 *  - `listen-repeat`: Hear the reference audio, then say it aloud
 *  - `read-aloud`: Read a displayed Malaysian Malay sentence aloud
 *  - `speak-word`: Say a single vocabulary word aloud
 *  - `complete-phrase`: Complete a short spoken Malaysian Malay phrase
 *
 * Design rules (AGENTS.md & Stage 7):
 *  - Always optional: learners can switch to typed answer or skip without losing XP, streaks,
 *    or lesson progression, and offline learners can complete lessons seamlessly.
 *  - Never punishes learners for unclear recordings, recognition errors, or network failures.
 *  - Never describes speech-to-text word matching as a pronunciation score.
 *  - NOT enabled in the public production course (`LessonPage.tsx`) until reviewed & approved.
 */

import { Check, Keyboard, Mic, RotateCcw, SkipForward, Square } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AudioButton } from "./AudioButton";
import { RimauMascot } from "./RimauMascot";
import {
  compareSpokenToExpected,
  type SpeakingComparison,
} from "../ai/speech/compare";
import "./SpeakingExerciseCard.css";

export type SpeakingExerciseVariant =
  | "listen-repeat"
  | "read-aloud"
  | "speak-word"
  | "complete-phrase";

export interface SpeakingExercisePrompt {
  id: string;
  variant: SpeakingExerciseVariant;
  /** Target Malaysian Malay phrase (standard/natural form from curriculum). */
  expected: string;
  /** Optional prompt with blank for `complete-phrase`, e.g. "Saya mahu ___ nasi lemak." */
  promptTemplate?: string;
  meaning: string;
  audioId: string;
  acceptedVariants?: string[];
}

export interface SpeakingExerciseCardProps {
  prompt: SpeakingExercisePrompt;
  /** Whether this card is rendered as optional post-lesson practice. */
  optional?: boolean;
  /** Whether microphone capture is available & permitted in the active mode. */
  canRecord?: boolean;
  /** Recording state managed by parent provider (online Cloudflare or offline Tiny STT). */
  isRecording?: boolean;
  isProcessing?: boolean;
  elapsedSec?: number;
  maxSeconds?: number;
  /** Latest comparison result from voice or typed input. */
  comparison?: SpeakingComparison | null;
  statusMessage?: string | null;
  onStartRecord?: () => void;
  onStopRecord?: () => void;
  onRetry?: () => void;
  onSkip?: () => void;
  onComplete?: (result: {
    mode: "voice" | "typed" | "skipped";
    comparison?: SpeakingComparison;
  }) => void;
}

const VARIANT_HEADING: Record<SpeakingExerciseVariant, string> = {
  "listen-repeat": "Listen and repeat",
  "read-aloud": "Read this aloud",
  "speak-word": "Say this word",
  "complete-phrase": "Complete the phrase aloud",
};

const VARIANT_HINT: Record<SpeakingExerciseVariant, string> = {
  "listen-repeat": "Play the reference audio first, then speak at a steady pace.",
  "read-aloud": "Read the Malaysian Malay sentence clearly in one breath.",
  "speak-word": "Say the vocabulary word clearly, or tap Hear it first.",
  "complete-phrase": "Say the full phrase with the missing word filled in.",
};

export function SpeakingExerciseCard({
  prompt,
  optional = true,
  canRecord = false,
  isRecording = false,
  isProcessing = false,
  elapsedSec = 0,
  maxSeconds = 10,
  comparison = null,
  statusMessage = null,
  onStartRecord,
  onStopRecord,
  onRetry,
  onSkip,
  onComplete,
}: SpeakingExerciseCardProps) {
  const [typedMode, setTypedMode] = useState(false);
  const [typedValue, setTypedValue] = useState("");
  const [typedResult, setTypedResult] = useState<SpeakingComparison | null>(
    null,
  );

  const activeResult = typedMode ? typedResult : comparison;

  function handleTypedSubmit(e: FormEvent) {
    e.preventDefault();
    if (!typedValue.trim()) return;
    const res = compareSpokenToExpected(
      prompt.expected,
      typedValue,
      prompt.acceptedVariants ?? [],
    );
    setTypedResult(res);
    if (res.verdict === "match" || res.verdict === "close") {
      onComplete?.({ mode: "typed", comparison: res });
    }
  }

  function handleRetry() {
    setTypedResult(null);
    setTypedValue("");
    onRetry?.();
  }

  const rimauSpeech = activeResult
    ? activeResult.verdict === "match"
      ? "Bagus! Clear and accurate — keep that rhythm going."
      : activeResult.verdict === "close"
        ? "Hampir tepat! Very close — try once more or move on when ready."
        : "Good try! Speaking out loud takes practice — listen again or type it if you prefer."
    : VARIANT_HINT[prompt.variant];

  return (
    <section
      className="spk-card"
      aria-label={`${VARIANT_HEADING[prompt.variant]} speaking exercise`}
    >
      <div className="spk-card__top">
        <span className="spk-card__badge">{VARIANT_HEADING[prompt.variant]}</span>
        {optional && <span className="spk-card__optional">Optional practice</span>}
      </div>

      <div className="spk-card__target">
        {prompt.variant === "complete-phrase" && prompt.promptTemplate ? (
          <p className="spk-card__phrase">{prompt.promptTemplate}</p>
        ) : (
          <p className="spk-card__phrase">{prompt.expected}</p>
        )}
        <p className="spk-card__meaning">{prompt.meaning}</p>
        <div className="spk-card__audio">
          <AudioButton
            text={prompt.expected}
            lang="ms-MY"
            audioId={prompt.audioId}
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
          {!isRecording ? (
            <button
              type="button"
              className="btn btn-primary spk-card__mic-btn"
              onClick={onStartRecord}
              disabled={!canRecord || isProcessing}
            >
              <Mic size={20} aria-hidden="true" />
              <span>{isProcessing ? "Checking…" : "Speak"}</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn spk-card__mic-btn spk-card__mic-btn--recording"
              onClick={onStopRecord}
            >
              <Square size={18} aria-hidden="true" />
              <span>
                Stop ({elapsedSec}s / {maxSeconds}s)
              </span>
            </button>
          )}

          {statusMessage && (
            <p className="spk-card__status" role="status">
              {statusMessage}
            </p>
          )}
        </div>
      ) : (
        <form className="spk-card__typed" onSubmit={handleTypedSubmit}>
          <label htmlFor={`typed-${prompt.id}`} className="spk-card__typed-label">
            Type the Malaysian Malay phrase instead
          </label>
          <div className="spk-card__typed-row">
            <input
              id={`typed-${prompt.id}`}
              type="text"
              className="spk-card__typed-input"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              placeholder="Type your answer…"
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

      {activeResult && (
        <div
          className={`spk-card__result spk-card__result--${activeResult.verdict}`}
          aria-live="polite"
        >
          <p className="spk-card__result-heard">
            {typedMode ? "You typed: " : "Recogniser heard: "}
            <strong>{activeResult.heardNormalized || "(no words detected)"}</strong>
          </p>
          <p className="spk-card__result-note">
            {typedMode
              ? "Checked against the expected text."
              : "Speech-to-text transcript check (not a validated pronunciation score)."}
          </p>
        </div>
      )}

      <div className="spk-card__footer">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setTypedMode((m) => !m);
            setTypedResult(null);
          }}
        >
          <Keyboard size={16} aria-hidden="true" />
          <span>{typedMode ? "Use microphone" : "Type instead"}</span>
        </button>

        {activeResult && (
          <button type="button" className="btn btn-ghost" onClick={handleRetry}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>Try again</span>
          </button>
        )}

        {onSkip && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              onSkip();
              onComplete?.({ mode: "skipped" });
            }}
          >
            <SkipForward size={16} aria-hidden="true" />
            <span>Skip speaking</span>
          </button>
        )}
      </div>
    </section>
  );
}
