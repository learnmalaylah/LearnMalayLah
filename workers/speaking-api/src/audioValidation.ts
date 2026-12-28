/**
 * Server-side audio validation for Speaking Lab V3.
 *
 * Never trusts client-reported recording duration. Validates PRE-INFERENCE (before any
 * Workers AI Neurons are consumed):
 *  - non-empty payload and format-appropriate byte ceiling (128 KB compressed, 256 KB WAV)
 *  - recognized audio container magic bytes (WebM/Opus, Ogg/Opus, MP4/M4A, WAV)
 *  - pre-inference container duration parsing for ALL 4 formats:
 *      * WAV: RIFF `fmt ` + `data` chunks
 *      * Ogg/Opus: last `OggS` page 64-bit granule position (48 kHz)
 *      * MP4/M4A: ISO BMFF `moov -> mvhd` (v0 & v1) with `trak -> mdia -> mdhd` fallback
 *      * WebM: EBML `Info -> TimestampScale + Duration` (f32/f64) with `Cluster -> Timecode`
 *        delta fallback for live MediaRecorder streams that omit `Info.Duration`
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
  /** Exact duration parsed pre-inference from container headers/clusters, or null if unavailable. */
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

/** Parses exact WAV duration from RIFF fmt + data chunks. Returns null if malformed. */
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

/** Parses exact Ogg/Opus duration from the last OggS page's 64-bit granule position (48 kHz). */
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

function readFourCC(bytes: Uint8Array, offset: number): string {
  return (
    String.fromCharCode(bytes[offset]) +
    String.fromCharCode(bytes[offset + 1]) +
    String.fromCharCode(bytes[offset + 2]) +
    String.fromCharCode(bytes[offset + 3])
  );
}

function parseMp4HeaderBox(
  bytes: Uint8Array,
  payloadStart: number,
  payloadEnd: number,
): number | null {
  if (payloadStart + 4 > payloadEnd) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = bytes[payloadStart];
  if (version === 0) {
    // version(1) + flags(3) + creation(4) + mod(4) + timescale(4) + duration(4)
    if (payloadStart + 20 > payloadEnd) return null;
    const timescale = view.getUint32(payloadStart + 12, false);
    const duration = view.getUint32(payloadStart + 16, false);
    if (timescale > 0 && duration > 0) return duration / timescale;
  } else if (version === 1) {
    // version(1) + flags(3) + creation(8) + mod(8) + timescale(4) + duration(8)
    if (payloadStart + 32 > payloadEnd) return null;
    const timescale = view.getUint32(payloadStart + 20, false);
    const hi = view.getUint32(payloadStart + 24, false);
    const lo = view.getUint32(payloadStart + 28, false);
    const duration = hi * 4294967296 + lo;
    if (timescale > 0 && duration > 0 && Number.isFinite(duration)) {
      return duration / timescale;
    }
  }
  return null;
}

/**
 * Parses MP4/M4A duration pre-inference from ISO BMFF `moov -> mvhd` (v0/v1),
 * falling back to `trak -> mdia -> mdhd` if `mvhd` duration is 0.
 */
export function parseMp4DurationSec(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let bestMdhd: number | null = null;

  function walkBoxes(start: number, end: number, depth: number): number | null {
    if (depth > 6) return null;
    let offset = start;
    while (offset + 8 <= end) {
      let size = view.getUint32(offset, false);
      const type = readFourCC(bytes, offset + 4);
      let headerSize = 8;

      if (size === 1) {
        if (offset + 16 > end) break;
        const hi = view.getUint32(offset + 8, false);
        const lo = view.getUint32(offset + 12, false);
        size = hi * 4294967296 + lo;
        headerSize = 16;
      } else if (size === 0) {
        size = end - offset;
      }

      if (size < headerSize || offset + size > end) break;
      const payloadStart = offset + headerSize;
      const boxEnd = offset + size;

      if (type === "mvhd") {
        const dur = parseMp4HeaderBox(bytes, payloadStart, boxEnd);
        if (dur !== null) return dur;
      } else if (type === "mdhd") {
        const dur = parseMp4HeaderBox(bytes, payloadStart, boxEnd);
        if (dur !== null && (bestMdhd === null || dur > bestMdhd)) {
          bestMdhd = dur;
        }
      } else if (type === "moov" || type === "trak" || type === "mdia") {
        const nested = walkBoxes(payloadStart, boxEnd, depth + 1);
        if (nested !== null) return nested;
      }

      offset = boxEnd;
    }
    return null;
  }

  return walkBoxes(0, bytes.byteLength, 0) ?? bestMdhd;
}

function readEbmlVint(
  bytes: Uint8Array,
  offset: number,
  keepMarker: boolean,
): { value: number; length: number; unknown: boolean } | null {
  if (offset >= bytes.byteLength) return null;
  const first = bytes[offset];
  if (first === 0) return null;
  let length = 1;
  let mask = 0x80;
  while (length <= 8 && (first & mask) === 0) {
    mask >>= 1;
    length += 1;
  }
  if (length > 8 || offset + length > bytes.byteLength) return null;

  let value = keepMarker ? first : first & ~mask;
  let allOnes = (first & ~mask) === mask - 1;
  for (let i = 1; i < length; i++) {
    const b = bytes[offset + i];
    value = value * 256 + b;
    if (b !== 0xff) allOnes = false;
  }
  return { value, length, unknown: !keepMarker && allOnes };
}

