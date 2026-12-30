import { describe, expect, it } from "vitest";
import {
  AudioValidationError,
  bytesToBase64,
  detectAudioFormat,
  parseWavDurationSec,
  validateUploadedAudio,
} from "../../../../workers/speaking-api/src/audioValidation";
import {
  authenticateRequest,
  AuthError,
} from "../../../../workers/speaking-api/src/auth";
import worker, {
  QuotaGuardDO,
  WHISPER_MODEL,
  type WorkerEnv,
} from "../../../../workers/speaking-api/src/index";
import { QuotaTracker } from "../../../../workers/speaking-api/src/quota";

function makeWavBytes(durationSec: number, sampleRate = 16000): Uint8Array {
  const numSamples = Math.floor(durationSec * sampleRate);
  const dataBytes = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const v = new DataView(buf);
  const write = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  write(0, "RIFF");
  v.setUint32(4, 36 + dataBytes, true);
  write(8, "WAVE");
  write(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  write(36, "data");
  v.setUint32(40, dataBytes, true);
  return new Uint8Array(buf);
}

function makeFakeDOEnv(overrides: Partial<WorkerEnv> = {}): {
  env: WorkerEnv;
  aiCalls: Array<{ model: string; input: Record<string, unknown> }>;
} {
  const storageMap = new Map<string, unknown>();
  const doInstance = new QuotaGuardDO({
    storage: {
      async get<T>(k: string) {
        return storageMap.get(k) as T | undefined;
      },
      async put(k: string, val: unknown) {
        storageMap.set(k, val);
      },
    },
  });
  const aiCalls: Array<{ model: string; input: Record<string, unknown> }> = [];

  const env: WorkerEnv = {
    AI: {
      async run(model, input) {
        aiCalls.push({ model, input });
        return {
          text: "Selamat pagi",
          transcription_info: { duration: 2.5, language: "ms" },
        };
      },
    },
    QUOTA_GUARD: {
      idFromName: (n) => n,
      get: () => ({
        fetch: (input, init) => doInstance.fetch(new Request(input, init)),
      }),
    },
    AUTH_MODE: "dev-bypass",
    ALLOW_DEV_BYPASS: "true",
    ALLOWED_ORIGINS: "http://localhost:5173",
    MAX_USER_ATTEMPTS_PER_DAY: "10",
    MAX_AUDIO_SECONDS: "10",
    MAX_AUDIO_BYTES: "262144",
    DAILY_NEURON_LIMIT: "10000",
    NEURON_RESERVE_RATIO: "0.20",
    MIN_SUBMIT_INTERVAL_MS: "0",
    DEDUP_WINDOW_MS: "15000",
    EMERGENCY_DISABLE: "false",
    ...overrides,
  };
  return { env, aiCalls };
}

describe("workers/speaking-api audioValidation", () => {
  it("detects WebM, Ogg, MP4/M4A, and WAV magic bytes and rejects junk", () => {
    expect(detectAudioFormat(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("audio/webm");
    expect(detectAudioFormat(new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("audio/ogg");
    expect(detectAudioFormat(new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]))).toBe("audio/mp4");
    expect(detectAudioFormat(makeWavBytes(1))).toBe("audio/wav");
    expect(detectAudioFormat(new Uint8Array(32).fill(0x41))).toBeNull();
  });

  it("parses exact WAV duration and rejects clips longer than maxSeconds", async () => {
    const shortWav = makeWavBytes(2);
    expect(parseWavDurationSec(shortWav)).toBeCloseTo(2, 2);
    const ok = await validateUploadedAudio(shortWav, { maxBytes: 262_144, maxSeconds: 10 });
    expect(ok.format).toBe("audio/wav");
    expect(ok.headerDurationSec).toBeCloseTo(2, 2);

    const longWav = makeWavBytes(12, 8000); // 192 KB but 12s > 10s
    await expect(
      validateUploadedAudio(longWav, { maxBytes: 262_144, maxSeconds: 10 }),
    ).rejects.toMatchObject({ code: "AUDIO_TOO_LONG" });
  });

  it("rejects empty and oversized payloads", async () => {
    await expect(
      validateUploadedAudio(new Uint8Array(100), { maxBytes: 262_144, maxSeconds: 10 }),
    ).rejects.toBeInstanceOf(AudioValidationError);

    await expect(
      validateUploadedAudio(new Uint8Array(300_000), { maxBytes: 262_144, maxSeconds: 10 }),
    ).rejects.toMatchObject({ code: "AUDIO_TOO_LARGE", status: 413 });
  });

  it("encodes base64 cleanly", () => {
    expect(bytesToBase64(new Uint8Array([72, 105]))).toBe("SGk=");
  });
});

describe("workers/speaking-api QuotaTracker", () => {
  it("enforces 10 attempts/user/day, 20% global reserve, rate limit, dedup, kill switch, and refunds failures", () => {
    const t0 = Date.UTC(2026, 11, 28, 12, 0, 0);
    const q = new QuotaTracker({
      maxUserAttemptsPerDay: 2,
      privateBetaMode: false,
      minSubmitIntervalMs: 2000,
      dedupWindowMs: 15_000,
      dailyNeuronLimit: 100,
      neuronReserveRatio: 0.2, // usable = 80
      minNeuronsPerCall: 10,
    }, undefined, t0);

    // 1st attempt allowed
    const r1 = q.reserve("u1", 5, "fp-1", t0);
    expect(r1.allowed).toBe(true);

    // Immediate duplicate rejected
    const dup = q.reserve("u1", 5, "fp-1", t0 + 3000);
    expect(dup.allowed).toBe(false);
    if (!dup.allowed) expect(dup.code).toBe("DUPLICATE_SUBMISSION");

    // Too fast rejected
    const fast = q.reserve("u1", 5, "fp-2", t0 + 500);
    expect(fast.allowed).toBe(false);
    if (!fast.allowed) expect(fast.code).toBe("RATE_LIMITED");

    // Failed upstream refunds attempt & reserved neurons
    if (r1.allowed) {
      q.settle({ userId: "u1", reservedNeurons: r1.reservedNeurons, succeeded: false, nowMs: t0 + 2500 });
    }
    expect(q.getSnapshot("u1", t0 + 2500).userAttemptsUsed).toBe(0);

    // Two sequential successful attempts exhaust u1's daily limit
    const a1 = q.reserve("u1", 5, "fp-a", t0 + 3000);
    expect(a1.allowed).toBe(true);
    if (a1.allowed) {
      q.settle({ userId: "u1", reservedNeurons: a1.reservedNeurons, actualDurationSec: 4, succeeded: true, nowMs: t0 + 4000 });
    }
    const a2 = q.reserve("u1", 5, "fp-b", t0 + 6000);
    expect(a2.allowed).toBe(true);
    if (a2.allowed) {
      q.settle({ userId: "u1", reservedNeurons: a2.reservedNeurons, actualDurationSec: 4, succeeded: true, nowMs: t0 + 7000 });
    }
    const a3 = q.reserve("u1", 5, "fp-c", t0 + 9000);
    expect(a3.allowed).toBe(false);
    if (!a3.allowed) {
      expect(a3.code).toBe("USER_QUOTA_EXHAUSTED");
      expect(a3.fallback).toBe("typed");
    }

    // Emergency kill switch blocks immediately
    const paused = new QuotaTracker({ emergencyDisable: true }, undefined, t0);
    const blocked = paused.reserve("u2", 5, "fp-x", t0);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.code).toBe("SERVICE_DISABLED");
      expect(blocked.status).toBe(503);
    }
  });
});

describe("workers/speaking-api Worker fetch handler", () => {
  it("requires auth in firebase mode and rejects missing/expired tokens", async () => {
    const req = new Request("https://api.example/transcribe", { method: "POST" });
    await expect(
      authenticateRequest(req, { AUTH_MODE: "firebase", FIREBASE_PROJECT_ID: "demo-proj" }),
    ).rejects.toMatchObject({ code: "AUTH_REQUIRED", status: 401 });

    // Expired JWT payload
    const header = btoa(JSON.stringify({ alg: "RS256", kid: "k1" }));
    const payload = btoa(JSON.stringify({ aud: "demo-proj", iss: "https://securetoken.google.com/demo-proj", sub: "u1", exp: 1000, iat: 900 }));
    const expiredReq = new Request("https://api.example/transcribe", {
      method: "POST",
      headers: { Authorization: `Bearer ${header}.${payload}.sig` },
    });
    await expect(
      authenticateRequest(expiredReq, { AUTH_MODE: "firebase", FIREBASE_PROJECT_ID: "demo-proj" }, { nowSec: 2000 }),
    ).rejects.toBeInstanceOf(AuthError);
  });

  it("transcribes valid audio via Workers AI binding, never passes initial_prompt, and sets Cache-Control: no-store", async () => {
    const { env, aiCalls } = makeFakeDOEnv();
    const wav = makeWavBytes(2);
    const res = await worker.fetch(
      new Request("https://api.example/transcribe?lang=ms", {
        method: "POST",
        headers: {
          "Content-Type": "audio/wav",
          Origin: "http://localhost:5173",
          "X-Dev-User-Id": "beta-1",
        },
        body: wav.buffer as ArrayBuffer,
      }),
      env,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");

    const json = (await res.json()) as { text: string; model: string; quota: { userAttemptsUsed: number } };
    expect(json.text).toBe("Selamat pagi");
    expect(json.model).toBe(WHISPER_MODEL);
    expect(json.quota.userAttemptsUsed).toBe(1);

    // Crucial benchmark integrity check: never pass expected phrase in initial_prompt
    expect(aiCalls).toHaveLength(1);
    expect(aiCalls[0].model).toBe(WHISPER_MODEL);
    expect(aiCalls[0].input).not.toHaveProperty("initial_prompt");
    expect(aiCalls[0].input.language).toBe("ms");
  });

  it("rejects WebM (>10s via Info.Duration or Cluster.Timecode) and MP4 (>10s via mvhd) PRE-INFERENCE with zero AI calls", async () => {
    const { env, aiCalls } = makeFakeDOEnv();

    // 1. Synthetic WebM with EBML header + Segment + Info(Duration=15000ms as f32)
    const webmInfo = new Uint8Array(600);
    // EBML header: ID 1A45DFA3, size 0x81 (1 byte), payload 0x00
    webmInfo.set([0x1a, 0x45, 0xdf, 0xa3, 0x81, 0x00], 0);
    // Segment: ID 18538067, size 0x90 (16 bytes)
    webmInfo.set([0x18, 0x53, 0x80, 0x67, 0x90], 6);
    // Info: ID 1549A966, size 0x87 (7 bytes)
    webmInfo.set([0x15, 0x49, 0xa9, 0x66, 0x87], 11);
    // Duration: ID 4489, size 0x84 (4 bytes float32 = 15000.0 ms = 15s)
    webmInfo.set([0x44, 0x89, 0x84], 16);
    new DataView(webmInfo.buffer).setFloat32(19, 15000, false);

    const r1 = await worker.fetch(
      new Request("https://api.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "Content-Type": "audio/webm", "X-Dev-User-Id": "beta-1" },
        body: webmInfo.buffer as ArrayBuffer,
      }),
      env,
    );
    expect(r1.status).toBe(400);
    expect(((await r1.json()) as { code: string }).code).toBe("AUDIO_TOO_LONG");

    // 2. Synthetic live-recorded WebM omitting Info.Duration, with Cluster Timecodes 0 ms -> 14000 ms
    const webmClusters = new Uint8Array(600);
    webmClusters.set([0x1a, 0x45, 0xdf, 0xa3, 0x81, 0x00], 0);
    // Segment (unknown size 0x01FFFFFFFFFFFFFF)
    webmClusters.set([0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff], 6);
    // Cluster 1: ID 1F43B675, size 0x84 (4 bytes), Timecode E7 size 0x82 value 0x0000
    webmClusters.set([0x1f, 0x43, 0xb6, 0x75, 0x84, 0xe7, 0x82, 0x00, 0x00], 18);
    // Cluster 2: ID 1F43B675, size 0x84 (4 bytes), Timecode E7 size 0x82 value 14000 (0x36B0)
    webmClusters.set([0x1f, 0x43, 0xb6, 0x75, 0x84, 0xe7, 0x82, 0x36, 0xb0], 27);

    const r2 = await worker.fetch(
      new Request("https://api.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "Content-Type": "audio/webm", "X-Dev-User-Id": "beta-1" },
        body: webmClusters.buffer as ArrayBuffer,
      }),
      env,
    );
    expect(r2.status).toBe(400);
    expect(((await r2.json()) as { code: string }).code).toBe("AUDIO_TOO_LONG");

    // 3. Synthetic MP4/M4A with ftyp + moov -> mvhd (v0, timescale=1000, duration=13000 -> 13s)
    const mp4 = new Uint8Array(600);
    const mv = new DataView(mp4.buffer);
    // ftyp box (size 16)
    mv.setUint32(0, 16, false);
    mp4.set([0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20], 4);
    // moov box (size 36) at offset 16
    mv.setUint32(16, 36, false);
    mp4.set([0x6d, 0x6f, 0x6f, 0x76], 20);
    // mvhd box (size 28) at offset 24
    mv.setUint32(24, 28, false);
    mp4.set([0x6d, 0x76, 0x68, 0x64], 28);
    mp4[32] = 0; // version 0
    mv.setUint32(44, 1000, false); // timescale
    mv.setUint32(48, 13000, false); // duration = 13s

    const r3 = await worker.fetch(
      new Request("https://api.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "Content-Type": "audio/mp4", "X-Dev-User-Id": "beta-1" },
        body: mp4.buffer as ArrayBuffer,
      }),
      env,
    );
    expect(r3.status).toBe(400);
    expect(((await r3.json()) as { code: string }).code).toBe("AUDIO_TOO_LONG");

    // Zero AI calls should have been made across all 3 rejected uploads!
    expect(aiCalls).toHaveLength(0);
  });

  it("enforces beta tester allowlist on verified users", async () => {
    const { enforceBetaAllowlist } = await import(
      "../../../../workers/speaking-api/src/auth"
    );
    const env = {
      REQUIRE_BETA_ALLOWLIST: "true",
      BETA_TESTER_EMAILS: "tester@example.com",
      BETA_TESTER_UIDS: "uid-owner",
    };

    expect(() =>
      enforceBetaAllowlist(
        { uid: "uid-owner", authMode: "firebase" },
        env,
      ),
    ).not.toThrow();

    expect(() =>
      enforceBetaAllowlist(
        { uid: "uid-2", email: "tester@example.com", emailVerified: true, authMode: "firebase" },
        env,
      ),
    ).not.toThrow();

    expect(() =>
      enforceBetaAllowlist(
        { uid: "uid-stranger", email: "other@example.com", emailVerified: true, authMode: "firebase" },
        env,
      ),
    ).toThrow(/beta testers/i);
  });
});
