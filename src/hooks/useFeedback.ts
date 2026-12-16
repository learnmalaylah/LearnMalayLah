import { useCallback } from 'react';
import { useAppState } from '../context/AppStateContext';
import { triggerHaptic, type HapticPattern } from '../engine/haptics';
import { playSoundEffect, type SoundEffectId } from '../engine/soundEffects';
import { isLessonSpeechActive } from '../engine/speech';

/**
 * Unified user-preference-aware feedback hook combining original SFX,
 * haptics, mascot animation toggles, and reduced-motion flags.
 */
export function useFeedback() {
  const { state, effectiveReducedMotion } = useAppState();
  const {
    sfxEnabled,
    sfxVolume,
    hapticsEnabled,
    mascotAnimationsEnabled,
    celebrationsEnabled,
  } = state.profile;

  const playSfx = useCallback(
    (id: SoundEffectId, comboCount: number = 1) =>
      playSoundEffect(id, {
        enabled: sfxEnabled,
        volume: sfxVolume,
        comboCount,
        isSpeechPlaying: isLessonSpeechActive(),
      }),
    [sfxEnabled, sfxVolume],
  );

  const vibrate = useCallback(
    (pattern: HapticPattern) => triggerHaptic(pattern, hapticsEnabled),
    [hapticsEnabled],
  );

  return {
    playSfx,
    vibrate,
    animationsActive: mascotAnimationsEnabled && !effectiveReducedMotion,
    celebrationsActive: celebrationsEnabled && !effectiveReducedMotion,
    effectiveReducedMotion,
    sfxEnabled,
    sfxVolume,
    hapticsEnabled,
    mascotAnimationsEnabled,
    celebrationsEnabled,
  };
}
