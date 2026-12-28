/**
 * Feature-detected Web Audio Session API helper (Safari 16.4+ / iOS 17+).
 *
 * Setting `navigator.audioSession.type = 'playback'` hints to iOS that user-initiated
 * educational pronunciation audio and lesson chimes should play through the media speaker
 * even when the hardware Ring/Silent switch is on, while still respecting volume and
 * in-app Sound Settings.
 *
 * Also called immediately after releasing the microphone (`getUserMedia`) so iOS exits
 * `play-and-record` (earpiece / attenuated playback) and restores normal speaker output.
 *
 * On browsers/OSes that do not implement `navigator.audioSession`, this is a safe no-op.
 */

interface NavigatorWithAudioSession extends Navigator {
  audioSession?: {
    type: 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';
  };
}

export function isAudioSessionApiSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithAudioSession;
  return Boolean(nav.audioSession && typeof nav.audioSession === 'object' && 'type' in nav.audioSession);
}

export function ensurePlaybackAudioSession(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithAudioSession;
  if (!nav.audioSession) return false;
  try {
    if (nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
    return nav.audioSession.type === 'playback';
  } catch {
    return false;
  }
}
