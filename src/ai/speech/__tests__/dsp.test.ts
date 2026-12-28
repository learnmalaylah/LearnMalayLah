import { describe, expect, it } from "vitest";
import {
  computeFbank,
  ctcGreedyDecode,
  FEATURE_DIM,
  numFrames,
  parseTokens,
} from "../onDevice/dsp";

/** Deterministic test signal, mirrored in Python to produce the reference below. */
function testSignal(): Float32Array {
  const x = new Float32Array(9600);
  for (let n = 0; n < x.length; n++) {
    x[n] =
      0.3 * Math.sin((2 * Math.PI * 440 * n) / 16000) +
      0.2 * Math.sin((2 * Math.PI * 1250 * n) / 16000) +
      0.1 * Math.sin((2 * Math.PI * 3100 * n) / 16000) +
      0.05 * (((n * 7919) % 101) / 101 - 0.5);
  }
  return x;
}

/** Frames produced by kaldi-native-fbank 1.x (dither 0, snip_edges false, povey, 80 bins, 20-7600 Hz). */
const REFERENCE: Record<string, number[]> = {
  "0": [
    -5.2411, -4.5866, -4.3323, -4.0332, -3.6063, -3.1704, -2.685, -2.2007,
    -1.9493, -1.3805, -0.7692, -0.1118, 0.9721, 2.2832, 2.6616, 2.7698, 1.6069,
    -0.0126, -0.7275, -1.5303, -1.9929, -3.0093, -3.9213, -4.9357, -4.9473,
    -3.616, -2.5638, -1.4084, -0.6315, 0.1798, 1.3951, 3.3619, 4.5257, 3.838,
    1.8761, 0.8471, 0.2524, -0.1382, -0.4206, -0.7502, -1.0037, -1.3358,
    -1.8443, -2.11, -1.9229, -2.5056, -3.2042, -3.9449, -3.9692, -3.1092,
    -3.026, -1.3441, 0.3427, 2.4118, 5.1768, 4.1934, 1.5966, 0.892, -0.2187,
    -0.1449, -0.3249, -0.9161, -0.7943, -0.9182, -1.3282, -1.167, -1.263,
    -1.7295, -1.1512, -1.6222, -1.4424, -1.0019, -1.7724, 0.3643, -0.9649,
    2.5275, 1.608, -1.2002, -1.4309, -2.2524,
  ],
  "1": [
    -12.1631, -11.4592, -12.3418, -11.9523, -11.7842, -10.8791, -8.7217,
    -8.8334, -9.8114, -8.9774, -5.7276, -3.9263, -2.1786, 2.0821, 3.3349,
    2.9146, 0.2174, -3.6328, -6.5107, -7.7828, -7.3318, -9.1049, -9.4841,
    -8.1329, -8.4283, -8.6186, -5.6478, -5.5087, -6.9911, -5.5793, -1.9186,
    3.1296, 4.9569, 3.2046, -2.0227, -5.0509, -6.1721, -5.3395, -6.1281, -6.751,
    -6.8331, -5.6828, -5.4561, -4.5027, -4.452, -6.0541, -6.3631, -5.0667,
    -3.7023, -2.6567, -5.166, -5.6249, -4.2396, 2.1764, 5.368, 3.6449, -4.0866,
    -0.4914, -1.2319, -4.5828, -3.5103, -2.0065, -3.7652, -4.3646, -2.7336,
    -3.1629, -4.0584, -2.9868, -2.6149, -3.7081, -2.1995, -2.0758, -2.5423,
    -0.0048, -2.4945, 2.6084, 1.6021, -1.0467, -1.3921, -2.0725,
  ],
  "30": [
    -10.771, -10.8033, -11.5438, -12.0972, -10.5372, -9.5123, -9.5161, -8.5444,
    -9.5389, -9.1779, -5.6644, -3.9208, -2.1662, 2.0804, 3.323, 2.8845, 0.1402,
    -3.4972, -6.4054, -9.3754, -7.0154, -9.6985, -9.6901, -8.0624, -8.4918,
    -8.2522, -5.661, -5.5771, -6.8121, -5.5355, -1.9157, 3.1295, 4.9568, 3.2046,
    -2.0175, -5.1325, -6.1545, -5.3289, -6.1231, -6.755, -6.8237, -5.6767,
    -5.4628, -4.5064, -4.4481, -6.0554, -6.3539, -5.0705, -3.7042, -2.656,
    -5.1635, -5.6197, -4.4272, 2.1509, 5.3629, 3.6367, -4.2107, -0.4893,
    -1.2333, -4.582, -3.5103, -2.006, -3.7689, -4.3628, -2.733, -3.1645,
    -4.0566, -2.9868, -2.6152, -3.7067, -2.2001, -2.0755, -2.5427, -0.0048,
    -2.4916, 2.6084, 1.602, -1.0464, -1.3926, -2.0719,
  ],
  "59": [
    -5.0328, -3.9809, -3.7774, -3.6157, -3.28, -2.9091, -2.4852, -2.0546,
    -1.829, -1.2928, -0.6903, -0.0167, 1.0352, 2.4302, 2.6894, 2.5969, 1.5268,
    -0.0305, -0.7118, -1.5642, -2.042, -3.0341, -4.0431, -5.5486, -4.9464,
    -3.2259, -2.1315, -1.5183, -0.7169, 0.102, 1.4471, 3.6769, 4.5118, 3.5464,
    1.7974, 0.8628, 0.3971, -0.0066, -0.48, -0.7593, -0.9801, -1.3379, -1.2863,
    -1.6255, -2.4831, -2.6145, -3.3667, -3.4576, -3.5196, -2.204, -2.351,
    -1.2022, 0.3009, 3.2324, 5.1981, 3.6544, 1.4968, 1.0588, -0.4082, -0.585,
    -0.7051, -1.3309, -1.1999, -1.3188, -1.5915, -1.0317, -1.3108, -1.1319,
    -0.8259, -1.2848, -0.746, -1.3931, -1.1857, -0.2259, -1.2731, 2.6649,
    1.4886, -1.2059, -1.2542, -1.9248,
  ],
};

