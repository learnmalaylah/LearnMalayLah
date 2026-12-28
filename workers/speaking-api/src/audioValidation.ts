/**
 * Server-side audio validation for Speaking Lab V3.
 *
 * Never trusts client-reported recording duration. Validates:
 *  - non-empty payload and byte ceiling (default 256 KB)
 *  - recognized audio container magic bytes (WebM/Opus, Ogg/Opus, MP4/M4A, WAV)
 *  - exact duration for WAV RIFF PCM headers; conservative bounds for compressed formats
 *  - SHA-256 fingerprint for short-window duplicate-submission protection (never logged)
 */

export type DetectedAudioFormat =
  | "audio/webm"
  | "audio/ogg"
  | "audio/mp4"
  | "audio/wav";

export interface ValidatedAudio {
  format: DetectedAudioFormat;
  bytes: number;
  /** Exact duration when determinable from container headers (WAV), otherwise null. */
  headerDurationSec: number | null;
  /** Conservative upper-bound duration estimate in seconds for pre-inference neuron reservation. */
  estimatedDurationSec: number;
  /** Hex SHA-256 of raw bytes for duplicate-submit detection only (never persisted or logged). */
  fingerprint: string;
}

export class AudioValidationError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "AudioValidationError";
    this.code = code;
    this.status = status;
  }
}

export function detectAudioFormat(bytes: Uint8Array): DetectedAudioFormat | null {
  if (bytes.byteLength < 12) return null;

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return "audio/webm";
  }

  // Ogg container: "OggS"
  if (
    bytes[0] === 0x4f &&
    bytes[1] === 0x67 &&
    bytes[2] === 0x67 &&
    bytes[3] === 0x53
  ) {
    return "audio/ogg";
  }

  // WAV RIFF: "RIFF" .... "WAVE"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x41 &&
    bytes[10] === 0x56 &&
    bytes[11] === 0x45
  ) {
    return "audio/wav";
  }

  // ISO BMFF (MP4 / M4A / AAC): bytes 4..7 == "ftyp"
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    return "audio/mp4";
  }

  return null;
}

/**
 * Parses exact WAV duration from RIFF fmt + data chunks. Returns null if malformed.
 */
export function parseWavDurationSec(bytes: Uint8Array): number | null {
  if (bytes.byteLength < 44) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;

  while (offset + 8 <= bytes.byteLength) {
    const id =
      String.fromCharCode(bytes[offset]) +
      String.fromCharCode(bytes[offset + 1]) +
      String.fromCharCode(bytes[offset + 2]) +
      String.fromCharCode(bytes[offset + 3]);
    const chunkSize = view.getUint32(offset + 4, true);
    if (id === "fmt " && offset + 8 + 16 <= bytes.byteLength) {
      byteRate = view.getUint32(offset + 8 + 8, true);
    } else if (id === "data") {
      dataSize = Math.min(chunkSize, bytes.byteLength - (offset + 8));
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (byteRate <= 0 || dataSize <= 0) return null;
  return dataSize / byteRate;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const buf = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Parses exact Ogg/Opus duration from the last OggS page's 64-bit granule position (48 kHz clock).
 */
export function parseOggOpusDurationSec(bytes: Uint8Array): number | null {
  for (let i = bytes.byteLength - 14; i >= 0; i--) {
    if (
      bytes[i] === 0x4f &&
      bytes[i + 1] === 0x67 &&
      bytes[i + 2] === 0x67 &&
      bytes[i + 3] === 0x53
    ) {
      const view = new DataView(bytes.buffer, bytes.byteOffset + i + 6, 8);
      const lo = view.getUint32(0, true);
      const hi = view.getUint32(4, true);
      const granule = hi * 4294967296 + lo;
      if (granule > 0 && Number.isFinite(granule)) return granule / 48_000;
    }
  }
  return null;
}

export async function validateUploadedAudio(
  bytes: Uint8Array,
  limits: { maxBytes: number; maxSeconds: number; minBytes?: number },
): Promise<ValidatedAudio> {
  const minBytes = limits.minBytes ?? 512;

  if (bytes.byteLength < minBytes) {
    throw new AudioValidationError(
      "AUDIO_EMPTY",
      "The recording appears empty. Please hold the microphone button and speak clearly.",
      400,
    );
  }

  if (bytes.byteLength > limits.maxBytes) {
    throw new AudioValidationError(
      "AUDIO_TOO_LARGE",
      `Recording exceeds the ${Math.round(limits.maxBytes / 1024)} KB size limit.`,
      413,
    );
  }

  const format = detectAudioFormat(bytes);
  if (!format) {
    throw new AudioValidationError(
      "UNSUPPORTED_AUDIO_FORMAT",
      "Unsupported audio format. Please use WebM/Opus, Ogg/Opus, M4A/MP4, or WAV.",
      415,
    );
  }

  let headerDurationSec: number | null = null;
  if (format === "audio/wav") {
    headerDurationSec = parseWavDurationSec(bytes);
  } else if (format === "audio/ogg") {
    headerDurationSec = parseOggOpusDurationSec(bytes);
  }

  if (headerDurationSec !== null && headerDurationSec > limits.maxSeconds + 0.5) {
    throw new AudioValidationError(
      "AUDIO_TOO_LONG",
      `Recording is ${headerDurationSec.toFixed(1)} s; maximum allowed is ${limits.maxSeconds} s.`,
      400,
    );
  }

  // Conservative estimate for compressed formats: assume >= 24 kbps (3 KB/s) floor, capped at maxSeconds.
  const estimatedDurationSec =
    headerDurationSec !== null
      ? Math.min(limits.maxSeconds, Math.max(1, headerDurationSec))
      : Math.min(limits.maxSeconds, Math.max(1, bytes.byteLength / 3000));

  const fingerprint = await sha256Hex(bytes);

  return {
    format,
    bytes: bytes.byteLength,
    headerDurationSec,
    estimatedDurationSec,
    fingerprint,
  };
}

/** Encodes raw bytes to base64 without blowing the call stack on 256 KB buffers. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.byteLength; i += chunk) {
    const slice = bytes.subarray(i, Math.min(i + chunk, bytes.byteLength));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}