function readUintBE(bytes: Uint8Array, offset: number, length: number): number {
  let out = 0;
  for (let i = 0; i < length; i++) out = out * 256 + bytes[offset + i];
  return out;
}

/**
 * Parses WebM/Matroska duration pre-inference from EBML:
 *  1. `Segment -> Info -> TimestampScale (0x2AD7B1)` + `Duration (0x4489)` (f32 or f64)
 *  2. Fallback for live Chrome MediaRecorder WebM streams (which omit `Info.Duration`):
 *     scans `Cluster (0x1F43B675) -> Timecode (0xE7)` timestamps and computes
 *     `(lastTimecode - firstTimecode) * timestampScale / 1e9`.
 */
export function parseWebmDurationSec(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let timestampScaleNs = 1_000_000; // Matroska default: 1 ms per tick
  let infoDurationTicks: number | null = null;
  let firstClusterTc: number | null = null;
  let lastClusterTc: number | null = null;

  const CONTAINER_IDS = new Set([
    0x18538067, // Segment
    0x1549a966, // Info
    0x1f43b675, // Cluster
  ]);

  function walkEbml(start: number, end: number, depth: number, inCluster: boolean): void {
    if (depth > 5) return;
    let offset = start;
    while (offset < end) {
      const idTok = readEbmlVint(bytes, offset, true);
      if (!idTok) break;
      const sizeTok = readEbmlVint(bytes, offset + idTok.length, false);
      if (!sizeTok) break;

      const dataStart = offset + idTok.length + sizeTok.length;
      const dataEnd = sizeTok.unknown
        ? end
        : Math.min(end, dataStart + sizeTok.value);

      if (dataStart > end) break;

      const id = idTok.value;
      if (id === 0x2ad7b1 && !sizeTok.unknown && sizeTok.value >= 1 && sizeTok.value <= 8) {
        // TimestampScale
        const scale = readUintBE(bytes, dataStart, sizeTok.value);
        if (scale > 0) timestampScaleNs = scale;
      } else if (id === 0x4489 && !sizeTok.unknown) {
        // Duration (IEEE 754 float32 or float64)
        if (sizeTok.value === 4 && dataStart + 4 <= end) {
          const v = view.getFloat32(dataStart, false);
          if (Number.isFinite(v) && v > 0) infoDurationTicks = v;
        } else if (sizeTok.value === 8 && dataStart + 8 <= end) {
          const v = view.getFloat64(dataStart, false);
          if (Number.isFinite(v) && v > 0) infoDurationTicks = v;
        }
      } else if (id === 0xe7 && inCluster && !sizeTok.unknown && sizeTok.value >= 1 && sizeTok.value <= 8) {
        // Cluster Timecode
        const tc = readUintBE(bytes, dataStart, sizeTok.value);
        if (firstClusterTc === null || tc < firstClusterTc) firstClusterTc = tc;
        if (lastClusterTc === null || tc > lastClusterTc) lastClusterTc = tc;
      } else if (CONTAINER_IDS.has(id)) {
        walkEbml(dataStart, dataEnd, depth + 1, id === 0x1f43b675);
      }

      if (sizeTok.unknown) {
        // For unknown-size Segment/Cluster, we already walked its children to `end`.
        break;
      }
      offset = dataEnd;
    }
  }

  walkEbml(0, bytes.byteLength, 0, false);

  if (infoDurationTicks !== null) {
    return (infoDurationTicks * timestampScaleNs) / 1e9;
  }
  if (
    firstClusterTc !== null &&
    lastClusterTc !== null &&
    lastClusterTc > firstClusterTc
  ) {
    return ((lastClusterTc - firstClusterTc) * timestampScaleNs) / 1e9;
  }
  return null;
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

export async function validateUploadedAudio(
  bytes: Uint8Array,
  limits: {
    maxBytes: number;
    maxCompressedBytes?: number;
    maxSeconds: number;
    minBytes?: number;
  },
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

  const isCompressed = format !== "audio/wav";
  const effectiveMaxBytes = isCompressed
    ? Math.min(limits.maxBytes, limits.maxCompressedBytes ?? 131_072)
    : limits.maxBytes;

  if (bytes.byteLength > effectiveMaxBytes) {
    throw new AudioValidationError(
      "AUDIO_TOO_LARGE",
      `Recording exceeds the ${Math.round(effectiveMaxBytes / 1024)} KB size limit.`,
      413,
    );
  }

  let headerDurationSec: number | null = null;
  if (format === "audio/wav") {
    headerDurationSec = parseWavDurationSec(bytes);
  } else if (format === "audio/ogg") {
    headerDurationSec = parseOggOpusDurationSec(bytes);
  } else if (format === "audio/mp4") {
    headerDurationSec = parseMp4DurationSec(bytes);
  } else if (format === "audio/webm") {
    headerDurationSec = parseWebmDurationSec(bytes);
  }

  if (headerDurationSec !== null && headerDurationSec > limits.maxSeconds + 0.5) {
    throw new AudioValidationError(
      "AUDIO_TOO_LONG",
      `Recording is ${headerDurationSec.toFixed(1)} s; maximum allowed is ${limits.maxSeconds} s.`,
      400,
    );
  }

  // Conservative estimate when header duration is absent (e.g., single-cluster WebM):
  // assume >= 24 kbps (3 KB/s) floor, capped at maxSeconds.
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
