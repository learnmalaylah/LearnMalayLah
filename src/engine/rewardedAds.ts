import type { RuntimeConfig } from '../../worker/admin';
import { getFeatureFlags } from '../config/featureFlags';
import { HEARTS_CONFIG } from '../config/heartsConfig';

/**
 * Modular Rewarded Advertisement Infrastructure.
 *
 * - Real production rewarded ads (Google Ad Manager / GPT mobile-web rewarded slots)
 *   remain STRICTLY DISABLED during Private Beta (`liveRewardedAdsEnabled === false`).
 * - The Google Publisher Tag script (`gpt.js`) is NEVER loaded on app boot or while
 *   live ads are disabled. It is lazily injected only after explicit user opt-in.
 * - In Private Beta / development testing, `SimulatedRewardedAdProvider` provides a
 *   clearly labeled 5-second test flow to verify opt-in UX, cancel handling, offline
 *   blocking, frequency caps, and server-side idempotent heart delivery.
 */

export type RewardedAdMode = 'disabled' | 'simulated' | 'google-ad-manager';

export type AdvertisingRuntimeConfig = RuntimeConfig['advertising'];

export interface RewardedAdAvailability {
  available: boolean;
  mode: RewardedAdMode;
  reason?: string;
}

export interface RewardedAdSession {
  transactionId: string;
  mode: RewardedAdMode;
  durationSeconds: number;
  rewardHearts: number;
  adUnitPath?: string;
  nonPersonalizedOnly: boolean;
  underAgeRestricted: boolean;
}

export interface AdConsentOptions {
  /** User explicitly clicked to opt into watching a rewarded ad for hearts. */
  consentGranted: boolean;
  /** Enforce non-personalized ads (recommended default until formal CMP is active). */
  nonPersonalizedOnly?: boolean;
  /** Enforce child-directed / under-age-of-consent ad restrictions. */
  underAgeRestricted?: boolean;
}

export interface RewardedAdOutcome {
  status: 'completed' | 'cancelled' | 'no-fill' | 'failed' | 'offline' | 'disabled';
  transactionId: string;
  rewardHearts: number;
  message: string;
}

export interface RewardedAdProvider {
  readonly mode: RewardedAdMode;
  checkAvailability(isOnline: boolean): RewardedAdAvailability;
  createSession(): RewardedAdSession;
  showRewardedAd?(
    session: RewardedAdSession,
    consent: AdConsentOptions,
  ): Promise<RewardedAdOutcome>;
}

/** Minimal typed surface for Google Publisher Tag (GPT) rewarded web slots. */
export interface GptRewardedSlotReadyEvent {
  slot: GptSlot;
  makeRewardedVisible: () => void;
}

export interface GptRewardedSlotGrantedEvent {
  slot: GptSlot;
  payload: { amount: number; type: string } | null;
}

export interface GptRewardedSlotClosedEvent {
  slot: GptSlot;
}

export interface GptSlotRenderEndedEvent {
  slot: GptSlot;
  isEmpty: boolean;
}

export interface GptSlot {
  addService: (service: GptPubAdsService) => GptSlot;
}

export interface GptPubAdsService {
  setPrivacySettings: (settings: {
    childDirectedTreatment?: boolean;
    underAgeOfConsent?: boolean;
    nonPersonalizedAds?: boolean;
  }) => void;
  addEventListener: {
    (eventType: 'rewardedSlotReady', listener: (evt: GptRewardedSlotReadyEvent) => void): void;
    (eventType: 'rewardedSlotGranted', listener: (evt: GptRewardedSlotGrantedEvent) => void): void;
    (eventType: 'rewardedSlotClosed', listener: (evt: GptRewardedSlotClosedEvent) => void): void;
    (eventType: 'slotRenderEnded', listener: (evt: GptSlotRenderEndedEvent) => void): void;
  };
  removeEventListener?: (eventType: string, listener: (...args: never[]) => void) => void;
}

export interface GoogletagNamespace {
  cmd: Array<() => void>;
  apiReady?: boolean;
  enums: {
    OutOfPageFormat: {
      REWARDED: number | string;
    };
  };
  pubads: () => GptPubAdsService;
  defineOutOfPageSlot: (adUnitPath: string, format: number | string) => GptSlot | null;
  enableServices: () => void;
  display: (slot: GptSlot) => void;
  destroySlots: (slots?: GptSlot[]) => boolean;
}

