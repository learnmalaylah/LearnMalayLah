export interface SpeechAvailability {
  supported: boolean;
  hasMalayVoice: boolean;
  hasEnglishVoice: boolean;
}

export function getSpeechAvailability(): SpeechAvailability {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { supported: false, hasMalayVoice: false, hasEnglishVoice: false };
  }

  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const hasMalayVoice = voices.some((v) => v.lang.toLowerCase().startsWith('ms'));
  const hasEnglishVoice = voices.some((v) => v.lang.toLowerCase().startsWith('en'));

  return {
    supported: true,
    hasMalayVoice,
    hasEnglishVoice,
  };
}

/**
 * Provisional AED 0 device TTS preview using browser Web Speech API.
 * Always paired with visible text transcripts in UI; fails gracefully when unavailable.
 */
export function speakText(
  text: string,
  lang: 'ms-MY' | 'en-US' = 'ms-MY',
  rate: number = 0.95,
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = Math.min(1.2, Math.max(0.6, rate));

    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const targetPrefix = lang.split('-')[0].toLowerCase();
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancellation failures in constrained browsers
    }
  }
}
