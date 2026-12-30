import { Clock, Gift, Heart, PlayCircle, Sparkles, WifiOff, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { HEARTS_CONFIG } from '../config/heartsConfig';
import { useAppState } from '../context/AppStateContext';
import { useGamificationFeedback } from '../context/GamificationFeedbackContext';
import { getCurrentAuthIdToken } from '../engine/auth';
import { buildHeartRecoveryEvent } from '../engine/gamificationCoordinator';
import { getHeartsSnapshot } from '../engine/hearts';
import { preloadHouseAdAudio, unlockHouseAdAudio } from '../engine/houseAdAudio';
import {
  claimServerRewardedAd,
  fetchPublicRuntimeConfig,
  type RuntimeConfig,
} from '../engine/platformApi';
import { getActiveRewardedAdProvider, type RewardedAdSession } from '../engine/rewardedAds';
import { useFeedback } from '../hooks/useFeedback';
import { HOUSE_TEST_ADS } from './houseTestAds';
import { RewardedAdModal, type RewardedAdClaimOutcome } from './RewardedAdModal';
import { RimauMascot } from './RimauMascot';
import './Hearts.css';

interface HeartsModalProps {
  open: boolean;
  onClose: () => void;
  contextMessage?: string;
}

export function HeartsModal({ open, onClose, contextMessage }: HeartsModalProps) {
  const navigate = useNavigate();
  const { state, featureFlags, effectiveReducedMotion, recoverHearts } = useAppState();
  const { triggerCelebration, unlockAudio } = useGamificationFeedback();
  const { playSfx, vibrate } = useFeedback();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [adSession, setAdSession] = useState<RewardedAdSession | null>(null);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfig | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const inFlightTxRef = useRef<Set<string>>(new Set());
  const claimedTxRef = useRef<Set<string>>(new Set());
  const adSessionRef = useRef<RewardedAdSession | null>(null);
  const isOnlineRef = useRef(isOnline);
  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const isMsUiRef = useRef(isMsUi);

  useEffect(() => {
    adSessionRef.current = adSession;
    isOnlineRef.current = isOnline;
    isMsUiRef.current = isMsUi;
  });

  // Reset adSession cleanly if modal closes externally (e.g. route navigation)
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (!open && adSession !== null) {
      setAdSession(null);
    }
  }

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    // Pause the 1-second refill ticker while a full-screen ad is playing to prevent pointless re-renders
    const interval = adSession
      ? null
      : window.setInterval(() => setNowMs(Date.now()), 1000);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    if (typeof navigator === 'undefined' || navigator.onLine) {
      void fetchPublicRuntimeConfig().then((cfg) => {
        if (mounted && cfg) setRuntimeConfig(cfg);
      });
      // Warm lightweight local house ad soundtracks (~40 KB each) while modal is visible
      HOUSE_TEST_ADS.forEach((ad) => {
        void preloadHouseAdAudio(ad.id);
      });
    }

    return () => {
      mounted = false;
      if (interval !== null) window.clearInterval(interval);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [open, adSession]);

  // Memoize provider so its identity stays completely stable across renders
  const adProvider = useMemo(
    () => getActiveRewardedAdProvider(runtimeConfig?.advertising ?? null),
    [runtimeConfig],
  );

  const handleAdComplete = useCallback(
    async (transactionId: string): Promise<RewardedAdClaimOutcome> => {
      if (claimedTxRef.current.has(transactionId)) {
        setAdSession(null);
        onClose();
        return { ok: true };
      }
      if (inFlightTxRef.current.has(transactionId)) {
        return { ok: false, error: 'Claim already in progress…' };
      }
      inFlightTxRef.current.add(transactionId);

      try {
        const mode: 'live' | 'demo' =
          adSessionRef.current?.mode === 'google-ad-manager' ? 'live' : 'demo';

        // Server-side verification & replay/daily-cap protection for signed-in users
        const authToken = isOnlineRef.current
          ? await getCurrentAuthIdToken().catch(() => null)
          : null;
        if (authToken) {
          const serverClaim = await claimServerRewardedAd(transactionId, mode);
          if (!serverClaim.ok) {
            return {
              ok: false,
              error:
                serverClaim.error ??
                (isMsUiRef.current
                  ? 'Ganjaran tidak dapat disahkan buat masa ini. Cuba lagi atau gunakan Latihan Percuma!'
                  : 'Could not verify reward right now. Tap Retry Claim or use Free Practice!'),
            };
          }
        }

        const result = recoverHearts('rewarded-ad', transactionId);
        claimedTxRef.current.add(transactionId);
        setAdSession(null);
        if (result.changed && result.delta > 0) {
          triggerCelebration(
            buildHeartRecoveryEvent({
              kind: 'heart-ad-reward',
              transactionId,
              heartsAdded: result.delta,
              newBalance: result.hearts.current,
              maxHearts: result.hearts.max,
              isMsUi: isMsUiRef.current,
            }),
          );
          playSfx('xpEarned');
          vibrate('correct');
        }
        // Close HeartsModal immediately so the learner restores their exact lesson position seamlessly
        onClose();
        return { ok: true };
      } finally {
        inFlightTxRef.current.delete(transactionId);
      }
    },
    [onClose, playSfx, recoverHearts, triggerCelebration, vibrate],
  );

  const handleAdCancel = useCallback((reason?: string) => {
    setAdSession(null);
    setFeedbackMsg(
      reason ??
        (isMsUiRef.current
          ? 'Iklan dibatalkan — tiada nyawa ditambah. Cuba Latihan Percuma!'
          : 'Ad cancelled — 0 hearts added. Free Practice is always available!'),
    );
  }, []);

  if (!open) return null;

  const snapshot = getHeartsSnapshot(state.progress.hearts, {
    nowMs,
    entitlements: state.progress.entitlements,
    heartsEnabled: featureFlags.heartsEnabled,
  });

  const adAvailability = adProvider.checkAvailability(isOnline);
  const showAdOption =
    !snapshot.isFull &&
    !state.progress.entitlements.adFree &&
    adProvider.mode !== 'disabled';

  const handleFreeBetaRecovery = () => {
    unlockAudio();
    const txId = `free-beta-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const res = recoverHearts('free-beta', txId);
    if (res.changed && res.delta > 0) {
      triggerCelebration(
        buildHeartRecoveryEvent({
          kind: 'heart-free-gift',
          transactionId: txId,
          heartsAdded: res.delta,
          newBalance: res.hearts.current,
          maxHearts: res.hearts.max,
          isMsUi,
        }),
      );
      playSfx('xpEarned');
      vibrate('correct');
      onClose();
    }
  };

  const handleStartPractice = () => {
    playSfx('tap');
    vibrate('tap');
    onClose();
    navigate('/practice-hearts');
  };

  const handleStartAd = () => {
    if (!adAvailability.available || !snapshot.canClaimRewardedAd) return;
    // Unlock mobile Safari / Chrome audio synchronously inside the user's explicit Watch Ad tap
    unlockHouseAdAudio();
    unlockAudio();
    playSfx('tap');
    setFeedbackMsg(null);
    setAdSession(adProvider.createSession());
  };

  if (adSession) {
    const adOverlay = (
      <RewardedAdModal
        key={adSession.transactionId}
        session={adSession}
        provider={adProvider}
        reducedMotion={effectiveReducedMotion}
        soundEnabled={state.profile.sfxEnabled}
        onPlaySfx={playSfx}
        onComplete={handleAdComplete}
        onCancel={handleAdCancel}
      />
    );
    return typeof document !== 'undefined' ? createPortal(adOverlay, document.body) : adOverlay;
  }

  const modalContent = (
    <div
      className="hearts-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hearts-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hearts-modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="hearts-modal-title" style={{ fontSize: '1.2rem', margin: 0 }}>
            {isMsUi ? 'Nyawa Pembelajaran' : 'Learning Hearts'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={isMsUi ? 'Tutup' : 'Close'}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <RimauMascot
            size="sm"
            mood={snapshot.current === 0 ? 'incorrect' : snapshot.isFull ? 'cheering' : 'idle'}
          />
          <div style={{ display: 'grid', gap: '4px' }}>
            <strong style={{ fontSize: '1rem' }}>
              {snapshot.isUnlimited
                ? isMsUi
                  ? 'Nyawa Tanpa Had'
                  : 'Unlimited Hearts'
                : `${snapshot.current} / ${snapshot.max} ${isMsUi ? 'nyawa' : 'hearts'}`}
            </strong>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {contextMessage ??
                (snapshot.isFull
                  ? isMsUi
                    ? 'Nyawa anda penuh! Anda bersedia untuk pelajaran seterusnya.'
                    : 'Your hearts are full! You are ready for your next lesson.'
                  : isMsUi
                    ? `Setiap jawapan salah menolak 1 nyawa. +1 nyawa diisi semula setiap ${HEARTS_CONFIG.autoRefillMinutes} minit.`
                    : `Each wrong answer uses 1 heart. +1 heart refills automatically every ${HEARTS_CONFIG.autoRefillMinutes} minutes.`)}
            </p>
          </div>
        </div>

        <div className="hearts-row-icons" aria-label={`${snapshot.current} of ${snapshot.max} hearts`}>
          {Array.from({ length: snapshot.max }).map((_, i) => {
            const filled = snapshot.isUnlimited || i < snapshot.current;
            return (
              <span
                key={i}
                className={`heart-slot ${filled ? 'heart-slot--filled' : ''}`}
                aria-hidden="true"
              >
                <Heart size={20} fill={filled ? 'currentColor' : 'none'} />
              </span>
            );
          })}
        </div>

        {!snapshot.isFull && snapshot.formattedCountdown && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              fontSize: '0.86rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
            }}
          >
            <Clock size={15} aria-hidden="true" />
            <span>
              {isMsUi ? 'Nyawa seterusnya dalam' : 'Next heart refills in'}{' '}
              <strong>{snapshot.formattedCountdown}</strong>
            </span>
          </div>
        )}

        {feedbackMsg && (
          <div
            role="status"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--status-info-bg)',
              color: 'var(--status-info-ink)',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            {feedbackMsg}
          </div>
        )}

        {!snapshot.isFull && (
          <div style={{ display: 'grid', gap: '10px' }}>
            <button
              type="button"
              className="hearts-recovery-option hearts-recovery-option--primary"
              onClick={handleFreeBetaRecovery}
              id="hearts-free-beta-cta"
            >
              <div style={{ display: 'grid', gap: '2px' }}>
                <strong style={{ fontSize: '0.95rem', color: 'var(--brand-primary-ink)' }}>
                  <Gift size={15} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                  {isMsUi ? 'Pulihkan Nyawa Percuma (Beta)' : 'Free Heart Recovery Gift'}
                </strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {isMsUi
                    ? 'Tanpa had semasa Beta Tertutup · Tiada masa menunggu · Berfungsi luar talian'
                    : 'Unlimited during Private Beta · No cooldown · Keeps your lesson position'}
                </span>
              </div>
              <span className="badge badge-formal">+{HEARTS_CONFIG.freeBetaRecovery} ❤️</span>
            </button>

            <button
              type="button"
              className="hearts-recovery-option"
              onClick={handleStartPractice}
              id="hearts-practice-cta"
            >
              <div style={{ display: 'grid', gap: '2px' }}>
                <strong style={{ fontSize: '0.94rem' }}>
                  <Sparkles size={15} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                  {isMsUi ? 'Latihan Pantas (Percuma)' : 'Practice to Earn Hearts (Free)'}
                </strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {isMsUi
                    ? `Jawab ${HEARTS_CONFIG.practiceQuestionCount} soalan ringkas · Berfungsi luar talian`
                    : `Complete ${HEARTS_CONFIG.practiceQuestionCount} quick review questions · Works offline`}
                </span>
              </div>
              <span className="badge badge-formal">+{HEARTS_CONFIG.practiceRecovery} ❤️</span>
            </button>

            {showAdOption && (
              <button
                type="button"
                className="hearts-recovery-option"
                onClick={handleStartAd}
                disabled={!adAvailability.available || !snapshot.canClaimRewardedAd}
                id="hearts-rewarded-ad-cta"
                style={{
                  opacity: adAvailability.available && snapshot.canClaimRewardedAd ? 1 : 0.6,
                  cursor:
                    adAvailability.available && snapshot.canClaimRewardedAd
                      ? 'pointer'
                      : 'not-allowed',
                }}
              >
                <div style={{ display: 'grid', gap: '2px' }}>
                  <strong style={{ fontSize: '0.94rem' }}>
                    {isOnline ? (
                      <PlayCircle size={15} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                    ) : (
                      <WifiOff size={15} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                    )}
                    {adProvider.mode === 'simulated'
                      ? isMsUi
                        ? 'Tonton Iklan Ujian'
                        : 'Watch Test Ad Preview'
                      : isMsUi
                        ? 'Tonton Iklan Ringkas'
                        : 'Watch a Short Ad'}
                  </strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {!isOnline
                      ? isMsUi
                        ? 'Perlukan internet — guna Latihan Percuma luar talian'
                        : 'Needs internet — use Free Practice offline'
                      : snapshot.adCooldownSecondsRemaining > 0
                        ? `Available again in ${snapshot.adCooldownSecondsRemaining}s`
                        : snapshot.adClaimsRemainingToday === 0
                          ? 'Daily ad limit reached — use Free Practice'
                          : `${snapshot.adClaimsRemainingToday} remaining today · Optional`}
                  </span>
                </div>
                <span className="badge badge-conversational">+{HEARTS_CONFIG.rewardedAdRecovery} ❤️</span>
              </button>
            )}
          </div>
        )}

        <button type="button" className="btn btn-secondary" onClick={onClose} style={{ minHeight: '44px' }}>
          {isMsUi ? 'Teruskan' : 'Done'}
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
