import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const VOICE_PRESETS = {
  azure: {
    'ms-MY': {
      primary: { id: 'ms-MY-YasminNeural', label: 'Yasmin (Malaysian Female · Azure Neural)' },
      secondary: { id: 'ms-MY-OsmanNeural', label: 'Osman (Malaysian Male · Azure Neural)' },
    },
    'en-US': {
      primary: { id: 'en-US-JennyNeural', label: 'Jenny (English Female · Azure Neural)' },
      secondary: { id: 'en-GB-SoniaNeural', label: 'Sonia (British English Female · Azure Neural)' },
    },
  },
  gemini: {
    'ms-MY': {
      primary: { id: 'Kore', label: 'Kore (Warm Female · Gemini TTS)' },
      secondary: { id: 'Puck', label: 'Puck (Friendly Male · Gemini TTS)' },
    },
    'en-US': {
      primary: { id: 'Aoede', label: 'Aoede (Clear Female · Gemini TTS)' },
      secondary: { id: 'Charon', label: 'Charon (Clear Male · Gemini TTS)' },
    },
  },
  'google-cloud': {
    'ms-MY': {
      primary: { id: 'ms-MY-Wavenet-A', label: 'Malay WaveNet A (Female · Google Cloud)' },
      secondary: { id: 'ms-MY-Wavenet-B', label: 'Malay WaveNet B (Male · Google Cloud)' },
    },
    'en-US': {
      primary: { id: 'en-US-Neural2-F', label: 'English Neural2 F (Female · Google Cloud)' },
      secondary: { id: 'en-US-Neural2-D', label: 'English Neural2 D (Male · Google Cloud)' },
    },
  },
};

function escapeXml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function hasFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function transcodeWavToMp3IfAvailable(wavBuffer) {
  if (!hasFfmpeg()) {
    return { buffer: wavBuffer, ext: 'wav' };
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lml-audio-'));
  const inFile = path.join(tmpDir, 'in.wav');
  const outFile = path.join(tmpDir, 'out.mp3');
  try {
    fs.writeFileSync(inFile, wavBuffer);
    execFileSync(
      'ffmpeg',
      ['-y', '-i', inFile, '-ac', '1', '-ar', '24000', '-b:a', '48k', outFile],
      { stdio: 'ignore' },
    );
    const mp3Buffer = fs.readFileSync(outFile);
    return { buffer: mp3Buffer, ext: 'mp3' };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Official Microsoft Azure AI Speech REST API (SSML -> 24kHz 48kbps Mono MP3).
 * Never uses unofficial browser endpoints.
 */
async function synthesizeWithAzure({ text, lang, voiceId, slow = false }) {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION || 'southeastasia';
  if (!key) {
    throw new Error(
      'Missing AZURE_SPEECH_KEY environment variable. Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION before running Azure synthesis.',
    );
  }

  const rateAttr = slow ? '-25%' : '0%';
  const ssml = `<speak version="1.0" xml:lang="${lang}"><voice xml:lang="${lang}" name="${voiceId}"><prosody rate="${rateAttr}">${escapeXml(text)}</prosody></voice></speak>`;

  const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'LearnMalayLah-AudioPipeline/1.0',
    },
    body: ssml,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Azure Speech API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const arrayBuf = await res.arrayBuffer();
  return { buffer: Buffer.from(arrayBuf), ext: 'mp3' };
}

function wrapPcm16AsWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

const DEFAULT_GEMINI_TTS_MODELS = [
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
];

const exhaustedGeminiModels = new Set();

function buildGeminiParts(model, text, lang, slow) {
  const style =
    lang === 'ms-MY'
      ? slow
        ? 'Speak slowly, clearly, and warmly in authentic Malaysian Malay (ms-MY) for a beginner learner.'
        : 'Speak naturally, warmly, and clearly in authentic Malaysian Malay (ms-MY) as heard in everyday Malaysia.'
      : slow
        ? 'Speak slowly, clearly, and warmly in natural international English for a beginner learner.'
        : 'Speak clearly, warmly, and naturally in conversational English.';

  if (model.includes('3.8')) {
    return [{ text, speechMetadata: { style } }];
  }
  if (model.includes('3.1')) {
    const promptPrefix =
      lang === 'ms-MY'
        ? slow
          ? 'Say slowly and clearly in authentic Malaysian Malay:'
          : 'Say naturally in authentic Malaysian Malay:'
        : slow
          ? 'Say slowly and clearly in English:'
          : 'Say naturally in English:';
    return [{ text: `${promptPrefix} ${text}` }];
  }
  // gemini-2.5-*-preview-tts reliably emits audio with explicit verbatim read-aloud framing
  return [
    {
      text:
        lang === 'ms-MY'
          ? `Read the following Malaysian Malay phrase aloud naturally, without adding any extra words: ${text}`
          : `Read the following English phrase aloud naturally, without adding any extra words: ${text}`,
    },
  ];
}

/**
 * Official Google Gemini API Text-to-Speech.
 * Uses approved Kore (ms-MY) and Aoede (en-US) voices, accepting AQ.* and AIza* keys via x-goog-api-key.
 * Automatically steps through available free-tier Gemini TTS models if a model hits its daily quota.
 */
async function synthesizeWithGemini({ text, lang, voiceId, slow = false }) {
  const apiKey = (process.env.GEMINI_API_KEY_RAW || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'Missing GEMINI_API_KEY (or GEMINI_API_KEY_RAW) environment variable. Create a free API key in Google AI Studio.',
    );
  }

  const configuredModels = process.env.GEMINI_TTS_MODEL
    ? [process.env.GEMINI_TTS_MODEL]
    : DEFAULT_GEMINI_TTS_MODELS;

  const candidateModels = configuredModels.filter((m) => !exhaustedGeminiModels.has(m));
  if (candidateModels.length === 0) {
    throw new Error('All configured free-tier Gemini TTS models have reached their daily quota.');
  }

  let lastError = null;

  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const maxAttempts = 4;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const parts =
        attempt > 1 && !model.includes('3.8')
          ? [{ text: `Say aloud: "${text}"` }]
          : buildGeminiParts(model, text, lang, slow);

      const payload = {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceId,
              },
            },
          },
        },
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const json = await res.json();
        const part = json?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData?.data);
        if (!part) {
          lastError = new Error(`Gemini TTS (${model}) returned no inline audio data.`);
          if (attempt < 3) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            continue;
          }
          break;
        }

        const rawBuf = Buffer.from(part.inlineData.data, 'base64');
        const mime = String(part.inlineData.mimeType || '').toLowerCase();
        if (mime.includes('mpeg') || mime.includes('mp3')) {
          return { buffer: rawBuf, ext: 'mp3', model };
        }
        const hasRiffHeader = rawBuf.length >= 4 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
        const wavBuf = hasRiffHeader ? rawBuf : wrapPcm16AsWav(rawBuf, 24000, 1, 16);
        const transcoded = transcodeWavToMp3IfAvailable(wavBuf);
        return { ...transcoded, model };
      }

      const errText = await res.text().catch(() => '');
      const isRateLimit = res.status === 429;
      const isDailyQuota =
        /PerDay|GenerateRequestsPerDay|generate_content_free_tier_requests|daily/i.test(errText) &&
        !/PerMinute/i.test(errText);

      if (isRateLimit && isDailyQuota) {
        console.log(`Gemini model "${model}" reached free-tier daily quota; trying next model...`);
        exhaustedGeminiModels.add(model);
        lastError = new Error(`Gemini TTS (${model}) daily quota reached.`);
        break;
      }

      if (isRateLimit && attempt < maxAttempts) {
        const retryMatch =
          errText.match(/retry in\s+([\d.]+)s/i) || errText.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
        const waitSec = retryMatch ? Math.min(65, Math.ceil(Number(retryMatch[1])) + 2) : attempt * 15;
        console.log(`Gemini TTS (${model}) per-minute pause (${attempt}/${maxAttempts}); waiting ${waitSec}s...`);
        await new Promise((resolve) => setTimeout(resolve, waitSec * 1000));
        continue;
      }

      lastError = new Error(`Gemini TTS API error (${model}, ${res.status}): ${errText.slice(0, 280)}`);
      break;
    }
  }

  throw lastError || new Error('Gemini TTS synthesis failed across all available models.');
}