describe("Kaldi-compatible fbank", () => {
  it("produces the same frame count as kaldi-native-fbank", () => {
    const { frames, data } = computeFbank(testSignal());
    expect(frames).toBe(60);
    expect(numFrames(9600)).toBe(60);
    expect(data.length).toBe(frames * FEATURE_DIM);
  });

  it("matches kaldi-native-fbank numerically (edge and middle frames)", () => {
    const { data } = computeFbank(testSignal());
    for (const [idx, expected] of Object.entries(REFERENCE)) {
      const row = Array.from(
        data.slice(Number(idx) * FEATURE_DIM, (Number(idx) + 1) * FEATURE_DIM),
      );
      let maxDiff = 0;
      for (let i = 0; i < FEATURE_DIM; i++)
        maxDiff = Math.max(maxDiff, Math.abs(row[i] - expected[i]));
      expect(maxDiff).toBeLessThan(0.02);
    }
  });

  it("handles silence and very short clips without NaN", () => {
    for (const n of [0, 50, 400, 16000]) {
      const { data } = computeFbank(new Float32Array(n));
      expect(Array.from(data).every(Number.isFinite)).toBe(true);
    }
  });
});

describe("CTC greedy decoding", () => {
  const pieces = parseTokens(
    "<blk> 0\n<sos/eos> 1\n<unk> 2\n▁se 3\nlamat 4\n▁pagi 5\n",
  );
  it("parses tokens by id", () => {
    expect(pieces[3]).toBe("▁se");
    expect(pieces[0]).toBe("<blk>");
  });

  it("collapses repeats, drops blanks and joins pieces into words", () => {
    const vocab = 6;
    const seq = [3, 3, 0, 4, 4, 0, 0, 5, 5, 0];
    const lp = new Float32Array(seq.length * vocab).fill(-10);
    seq.forEach((id, t) => (lp[t * vocab + id] = -0.1));
    expect(ctcGreedyDecode(lp, seq.length, vocab, pieces)).toBe("selamat pagi");
  });

  it("keeps a repeated token separated by a blank", () => {
    const vocab = 6;
    const seq = [4, 0, 4];
    const lp = new Float32Array(seq.length * vocab).fill(-10);
    seq.forEach((id, t) => (lp[t * vocab + id] = -0.1));
    expect(ctcGreedyDecode(lp, seq.length, vocab, pieces)).toBe("lamatlamat");
  });
});
