/**
 * Microphone capture + audio decoding for the experimental speaking exercise.
 *
 * Privacy rules enforced here:
 *  - Capture only starts from an explicit user action (caller must have shown consent copy).
 *  - Audio lives only in memory (a Blob/Float32Array). Nothing is written to IndexedDB, localStorage,
 *    the Cache API, or any server unless the learner chose a recogniser that is clearly labelled as
 *    sending audio off-device.
 *  - Every MediaStream track is stopped as soon as recording ends or is cancelled.
 */

import { ensurePlaybackAudioSession } from "../../engine/audioSession";

export const TARGET_SAMPLE_RATE = 16_000;
export const MAX_RECORDING_SECONDS = 12;
export const MAX_ONLINE_RECORDING_SECONDS = 10;
/** 24 kbps Opus/AAC yields ~15 KB for a 5-second clip (within the 15–30 KB mobile target). */
export const TARGET_AUDIO_BITRATE_BPS = 24_000;
export const MIN_RECORDING_BYTES = 512;
export const SILENCE_RMS_THRESHOLD = 0.004;

export const PREFERRED_RECORDING_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/ogg;codecs=opus",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
  "audio/webm",
] as const;

export interface PcmAudio {
  samples: Float32Array;
  sampleRate: number;
  durationSec: number;
}

export interface CompressedRecording {
  blob: Blob;
  mimeType: string;
  bytes: number;
  durationSec: number;
  rms: number | null;
  isEmpty: boolean;
  isSilent: boolean;
}

export interface RecordingSession {
  /** Stops recording and resolves with 16 kHz mono PCM. */
  stop(): Promise<PcmAudio>;
  /** Stops and discards everything. */
  cancel(): void;
}

export interface CompressedRecordingSession {
  /** Stops recording, releases microphone tracks, measures size & silence, and returns the compressed blob. */
  stop(): Promise<CompressedRecording>;
  /** Stops and discards everything immediately. */
  cancel(): void;
  /** The MIME type selected by MediaRecorder. */
  readonly mimeType: string;
}

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== "undefined"
  );
}

/**
 * Picks the lightest compressed audio format supported by the current browser:
 *  - Android Chrome / Desktop Chrome / Firefox: Opus in WebM or Ogg (~15 KB / 5 s at 24 kbps)
 *  - iPhone Safari / Installed iOS PWA: AAC in MP4/M4A (~15–20 KB / 5 s at 24 kbps)
 */
export function pickBestRecordingMimeType(
  isTypeSupported?: (mime: string) => boolean,
): string {
  const check =
    isTypeSupported ??
    (typeof MediaRecorder !== "undefined" &&
    typeof MediaRecorder.isTypeSupported === "function"
      ? (m: string) => MediaRecorder.isTypeSupported(m)
      : () => false);
  for (const mime of PREFERRED_RECORDING_MIME_TYPES) {
    try {
      if (check(mime)) return mime;
    } catch {
      // Ignore browser quirks on unsupported codec strings.
    }
  }
  return "";
}

/** Longest clip we will hand to the recogniser (the model card says ~30 s max; exercises are short). */
export const MAX_AUDIO_SECONDS = 30;

/**
 * Decodes any browser-supported audio blob to 16 kHz mono float PCM.
 *
 * Fast path: an AudioContext created at 16 kHz resamples while decoding, so we never hold the
 * 44.1/48 kHz decoded buffer plus a second OfflineAudioContext render (about 3x less memory).
 * Browsers that reject a custom sample rate fall back to decode-then-resample.
 */
export async function decodeAudioBlob(blob: Blob): Promise<PcmAudio> {
  const bytes = await blob.arrayBuffer();
  let samples: Float32Array;
  let ctx: AudioContext | null = null;
  try {
    ctx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
    const decoded = await ctx.decodeAudioData(bytes.slice(0));
    if (decoded.sampleRate === TARGET_SAMPLE_RATE) {
      samples = mixToMono(decoded);
    } else {
      samples = await resampleOffline(decoded);
    }
  } catch {
    // e.g. Safari < 14.1 (no sampleRate option) — decode at the device rate, then resample.
    void ctx?.close();
    ctx = new AudioContext();
    samples = await resampleOffline(await ctx.decodeAudioData(bytes));
  } finally {
    void ctx?.close();
  }
  const durationSec = samples.length / TARGET_SAMPLE_RATE;
  if (durationSec > MAX_AUDIO_SECONDS) throw new AudioTooLongError(durationSec);
  return { samples, sampleRate: TARGET_SAMPLE_RATE, durationSec };
}

export class AudioTooLongError extends Error {
  readonly seconds: number;
  constructor(seconds: number) {
    super(
      `Audio is ${seconds.toFixed(0)} s long; the limit is ${MAX_AUDIO_SECONDS} s.`,
    );
    this.name = "AudioTooLongError";
    this.seconds = seconds;
  }
}

