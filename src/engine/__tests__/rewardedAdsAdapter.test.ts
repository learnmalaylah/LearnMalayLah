import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_RUNTIME_CONFIG } from '../../../worker/admin';
import {
  DisabledRewardedAdProvider,
  getActiveRewardedAdProvider,
  GoogleAdManagerRewardedProvider,
  resetGptLoaderForTests,
  SimulatedRewardedAdProvider,
  type GoogletagNamespace,
  type GptPubAdsService,
  type GptRewardedSlotClosedEvent,
  type GptRewardedSlotGrantedEvent,
  type GptRewardedSlotReadyEvent,
  type GptSlot,
  type GptSlotRenderEndedEvent,
} from '../rewardedAds';

type ListenerMap = {
  rewardedSlotReady: Array<(evt: GptRewardedSlotReadyEvent) => void>;
  rewardedSlotGranted: Array<(evt: GptRewardedSlotGrantedEvent) => void>;
  rewardedSlotClosed: Array<(evt: GptRewardedSlotClosedEvent) => void>;
  slotRenderEnded: Array<(evt: GptSlotRenderEndedEvent) => void>;
};

function installMockGoogletag() {
  const listeners: ListenerMap = {
    rewardedSlotReady: [],
    rewardedSlotGranted: [],
    rewardedSlotClosed: [],
    slotRenderEnded: [],
  };
  const setPrivacySettings = vi.fn();
  const destroySlots = vi.fn(() => true);
  const enableServices = vi.fn();
  const display = vi.fn();
  const slot: GptSlot = {
    addService: vi.fn().mockReturnThis(),
  };

  const pubadsService: GptPubAdsService = {
    setPrivacySettings,
    addEventListener: ((eventType: keyof ListenerMap, fn: never) => {
      listeners[eventType].push(fn);
    }) as GptPubAdsService['addEventListener'],
  };

  const googletag: GoogletagNamespace = {
    apiReady: true,
    cmd: {
      push: (fn: () => void) => {
        fn();
        return 0;
      },
    } as unknown as Array<() => void>,
    enums: {
      OutOfPageFormat: { REWARDED: 'REWARDED' },
    },
    pubads: () => pubadsService,
    defineOutOfPageSlot: vi.fn(() => slot),
    enableServices,
    display,
    destroySlots,
  };

  window.googletag = googletag;
  return { googletag, listeners, setPrivacySettings, destroySlots, display, slot };
}