/**
 * Official Google Cloud Text-to-Speech REST API (WaveNet / Neural2 -> MP3).
 */
async function synthesizeWithGoogleCloud({ text, lang, voiceId, slow = false }) {
  const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Missing GOOGLE_CLOUD_TTS_API_KEY environment variable. Set GOOGLE_CLOUD_TTS_API_KEY before running Google Cloud TTS.',
    );
  }

  const endpoint = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    input: { text },
    voice: {
      languageCode: lang,
      name: voiceId,
    },
    audioConfig: {
      audioEncoding: 'MP3',
      speakingRate: slow ? 0.75 : 0.96,
      sampleRateHertz: 24000,
    },
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Cloud TTS error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const json = await res.json();
  if (!json.audioContent) {
    throw new Error('Google Cloud TTS returned empty audioContent.');
  }

  return { buffer: Buffer.from(json.audioContent, 'base64'), ext: 'mp3' };
}

export function resolveVoiceConfig(provider, lang, variant = 'primary') {
  const providerConfig = VOICE_PRESETS[provider];
  if (!providerConfig) {
    throw new Error(
      `Unsupported AUDIO_PROVIDER "${provider}". Supported providers: azure, gemini, google-cloud.`,
    );
  }
  const langConfig = providerConfig[lang] || providerConfig['ms-MY'];
  return langConfig[variant] || langConfig.primary;
}

export async function synthesizeClip({ provider, text, lang, voiceId, slow = false }) {
  const voice = voiceId || resolveVoiceConfig(provider, lang, 'primary').id;
  switch (provider) {
    case 'azure':
      return synthesizeWithAzure({ text, lang, voiceId: voice, slow });
    case 'gemini':
      return synthesizeWithGemini({ text, lang, voiceId: voice, slow });
    case 'google-cloud':
      return synthesizeWithGoogleCloud({ text, lang, voiceId: voice, slow });
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}
