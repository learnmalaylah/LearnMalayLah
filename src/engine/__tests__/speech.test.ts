import { afterEach, describe, expect, it, vi } from 'vitest';
import { playLessonAudio, selectBestVoice, stopSpeech } from '../speech';

function fakeVoice(name: string, lang: string, isDefault = false): SpeechSynthesisVoice {
  return {
    name,
    lang,
    default: isDefault,
    localService: true,
    voiceURI: name,
  };
}

afterEach(() => {
  stopSpeech();
  vi.restoreAllMocks();
});

describe('audio voice ranking & mobile playback engine', () => {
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

  it('plays static Kore/Aoede MP3 clips at normal (1.0x) and slow (0.72x) speeds without overlapping', () => {
    const playSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'play')
      .mockImplementation(() => Promise.resolve());
    const pauseSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => undefined);

    const onStart1 = vi.fn();
    const onEnd1 = vi.fn();
    const res1 = playLessonAudio({
      audioId: 'ms-my-selamat-pagi',
      text: 'Selamat pagi',
      lang: 'ms-MY',
      slow: false,
      onStart: onStart1,
      onEnd: onEnd1,
    });

    expect(res1.ok).toBe(true);
    expect(res1.source).toBe('static');
    expect(onStart1).toHaveBeenCalledTimes(1);
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Starting a second clip at slow speed must stop the first cleanly (zero overlap)
    const onStart2 = vi.fn();
    const res2 = playLessonAudio({
      audioId: 'en-us-good-morning',
      text: 'Good morning',
      lang: 'en-US',
      slow: true,
      onStart: onStart2,
    });

    expect(res2.ok).toBe(true);
    expect(res2.source).toBe('static');
    expect(onEnd1).toHaveBeenCalledTimes(1);
    expect(pauseSpy).toHaveBeenCalled();
    expect(onStart2).toHaveBeenCalledTimes(1);
  });

  it('does not silently fall back to robotic browser TTS for ungenerated audioIds', () => {
    const onEnd = vi.fn();
    const res = playLessonAudio({
      audioId: 'ms-my-not-in-manifest-yet',
      text: 'Test',
      lang: 'ms-MY',
      onEnd,
    });

    expect(res.ok).toBe(false);
    expect(res.source).toBe('pending-recording');
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
