import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  deleteAssets,
  detectOnDeviceSupport,
  downloadAssets,
  getAssetStatus,
  type DownloadProgress,
} from "./assets";
import { createOnDeviceProvider, type OnDeviceProvider } from "./provider";

export type OnDeviceState =
  | "checking"
  | "unsupported"
  | "not-downloaded"
  | "downloading"
  | "ready"
  | "error";

export interface OnDeviceModel {
  state: OnDeviceState;
  unsupportedReasons: string[];
  progress: DownloadProgress | null;
  storedBytes: number;
  error: string | null;
  provider: OnDeviceProvider;
  /** Opt-in: downloads the runtime + model and stores them for offline use. */
  enable: () => Promise<void>;
  cancel: () => void;
  /** Deletes every downloaded file and stops the worker. */
  remove: () => Promise<void>;
}

export function useOnDeviceModel(): OnDeviceModel {
  const provider = useMemo(() => createOnDeviceProvider(), []);
  const [state, setState] = useState<OnDeviceState>("checking");
  const [reasons, setReasons] = useState<string[]>([]);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [storedBytes, setStoredBytes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const support = detectOnDeviceSupport();
      if (!support.ok) {
        if (cancelled) return;
        setReasons(support.reasons);
        setState("unsupported");
        return;
      }
      try {
        const status = await getAssetStatus();
        if (cancelled) return;
        setStoredBytes(status.storedBytes);
        setState(status.ready ? "ready" : "not-downloaded");
      } catch {
        if (!cancelled) setState("not-downloaded");
      }
    })();
    return () => {
      cancelled = true;
      provider.dispose();
    };
  }, [provider]);

  const enable = useCallback(async () => {
    setError(null);
    setState("downloading");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await downloadAssets(setProgress, controller.signal);
      const status = await getAssetStatus();
      setStoredBytes(status.storedBytes);
      setState(status.ready ? "ready" : "error");
      if (!status.ready) setError("Some files did not save. Please try again.");
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      setError(
        aborted ? null : err instanceof Error ? err.message : "Download failed",
      );
      setState(aborted ? "not-downloaded" : "error");
    } finally {
      abortRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const remove = useCallback(async () => {
    provider.dispose();
    await deleteAssets();
    setStoredBytes(0);
    setProgress(null);
    setError(null);
    setState("not-downloaded");
  }, [provider]);

  return {
    state,
    unsupportedReasons: reasons,
    progress,
    storedBytes,
    error,
    provider,
    enable,
    cancel,
    remove,
  };
}