declare global {
  interface Window {
    googletag?: GoogletagNamespace;
  }
}

export const GPT_SCRIPT_SRC = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js';
const GPT_LOAD_TIMEOUT_MS = 12_000;

let gptLoadPromise: Promise<GoogletagNamespace> | null = null;

/**
 * Lazily injects Google Publisher Tag (`gpt.js`) ONLY when a live rewarded ad is
 * explicitly requested. Never called during Private Beta or on initial page load.
 */
export function loadGptScript(timeoutMs: number = GPT_LOAD_TIMEOUT_MS): Promise<GoogletagNamespace> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Browser environment required for Google Publisher Tag.'));
  }

  if (window.googletag?.apiReady) {
    return Promise.resolve(window.googletag);
  }

  if (gptLoadPromise) {
    return gptLoadPromise;
  }

  gptLoadPromise = new Promise<GoogletagNamespace>((resolve, reject) => {
    window.googletag = window.googletag ?? ({ cmd: [] } as unknown as GoogletagNamespace);
    window.googletag.cmd = window.googletag.cmd ?? [];

    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        gptLoadPromise = null;
        reject(new Error('Timed out loading Google Publisher Tag.'));
      }
    }, timeoutMs);

    const onReady = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (window.googletag) {
        resolve(window.googletag);
      } else {
        gptLoadPromise = null;
        reject(new Error('Google Publisher Tag failed to initialize.'));
      }
    };

    window.googletag.cmd.push(onReady);

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GPT_SCRIPT_SRC}"]`,
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = GPT_SCRIPT_SRC;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onerror = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          gptLoadPromise = null;
          reject(new Error('Unable to load Google Publisher Tag (blocked or offline).'));
        }
      };
      document.head.appendChild(script);
    }
  });

  return gptLoadPromise;
}

/** Test helper to reset cached GPT loader state between unit tests. */
export function resetGptLoaderForTests(): void {
  gptLoadPromise = null;
}

function generateTransactionId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export class DisabledRewardedAdProvider implements RewardedAdProvider {
  readonly mode: RewardedAdMode = 'disabled';

  checkAvailability(): RewardedAdAvailability {
    return {
      available: false,
      mode: 'disabled',
      reason: 'Rewarded ads are currently disabled. Use free Heart Recovery Practice instead.',
    };
  }

  createSession(): RewardedAdSession {
    return {
      transactionId: generateTransactionId('ad-disabled'),
      mode: 'disabled',
      durationSeconds: 0,
      rewardHearts: 0,
      nonPersonalizedOnly: true,
      underAgeRestricted: true,
    };
  }
}

export class SimulatedRewardedAdProvider implements RewardedAdProvider {
  readonly mode: RewardedAdMode = 'simulated';
  private readonly heartsPerReward: number;

  constructor(heartsPerReward: number = HEARTS_CONFIG.rewardedAdRecovery) {
    this.heartsPerReward = heartsPerReward;
  }

  checkAvailability(isOnline: boolean): RewardedAdAvailability {
    if (!isOnline) {
      return {
        available: false,
        mode: 'simulated',
        reason: 'Rewarded ads require an internet connection. Free Practice works offline!',
      };
    }
    return {
      available: true,
      mode: 'simulated',
    };
  }

  createSession(): RewardedAdSession {
    return {
      transactionId: generateTransactionId('sim-ad'),
      mode: 'simulated',
      durationSeconds: 5,
      rewardHearts: this.heartsPerReward,
      nonPersonalizedOnly: true,
      underAgeRestricted: true,
    };
  }
}

export interface GamProviderOptions {
  adUnitPath?: string;
  heartsPerReward?: number;
  nonPersonalizedAdsDefault?: boolean;
  underAgeRestricted?: boolean;
  timeoutMs?: number;
}

