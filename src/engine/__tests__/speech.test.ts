import { describe, expect, it } from 'vitest';
import { selectBestVoice } from '../speech';

function fakeVoice(name: string, lang: string, isDefault = false): SpeechSynthesisVoice {
  return {
    name,
    lang,
    default: isDefault,
    localService: true,
    voiceURI: name,
  };
}

describe('audio voice ranking', () => {
  it('prefers neural/natural ms-MY voices over compact/eSpeak Malay voices and ignores id-ID', () => {
    const voices = [
      fakeVoice('Indonesian Neural', 'id-ID'),
      fakeVoice('espeak-ms', 'ms-MY', true),
      fakeVoice('Microsoft Yasmin Online (Natural) - Malay (Malaysia)', 'ms-MY'),
      fakeVoice('Amira Compact', 'ms-MY'),
    ];

    const best = selectBestVoice(voices, 'ms-MY');
    expect(best?.name).toBe('Microsoft Yasmin Online (Natural) - Malay (Malaysia)');
  });

  it('returns undefined when no Malay voice is present instead of falling back to Indonesian', () => {
    const voices = [
      fakeVoice('Google Bahasa Indonesia', 'id-ID'),
      fakeVoice('Samantha', 'en-US'),
    ];

    expect(selectBestVoice(voices, 'ms-MY')).toBeUndefined();
  });

  it('prefers natural/enhanced English voices over compact voices', () => {
    const voices = [
      fakeVoice('espeak-en', 'en-US', true),
      fakeVoice('Google US English', 'en-US'),
      fakeVoice('Microsoft Jenny Online (Natural)', 'en-US'),
    ];

    const best = selectBestVoice(voices, 'en-US');
    expect(best?.name).toBe('Microsoft Jenny Online (Natural)');
  });
});