describe('RewardedAdProvider & GoogleAdManagerRewardedProvider', () => {
  afterEach(() => {
    delete window.googletag;
    resetGptLoaderForTests();
    vi.restoreAllMocks();
  });

  it('selects provider from RuntimeConfig and enforces emergency kill switch', () => {
    // Private Beta default -> Simulated
    const betaProvider = getActiveRewardedAdProvider(DEFAULT_RUNTIME_CONFIG.advertising);
    expect(betaProvider).toBeInstanceOf(SimulatedRewardedAdProvider);

    // Emergency kill switch overrides liveRewardedAdsEnabled
    const killedProvider = getActiveRewardedAdProvider({
      ...DEFAULT_RUNTIME_CONFIG.advertising,
      liveRewardedAdsEnabled: true,
      emergencyDisable: true,
      gamRewardedAdUnitPath: '/12345678/learnmalaylah_hearts_rewarded',
    });
    expect(killedProvider).toBeInstanceOf(DisabledRewardedAdProvider);

    // Live enabled with valid ad unit path -> GoogleAdManagerRewardedProvider
    const liveProvider = getActiveRewardedAdProvider({
      ...DEFAULT_RUNTIME_CONFIG.advertising,
      liveRewardedAdsEnabled: true,
      emergencyDisable: false,
      gamRewardedAdUnitPath: '/12345678/learnmalaylah_hearts_rewarded',
      heartsPerReward: 4,
    });
    expect(liveProvider).toBeInstanceOf(GoogleAdManagerRewardedProvider);
    expect(liveProvider.checkAvailability(true).available).toBe(true);
    expect(liveProvider.createSession().rewardHearts).toBe(4);
  });

  it('validates ad unit path and offline state before allowing GAM ad sessions', () => {
    const unconfigured = new GoogleAdManagerRewardedProvider({ adUnitPath: '' });
    expect(unconfigured.checkAvailability(true).available).toBe(false);

    const malformed = new GoogleAdManagerRewardedProvider({ adUnitPath: 'javascript:alert(1)' });
    expect(malformed.checkAvailability(true).available).toBe(false);

    const valid = new GoogleAdManagerRewardedProvider({
      adUnitPath: '/12345678/learnmalaylah_hearts_rewarded',
    });
    expect(valid.checkAvailability(false).available).toBe(false);
    expect(valid.checkAvailability(true).available).toBe(true);
  });

  it('completes a rewarded ad, enforces non-personalized & under-age privacy settings, and destroys slot', async () => {
    const { listeners, setPrivacySettings, destroySlots, slot } = installMockGoogletag();
    const provider = new GoogleAdManagerRewardedProvider({
      adUnitPath: '/12345678/learnmalaylah_hearts_rewarded',
      heartsPerReward: 3,
      nonPersonalizedAdsDefault: true,
      underAgeRestricted: true,
    });
    const session = provider.createSession();
    const makeRewardedVisible = vi.fn();

    const promise = provider.showRewardedAd(session, { consentGranted: true });
    await Promise.resolve();

    // Trigger GPT lifecycle: ready -> granted -> closed
    listeners.rewardedSlotReady.forEach((fn) => fn({ slot, makeRewardedVisible }));
    expect(makeRewardedVisible).toHaveBeenCalledTimes(1);

    listeners.rewardedSlotGranted.forEach((fn) =>
      fn({ slot, payload: { amount: 3, type: 'hearts' } }),
    );
    listeners.rewardedSlotClosed.forEach((fn) => fn({ slot }));

    const outcome = await promise;
    expect(outcome.status).toBe('completed');
    expect(outcome.rewardHearts).toBe(3);
    expect(setPrivacySettings).toHaveBeenCalledWith({
      nonPersonalizedAds: true,
      childDirectedTreatment: true,
      underAgeOfConsent: true,
    });
    expect(destroySlots).toHaveBeenCalledWith([slot]);
  });

  it('awards 0 hearts on early cancellation (closed without grant)', async () => {
    const { listeners, destroySlots, slot } = installMockGoogletag();
    const provider = new GoogleAdManagerRewardedProvider({
      adUnitPath: '/12345678/learnmalaylah_hearts_rewarded',
    });
    const session = provider.createSession();

    const promise = provider.showRewardedAd(session, { consentGranted: true });
    await Promise.resolve();
    listeners.rewardedSlotReady.forEach((fn) => fn({ slot, makeRewardedVisible: vi.fn() }));
    // Closed WITHOUT rewardedSlotGranted
    listeners.rewardedSlotClosed.forEach((fn) => fn({ slot }));

    const outcome = await promise;
    expect(outcome.status).toBe('cancelled');
    expect(outcome.rewardHearts).toBe(0);
    expect(destroySlots).toHaveBeenCalledWith([slot]);
  });

  it('handles no-fill cleanly via slotRenderEnded(isEmpty: true) and destroys slot', async () => {
    const { listeners, destroySlots, slot } = installMockGoogletag();
    const provider = new GoogleAdManagerRewardedProvider({
      adUnitPath: '/12345678/learnmalaylah_hearts_rewarded',
    });
    const session = provider.createSession();

    const promise = provider.showRewardedAd(session, { consentGranted: true });
    await Promise.resolve();
    listeners.slotRenderEnded.forEach((fn) => fn({ slot, isEmpty: true }));

    const outcome = await promise;
    expect(outcome.status).toBe('no-fill');
    expect(outcome.rewardHearts).toBe(0);
    expect(destroySlots).toHaveBeenCalledWith([slot]);
  });

  it('refuses to load ads without explicit opt-in consent', async () => {
    const provider = new GoogleAdManagerRewardedProvider({
      adUnitPath: '/12345678/learnmalaylah_hearts_rewarded',
    });
    const session = provider.createSession();
    const outcome = await provider.showRewardedAd(session, { consentGranted: false });
    expect(outcome.status).toBe('cancelled');
    expect(outcome.rewardHearts).toBe(0);
  });

  it('rotates all 4 original Rimau house test ads without back-to-back repeats and labels them as Test Ads', async () => {
    const { HOUSE_TEST_ADS, pickNextHouseTestAd, resetHouseTestAdRotation } = await import(
      '../../components/houseTestAds'
    );
    expect(HOUSE_TEST_ADS.map((a) => a.id)).toEqual([
      'heart-rescue',
      'discover-malaysia',
      'speak-with-confidence',
      'streak-celebration',
    ]);
    for (const ad of HOUSE_TEST_ADS) {
      expect(ad.badgeText).toContain('TEST AD');
    }

    resetHouseTestAdRotation();
    let prevId: string | null = null;
    for (let i = 0; i < 12; i += 1) {
      const picked = pickNextHouseTestAd(() => (i * 0.37) % 1);
      expect(picked.id).not.toBe(prevId);
      prevId = picked.id;
    }
  });
});