/**
 * Production-ready Google Ad Manager (GPT) Web Rewarded Ad Adapter.
 * Uses `OutOfPageFormat.REWARDED`, enforces non-personalized and age-safe privacy
 * settings before requesting fill, handles no-fill/cancel/timeout/offline cleanly,
 * and destroys slots immediately after completion or cancellation.
 *
 * Remains strictly inactive unless `liveRewardedAdsEnabled` is enabled via Admin
 * runtime config (and `emergencyDisable` is false) or `VITE_FLAG_LIVE_ADS=true`.
 */
export class GoogleAdManagerRewardedProvider implements RewardedAdProvider {
  readonly mode: RewardedAdMode = 'google-ad-manager';
  private readonly adUnitPath: string;
  private readonly heartsPerReward: number;
  private readonly nonPersonalizedAdsDefault: boolean;
  private readonly underAgeRestricted: boolean;
  private readonly timeoutMs: number;

  constructor(options: GamProviderOptions = {}) {
    const envUnit = (import.meta.env?.VITE_GAM_REWARDED_AD_UNIT as string | undefined) ?? '';
    this.adUnitPath = (options.adUnitPath ?? envUnit).trim();
    this.heartsPerReward = options.heartsPerReward ?? HEARTS_CONFIG.rewardedAdRecovery;
    this.nonPersonalizedAdsDefault = options.nonPersonalizedAdsDefault ?? true;
    this.underAgeRestricted = options.underAgeRestricted ?? true;
    this.timeoutMs = options.timeoutMs ?? GPT_LOAD_TIMEOUT_MS;
  }

  checkAvailability(isOnline: boolean): RewardedAdAvailability {
    if (!isOnline) {
      return {
        available: false,
        mode: 'google-ad-manager',
        reason: 'Internet connection required to load a rewarded ad. Free Practice works offline!',
      };
    }
    if (!this.adUnitPath || !/^\/[0-9]+\/[a-zA-Z0-9_./-]+$/.test(this.adUnitPath)) {
      return {
        available: false,
        mode: 'google-ad-manager',
        reason: 'Live rewarded ad unit path is not configured yet in Admin Settings.',
      };
    }
    return {
      available: true,
      mode: 'google-ad-manager',
    };
  }

  createSession(): RewardedAdSession {
    return {
      transactionId: generateTransactionId('gam-ad'),
      mode: 'google-ad-manager',
      durationSeconds: 15,
      rewardHearts: this.heartsPerReward,
      adUnitPath: this.adUnitPath,
      nonPersonalizedOnly: this.nonPersonalizedAdsDefault,
      underAgeRestricted: this.underAgeRestricted,
    };
  }

  async showRewardedAd(
    session: RewardedAdSession,
    consent: AdConsentOptions,
  ): Promise<RewardedAdOutcome> {
    if (!consent.consentGranted) {
      return {
        status: 'cancelled',
        transactionId: session.transactionId,
        rewardHearts: 0,
        message: 'Opt-in consent is required before loading a rewarded ad.',
      };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        status: 'offline',
        transactionId: session.transactionId,
        rewardHearts: 0,
        message: 'You are offline. Use Free Practice to restore +2 hearts offline.',
      };
    }

    const adUnitPath = session.adUnitPath || this.adUnitPath;
    if (!adUnitPath) {
      return {
        status: 'disabled',
        transactionId: session.transactionId,
        rewardHearts: 0,
        message: 'Rewarded ad unit is not configured.',
      };
    }

    let googletag: GoogletagNamespace;
    try {
      googletag = await loadGptScript(this.timeoutMs);
    } catch {
      return {
        status: 'failed',
        transactionId: session.transactionId,
        rewardHearts: 0,
        message: 'Ad could not be loaded (network or ad blocker). Free Practice is always available!',
      };
    }

    const nonPersonalizedAds =
      consent.nonPersonalizedOnly ?? session.nonPersonalizedOnly ?? this.nonPersonalizedAdsDefault;
    const underAge =
      consent.underAgeRestricted ?? session.underAgeRestricted ?? this.underAgeRestricted;

