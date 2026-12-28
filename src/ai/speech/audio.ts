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

export const TARGET_SAMPLE_RATE = 16_000;
export const MAX_RECORDING_SECONDS = 12;

export interface PcmAudio {
  samples: Float32Array;
  sampleRate: number;
  durationSec: number;
}

export interface RecordingSession {
  /** Stops recording and resolves with 16 kHz mono PCM. */
  stop(): Promise<PcmAudio>;
  /** Stops and discards everything. */
  cancel(): void;
}

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== "undefined"
  );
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

  const releaseMic = () => stream.getTracks().forEach((t) => t.stop());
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
