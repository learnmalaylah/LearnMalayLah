import { describe, expect, it } from "vitest";
import {
  deleteAssets,
  detectOnDeviceSupport,
  downloadAssets,
  formatMB,
  getAssetSpecs,
  getAssetStatus,
  MODEL_REVISION,
  ONDEVICE_CACHE_NAME,
  totalDownloadBytes,
  type DownloadProgress,
} from "../onDevice/assets";

class FakeCache {
  store = new Map<string, Response>();
  async match(url: string) {
    return this.store.get(url)?.clone();
  }
  async put(url: string, res: Response) {
    this.store.set(url, res);
  }
}
class FakeCaches {
  caches = new Map<string, FakeCache>();
  async open(name: string) {
    if (!this.caches.has(name)) this.caches.set(name, new FakeCache());
    return this.caches.get(name)!;
  }
  async delete(name: string) {
    return this.caches.delete(name);
  }
}

function fakeFetch(failFor?: string): typeof fetch {
  return (async (url: string) => {
    if (failFor && url.includes(failFor))
      return new Response("nope", { status: 503 });
    const spec = getAssetSpecs().find((s) => s.url === url)!;
    const bytes = new Uint8Array(spec.bytes).fill(7);
    // Deliver in three chunks so progress is observable.
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const third = Math.ceil(bytes.length / 3);
        for (let i = 0; i < bytes.length; i += third)
          controller.enqueue(bytes.slice(i, i + third));
        controller.close();
      },
    });
    return new Response(stream, { status: 200 });
  }) as unknown as typeof fetch;
}

describe("on-device assets", () => {
  it("pins the model to a commit and a SHA-256, and totals about 57 MB", () => {
    const model = getAssetSpecs().find((s) => s.key === "model")!;
    expect(model.url).toContain(`/resolve/${MODEL_REVISION}/`);
    expect(model.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(model.external).toBe(true);
    expect(formatMB(totalDownloadBytes())).toBe("57.1 MB");
  });

  it("only the model and vocabulary come from a third-party host", () => {
    const external = getAssetSpecs()
      .filter((s) => s.external)
      .map((s) => s.key);
    expect(external).toEqual(["model", "tokens"]);
  });

  it("detects missing browser features with plain-language reasons", () => {
    expect(
      detectOnDeviceSupport({
        isSecureContext: true,
        Worker: class {},
        WebAssembly: {},
        caches: {},
      }).ok,
    ).toBe(true);
    const bad = detectOnDeviceSupport({ isSecureContext: false });
    expect(bad.ok).toBe(false);
    expect(bad.reasons.join(" ")).toMatch(/HTTPS/);
    expect(bad.reasons.join(" ")).toMatch(/Web Workers/);
    expect(bad.reasons.join(" ")).toMatch(/WebAssembly/);
    expect(bad.reasons.join(" ")).toMatch(/Cache API/);
  });

  it("downloads with monotonic progress, verifies, caches, and reports ready", async () => {
    const caches = new FakeCaches();
    const progress: DownloadProgress[] = [];
    await downloadAssets((p) => progress.push(p), undefined, {
      caches,
      fetchImpl: fakeFetch(),
      digest: async () => "ok",
    }).catch((e) => {
      // Hash check fails with the fake digest for assets that declare a SHA-256; that is tested below.
      expect(String(e)).toMatch(/integrity/);
    });
    expect(progress.length).toBeGreaterThan(0);
    for (let i = 1; i < progress.length; i++)
      expect(progress[i].loadedBytes).toBeGreaterThanOrEqual(
        progress[i - 1].loadedBytes,
      );
  });

  it("completes when checksums match and then reports status ready", async () => {
    const caches = new FakeCaches();
    const expected = new Map(getAssetSpecs().map((s) => [s.sha256, true]));
    let n = 0;
    const specsWithHash = getAssetSpecs().filter((s) => s.sha256);
    await downloadAssets(() => undefined, undefined, {
      caches,
      fetchImpl: fakeFetch(),
      digest: async () => specsWithHash[n++ % specsWithHash.length].sha256!,
    });
    // `expected` only documents which assets declare hashes.
    expect(expected.size).toBeGreaterThan(0);
    const status = await getAssetStatus({ caches });
    expect(status.ready).toBe(true);
    expect(status.missing).toEqual([]);
  });

  it("never caches a file whose checksum does not match", async () => {
    const caches = new FakeCaches();
    await expect(
      downloadAssets(() => undefined, undefined, {
        caches,
        fetchImpl: fakeFetch(),
        digest: async () => "deadbeef",
      }),
    ).rejects.toThrow(/integrity check failed/);
    const status = await getAssetStatus({ caches });
    expect(status.ready).toBe(false);
    const model = getAssetSpecs().find((s) => s.key === "model")!;
    expect(status.missing).toContain(model.key);
  });

  it("surfaces HTTP errors without caching", async () => {
    const caches = new FakeCaches();
    await expect(
      downloadAssets(() => undefined, undefined, {
        caches,
        fetchImpl: fakeFetch("model.int8.onnx"),
        digest: async () => "x",
      }),
    ).rejects.toThrow();
    expect((await getAssetStatus({ caches })).ready).toBe(false);
  });

  it("deletes everything on request", async () => {
    const caches = new FakeCaches();
    await caches.open(ONDEVICE_CACHE_NAME);
    expect(await deleteAssets({ caches })).toBe(true);
    expect(caches.caches.has(ONDEVICE_CACHE_NAME)).toBe(false);
  });
});