    return new Promise<RewardedAdOutcome>((resolve) => {
      let settled = false;
      let rewardGranted = false;
      let slot: GptSlot | null = null;

      const finish = (outcome: RewardedAdOutcome) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (slot) {
          try {
            googletag.destroySlots([slot]);
          } catch {
            // Ignore cleanup errors from third-party GPT
          }
          slot = null;
        }
        resolve(outcome);
      };

      const timer = window.setTimeout(() => {
        finish({
          status: 'no-fill',
          transactionId: session.transactionId,
          rewardHearts: 0,
          message: 'No rewarded ad was available right now. Earn +2 hearts with Free Practice!',
        });
      }, this.timeoutMs);

      googletag.cmd.push(() => {
        try {
          const pubads = googletag.pubads();

          // Always apply privacy & age-appropriate settings BEFORE requesting fill
          pubads.setPrivacySettings({
            nonPersonalizedAds: nonPersonalizedAds || underAge,
            childDirectedTreatment: underAge,
            underAgeOfConsent: underAge,
          });

          const format = googletag.enums?.OutOfPageFormat?.REWARDED;
          if (!format) {
            finish({
              status: 'failed',
              transactionId: session.transactionId,
              rewardHearts: 0,
              message: 'Rewarded ad format is unavailable in this browser.',
            });
            return;
          }

          slot = googletag.defineOutOfPageSlot(adUnitPath, format);
          if (!slot) {
            finish({
              status: 'failed',
              transactionId: session.transactionId,
              rewardHearts: 0,
              message: 'This browser does not support rewarded web ad slots.',
            });
            return;
          }

          slot.addService(pubads);

          pubads.addEventListener('rewardedSlotReady', (evt) => {
            if (evt.slot !== slot || settled) return;
            window.clearTimeout(timer);
            evt.makeRewardedVisible();
          });

          pubads.addEventListener('rewardedSlotGranted', (evt) => {
            if (evt.slot !== slot || settled) return;
            rewardGranted = true;
          });

          pubads.addEventListener('rewardedSlotClosed', (evt) => {
            if (evt.slot !== slot || settled) return;
            if (rewardGranted) {
              finish({
                status: 'completed',
                transactionId: session.transactionId,
                rewardHearts: session.rewardHearts,
                message: `+${session.rewardHearts} hearts earned!`,
              });
            } else {
              finish({
                status: 'cancelled',
                transactionId: session.transactionId,
                rewardHearts: 0,
                message: 'Ad closed early — 0 hearts added. Free Practice is always available!',
              });
            }
          });

          pubads.addEventListener('slotRenderEnded', (evt) => {
            if (evt.slot !== slot || settled) return;
            if (evt.isEmpty) {
              finish({
                status: 'no-fill',
                transactionId: session.transactionId,
                rewardHearts: 0,
                message: 'No ad available right now (no-fill). Earn +2 hearts with Free Practice!',
              });
            }
          });

          googletag.enableServices();
          googletag.display(slot);
        } catch {
          finish({
            status: 'failed',
            transactionId: session.transactionId,
            rewardHearts: 0,
            message: 'Unable to display rewarded ad. Use Free Practice instead.',
          });
        }
      });
    });
  }
}

export function getActiveRewardedAdProvider(
  advertisingConfig?: AdvertisingRuntimeConfig | null,
): RewardedAdProvider {
  if (advertisingConfig) {
    if (advertisingConfig.emergencyDisable) {
      return new DisabledRewardedAdProvider();
    }
    if (advertisingConfig.liveRewardedAdsEnabled) {
      return new GoogleAdManagerRewardedProvider({
        adUnitPath: advertisingConfig.gamRewardedAdUnitPath,
        heartsPerReward: advertisingConfig.heartsPerReward,
        nonPersonalizedAdsDefault: advertisingConfig.nonPersonalizedAdsDefault,
        underAgeRestricted: advertisingConfig.underAgeRestricted,
      });
    }
    if (advertisingConfig.testAdsEnabled) {
      return new SimulatedRewardedAdProvider(advertisingConfig.heartsPerReward);
    }
    return new DisabledRewardedAdProvider();
  }

  const flags = getFeatureFlags();
  if (flags.liveRewardedAdsEnabled) {
    return new GoogleAdManagerRewardedProvider();
  }
  if (flags.simulatedRewardedAdsEnabled) {
    return new SimulatedRewardedAdProvider();
  }
  return new DisabledRewardedAdProvider();
}
