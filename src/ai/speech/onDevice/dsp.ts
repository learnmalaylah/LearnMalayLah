/**
 * Audio front-end and decoder for the on-device Malaysian speech recogniser.
 *
 * `computeFbank` re-implements the Kaldi-compatible 80-dim log-mel filterbank used to train
 * k2/icefall Zipformer models (the same settings sherpa-onnx uses): 25 ms Povey window, 10 ms shift,
 * pre-emphasis 0.97, DC removal, 512-point FFT, 20-7600 Hz mel bins, no dither, snip_edges = false.
 * It is verified numerically against kaldi-native-fbank (see __tests__/dsp.test.ts).
 *
 * `ctcGreedyDecode` collapses repeats and removes the blank token, then joins SentencePiece pieces.
 * This is plain speech-to-text. It does not measure pronunciation quality.
 */

const SAMPLE_RATE = 16_000;
const FRAME_LEN = 400; // 25 ms
const FRAME_SHIFT = 160; // 10 ms
const FFT_SIZE = 512;
const NUM_BINS = 80;
const LOW_FREQ = 20;
const HIGH_FREQ = SAMPLE_RATE / 2 - 400; // Kaldi "high_freq = -400"
const PREEMPH = 0.97;
const FLT_EPSILON = 1.1920929e-7;

export const FEATURE_DIM = NUM_BINS;

const mel = (f: number) => 1127 * Math.log(1 + f / 700);

let cached: {
  window: Float64Array;
  banks: { start: number; weights: Float64Array }[];
  cos: Float64Array;
  sin: Float64Array;
  rev: Uint16Array;
} | null = null;

function tables() {
  if (cached) return cached;
  const window = new Float64Array(FRAME_LEN);
  for (let i = 0; i < FRAME_LEN; i++)
    window[i] = Math.pow(
      0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME_LEN - 1)),
      0.85,
    );

  const numFftBins = FFT_SIZE / 2;
  const binWidth = SAMPLE_RATE / FFT_SIZE;
  const melLow = mel(LOW_FREQ);
  const melHigh = mel(HIGH_FREQ);
  const delta = (melHigh - melLow) / (NUM_BINS + 1);
  const banks: { start: number; weights: Float64Array }[] = [];
  for (let b = 0; b < NUM_BINS; b++) {
    const left = melLow + b * delta;
    const center = left + delta;
    const right = left + 2 * delta;
    let first = -1;
    const w: number[] = [];
    for (let i = 0; i < numFftBins; i++) {
      const m = mel(binWidth * i);
      let weight = 0;
      if (m > left && m < right)
        weight =
          m <= center
            ? (m - left) / (center - left)
            : (right - m) / (right - center);
      if (weight > 0 && first < 0) first = i;
      if (first >= 0) w.push(weight);
    }
    banks.push({ start: Math.max(first, 0), weights: Float64Array.from(w) });
  }

  const cos = new Float64Array(FFT_SIZE / 2);
  const sin = new Float64Array(FFT_SIZE / 2);
  for (let i = 0; i < FFT_SIZE / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / FFT_SIZE);
    sin[i] = -Math.sin((2 * Math.PI * i) / FFT_SIZE);
  }
  const bits = Math.log2(FFT_SIZE);
  const rev = new Uint16Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
    rev[i] = r;
  }
  cached = { window, banks, cos, sin, rev };
  return cached;
}

function fft(
  re: Float64Array,
  im: Float64Array,
  t: NonNullable<typeof cached>,
) {
  const n = FFT_SIZE;
  for (let i = 0; i < n; i++) {
    const j = t.rev[i];
    if (j > i) {
      const a = re[i];
      re[i] = re[j];
      re[j] = a;
      const c = im[i];
      im[i] = im[j];
      im[j] = c;
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = n / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = t.cos[k * step];
        const wi = t.sin[k * step];
        const i = start + k;
        const j = i + half;
        const tr = re[j] * wr - im[j] * wi;
        const ti = re[j] * wi + im[j] * wr;
        re[j] = re[i] - tr;
        im[j] = im[i] - ti;
        re[i] += tr;
        im[i] += ti;
      }
    }
  }
}

export function numFrames(numSamples: number): number {
  return Math.floor((numSamples + FRAME_SHIFT / 2) / FRAME_SHIFT);
}

/** Returns row-major [frames x 80] log-mel features computed from 16 kHz mono samples in [-1, 1]. */
export function computeFbank(samples: Float32Array): {
  data: Float32Array;
  frames: number;
} {
  const t = tables();
  const n = samples.length;
  const frames = numFrames(n);
  const data = new Float32Array(frames * NUM_BINS);
  const frame = new Float64Array(FRAME_LEN);
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  const power = new Float64Array(FFT_SIZE / 2);

  for (let f = 0; f < frames; f++) {
    const begin = f * FRAME_SHIFT + FRAME_SHIFT / 2 - FRAME_LEN / 2;
    let sum = 0;
    for (let i = 0; i < FRAME_LEN; i++) {
      let s = begin + i;
      if (s < 0) s = -s - 1;
      if (s >= n) s = 2 * n - 1 - s;
      if (s < 0) s = 0; // clips shorter than a frame
      frame[i] = n ? samples[s] : 0;
      sum += frame[i];
    }
    const mean = sum / FRAME_LEN;
    for (let i = 0; i < FRAME_LEN; i++) frame[i] -= mean;
    for (let i = FRAME_LEN - 1; i > 0; i--) frame[i] -= PREEMPH * frame[i - 1];
    frame[0] -= PREEMPH * frame[0];

    re.fill(0);
    im.fill(0);
    for (let i = 0; i < FRAME_LEN; i++) re[i] = frame[i] * t.window[i];
    fft(re, im, t);
    for (let i = 0; i < FFT_SIZE / 2; i++)
      power[i] = re[i] * re[i] + im[i] * im[i];

    for (let b = 0; b < NUM_BINS; b++) {
      const { start, weights } = t.banks[b];
      let e = 0;
      for (let k = 0; k < weights.length; k++)
        e += weights[k] * power[start + k];
      data[f * NUM_BINS + b] = Math.log(Math.max(e, FLT_EPSILON));
    }
  }
  return { data, frames };
}

/** `tokens.txt` lines look like "▁t 3" (piece, space, id). Returns pieces indexed by id. */
export function parseTokens(text: string): string[] {
  const pieces: string[] = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    const cut = line.lastIndexOf(" ");
    if (cut < 0) continue;
    pieces[Number(line.slice(cut + 1))] = line.slice(0, cut);
  }
  return pieces;
}

/**
 * Greedy CTC decoding. `logProbs` is row-major [frames x vocab]; token 0 is the blank.
 * Cased, punctuated output is preserved (the comparison step normalises it).
 */
export function ctcGreedyDecode(
  logProbs: Float32Array,
  frames: number,
  vocab: number,
  pieces: string[],
): string {
  let prev = -1;
  let out = "";
  for (let t = 0; t < frames; t++) {
    let best = 0;
    let bestVal = -Infinity;
    const row = t * vocab;
    for (let v = 0; v < vocab; v++) {
      const x = logProbs[row + v];
      if (x > bestVal) {
        bestVal = x;
        best = v;
      }
    }
    if (best !== prev && best !== 0) out += pieces[best] ?? "";
    prev = best;
  }
  return out.replace(/\u2581/g, " ").trim();
}