function mixToMono(buffer: AudioBuffer): Float32Array {
  if (buffer.numberOfChannels === 1) return buffer.getChannelData(0).slice();
  const out = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < out.length; i++)
      out[i] += ch[i] / buffer.numberOfChannels;
  }
  return out;
}

async function resampleOffline(decoded: AudioBuffer): Promise<Float32Array> {
  const length = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
  const offline = new OfflineAudioContext(1, length, TARGET_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  return (await offline.startRendering()).getChannelData(0).slice();
}

export async function startRecording(
  onAutoStop?: () => void,
): Promise<RecordingSession> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream);
  let settled = false;

  const releaseMic = () => {
    stream.getTracks().forEach((t) => t.stop());
    ensurePlaybackAudioSession();
  };
  const timer = window.setTimeout(() => {
    if (recorder.state === "recording") {
      recorder.stop();
      onAutoStop?.();
    }
  }, MAX_RECORDING_SECONDS * 1000);

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.start();

  const finished = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      window.clearTimeout(timer);
      releaseMic();
      resolve(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
    };
  });

  return {
    async stop() {
      if (settled) throw new Error("Recording already finished.");
      settled = true;
      if (recorder.state === "recording") recorder.stop();
      return decodeAudioBlob(await finished);
    },
    cancel() {
      settled = true;
      window.clearTimeout(timer);
      recorder.ondataavailable = null;
      if (recorder.state === "recording") recorder.stop();
      releaseMic();
      chunks.length = 0;
    },
  };
}

/**
 * Lightweight mobile-first compressed recording for online recognition.
 * Avoids loading any AI model or WASM runtime, targets 24 kbps Opus (or AAC/MP4 on iOS Safari),
 * caps duration at 10 seconds, stops mic tracks immediately, and checks for empty/silent audio.
 */
export async function startCompressedRecording(
  options: {
    maxSeconds?: number;
    audioBitsPerSecond?: number;
    onAutoStop?: () => void;
  } = {},
): Promise<CompressedRecordingSession> {
  const maxSeconds = options.maxSeconds ?? MAX_ONLINE_RECORDING_SECONDS;
  const bitrate = options.audioBitsPerSecond ?? TARGET_AUDIO_BITRATE_BPS;

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const preferredMime = pickBestRecordingMimeType();
  const recorderOptions: MediaRecorderOptions = {
    audioBitsPerSecond: bitrate,
    ...(preferredMime ? { mimeType: preferredMime } : {}),
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, recorderOptions);
  } catch {
    // Fallback if the browser rejects audioBitsPerSecond or codec option.
    recorder = new MediaRecorder(stream);
  }

  const chunks: Blob[] = [];
  const startedAt = Date.now();
  let settled = false;

  const releaseMic = () => {
    stream.getTracks().forEach((t) => t.stop());
    ensurePlaybackAudioSession();
  };
  const timer = window.setTimeout(() => {
    if (recorder.state === "recording") {
      recorder.stop();
      options.onAutoStop?.();
    }
  }, maxSeconds * 1000);

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.start();

  const finished = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      window.clearTimeout(timer);
      releaseMic();
      const mimeType = recorder.mimeType || preferredMime || "audio/webm";
      const blob = new Blob(chunks, { type: mimeType });
      chunks.length = 0;
      resolve(blob);
    };
  });

  return {
    get mimeType() {
      return recorder.mimeType || preferredMime || "audio/webm";
    },
    async stop(): Promise<CompressedRecording> {
      if (settled) throw new Error("Recording already finished.");
      settled = true;
      if (recorder.state === "recording") recorder.stop();
      const blob = await finished;
      const wallSec = Math.max(0.1, (Date.now() - startedAt) / 1000);
      const isEmpty = blob.size < MIN_RECORDING_BYTES;

      let durationSec = Math.min(maxSeconds, wallSec);
      let rms: number | null = null;
      let isSilent = false;

      if (!isEmpty && typeof AudioContext !== "undefined") {
        try {
          const pcm = await decodeAudioBlob(blob);
          durationSec = pcm.durationSec;
          rms = rmsLevel(pcm.samples);
          isSilent = rms < SILENCE_RMS_THRESHOLD;
        } catch {
          // Some mobile browsers cannot decode their own MediaRecorder blob in AudioContext;
          // still allow upload with wall-clock duration estimate.
          rms = null;
        }
      }

      return {
        blob,
        mimeType: blob.type || preferredMime || "audio/webm",
        bytes: blob.size,
        durationSec: Number(durationSec.toFixed(2)),
        rms,
        isEmpty,
        isSilent,
      };
    },
    cancel() {
      settled = true;
      window.clearTimeout(timer);
      recorder.ondataavailable = null;
      if (recorder.state === "recording") recorder.stop();
      releaseMic();
      chunks.length = 0;
    },
  };
}

/** Root-mean-square level (0..1). Used to warn about silent / very quiet recordings. */
export function rmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/** 16-bit PCM WAV container (RIFF) — universally decodable on the server with no ffmpeg. */
export function encodeWavPcm16(
  samples: Float32Array,
  sampleRate: number,
): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++)
      view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}
