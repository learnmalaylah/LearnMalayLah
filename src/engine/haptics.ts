export type HapticPattern =
  | 'tap'
  | 'select'
  | 'correct'
  | 'incorrect'
  | 'comboMilestone'
  | 'lessonComplete'
  | 'achievement';

export interface HapticProvider {
  name: string;
  isSupported: () => boolean;
  trigger: (pattern: HapticPattern) => boolean;
}

export interface HapticSupportInfo {
  supported: boolean;
  providerName: string;
  note: string;
}

const VIBRATION_PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 8,
  select: 10,
  correct: [14, 28, 22],
  incorrect: [24],
  comboMilestone: [18, 32, 24, 32, 34],
  lessonComplete: [20, 40, 22, 40, 46],
  achievement: [24, 42, 44],
};

function hasNavigatorVibrate(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  );
}

const webVibrationProvider: HapticProvider = {
  name: 'web-vibration-api',
  isSupported: hasNavigatorVibrate,
  trigger: (pattern: HapticPattern) => {
    if (!hasNavigatorVibrate()) return false;
    try {
      return Boolean(navigator.vibrate(VIBRATION_PATTERNS[pattern]));
    } catch {
      return false;
    }
  },
};

let activeProvider: HapticProvider = webVibrationProvider;

/**
 * Registers a future native mobile haptic bridge (e.g., Capacitor / iOS Core Haptics / Android)
 * without changing any call sites across the application.
 */
export function registerHapticProvider(provider: HapticProvider | null): void {
  activeProvider = provider ?? webVibrationProvider;
}

export function getHapticSupport(): HapticSupportInfo {
  const supported = activeProvider.isSupported();
  if (activeProvider.name !== 'web-vibration-api' && supported) {
    return {
      supported: true,
      providerName: activeProvider.name,
      note: 'Native device haptics enabled.',
    };
  }
  if (supported) {
    return {
      supported: true,
      providerName: 'web-vibration-api',
      note: 'Browser Vibration API detected (supported on most Android browsers; desktop browsers and iOS Safari generally ignore vibration).',
    };
  }
  return {
    supported: false,
    providerName: activeProvider.name,
    note: 'Vibration API is unavailable on this browser or device (common on desktop browsers and iOS Safari).',
  };
}

export function triggerHaptic(pattern: HapticPattern, enabled: boolean = true): boolean {
  if (!enabled) return false;
  if (!activeProvider.isSupported()) return false;
  return activeProvider.trigger(pattern);
}
