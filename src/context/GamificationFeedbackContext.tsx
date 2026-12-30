import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { GamificationCelebrationOverlay } from '../components/GamificationCelebrationOverlay';
import {
  playGamificationAudio,
  stopGamificationAudio,
  unlockGamificationAudio,
} from '../engine/gamificationAudio';
import {
  createGamificationDeduper,
  type GamificationEvent,
} from '../engine/gamificationCoordinator';
import { useFeedback } from '../hooks/useFeedback';
import { useAppState } from './AppStateContext';

interface GamificationFeedbackContextValue {
  /** Enqueues a verified celebration event if not already triggered. Returns true if accepted. */
  triggerCelebration: (event: GamificationEvent) => boolean;
  /** Unlocks mobile celebration audio synchronously inside a user tap. */
  unlockAudio: () => void;
  /** Dismisses the currently active celebration and stops audio cleanly. */
  dismissCurrent: () => void;
  /** Clears all queued celebrations (e.g. on route change or reset). */
  clearAll: () => void;
  activeEvent: GamificationEvent | null;
}

const GamificationFeedbackContext = createContext<GamificationFeedbackContextValue | null>(null);

export function GamificationFeedbackProvider({ children }: { children: ReactNode }) {
  const { state, effectiveReducedMotion } = useAppState();
  const { vibrate } = useFeedback();
  const deduperRef = useRef(createGamificationDeduper());
  const [queue, setQueue] = useState<GamificationEvent[]>([]);

  const activeEvent = queue[0] ?? null;

  // Stop audio and clear active overlays cleanly if app is backgrounded
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopGamificationAudio();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Play synchronized pre-generated audio + haptics once per active event
  const playedEventIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!activeEvent) {
      playedEventIdRef.current = null;
      return;
    }
    if (playedEventIdRef.current === activeEvent.eventId) return;
    playedEventIdRef.current = activeEvent.eventId;

    playGamificationAudio(activeEvent.audioId, {
      enabled: state.profile.sfxEnabled,
      volume: state.profile.sfxVolume ?? 0.9,
    });

    if (activeEvent.type === 'daily-streak' || activeEvent.type === 'chapter-complete') {
      vibrate('achievement');
    } else if (activeEvent.type === 'unit-complete') {
      vibrate('lessonComplete');
    } else {
      vibrate('correct');
    }
  }, [activeEvent, state.profile.sfxEnabled, state.profile.sfxVolume, vibrate]);

  const triggerCelebration = useCallback(
    (event: GamificationEvent): boolean => {
      if (!event.previewMode && !state.profile.celebrationsEnabled) {
        return false;
      }
      if (!deduperRef.current.canTrigger(event)) {
        return false;
      }
      deduperRef.current.markTriggered(event);
      setQueue((prev) => {
        if (prev.some((e) => e.eventId === event.eventId)) return prev;
        // Non-blocking combo heart banner can replace another combo banner without stacking
        if (event.type === 'heart-combo-recovery') {
          return [...prev.filter((e) => e.type !== 'heart-combo-recovery'), event];
        }
        return [...prev, event];
      });
      return true;
    },
    [state.profile.celebrationsEnabled],
  );

  const dismissCurrent = useCallback(() => {
    stopGamificationAudio();
    setQueue((prev) => prev.slice(1));
  }, []);

  const clearAll = useCallback(() => {
    stopGamificationAudio();
    setQueue([]);
  }, []);

  const unlockAudio = useCallback(() => {
    unlockGamificationAudio();
  }, []);

  const value = useMemo<GamificationFeedbackContextValue>(
    () => ({
      triggerCelebration,
      unlockAudio,
      dismissCurrent,
      clearAll,
      activeEvent,
    }),
    [activeEvent, clearAll, dismissCurrent, triggerCelebration, unlockAudio],
  );

  return (
    <GamificationFeedbackContext.Provider value={value}>
      {children}
      <GamificationCelebrationOverlay
        event={activeEvent}
        reducedMotion={effectiveReducedMotion}
        soundEnabled={state.profile.sfxEnabled}
        onDismiss={dismissCurrent}
      />
    </GamificationFeedbackContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGamificationFeedback(): GamificationFeedbackContextValue {
  const ctx = useContext(GamificationFeedbackContext);
  if (!ctx) {
    // Graceful no-op fallback for isolated unit tests that don't mount the provider
    return {
      triggerCelebration: () => false,
      unlockAudio: () => {},
      dismissCurrent: () => {},
      clearAll: () => {},
      activeEvent: null,
    };
  }
  return ctx;
}
