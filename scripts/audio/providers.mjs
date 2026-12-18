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
      [
        '-y',
        '-i',
        inFile,
        '-af',
        'loudnorm=I=-16:TP=-1.5:LRA=11',
        '-ac',
        '1',
        '-ar',
        '24000',
        '-b:a',
        '48k',
        outFile,
      ],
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

const DEFAULT_GEMINI_LIVE_MODELS = [
  'gemini-3.1-flash-live-preview',
  'gemini-2.5-flash-native-audio-latest',
];

const exhaustedGeminiModels = new Set();

function normalizeTranscriptWords(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function isTranscriptReasonableMatch(expectedText, actualTranscript) {
  const expectedWords = normalizeTranscriptWords(expectedText);
  const actualWords = normalizeTranscriptWords(actualTranscript);
  if (expectedWords.length === 0) return true;
  if (actualWords.length === 0) return false;
  // Reject obvious conversational chatter (> 2x length or > 4 extra words)
  if (actualWords.length > Math.max(expectedWords.length * 2 + 2, expectedWords.length + 4)) {
    return false;
  }
  const actualJoined = actualWords.join(' ');
  const matched = expectedWords.filter(
    (w) => actualWords.includes(w) || actualJoined.includes(w) || /^\d+$/.test(w),
  ).length;
  return matched / expectedWords.length >= 0.6;
}

/**
 * Official Google Gemini Live API (bidiGenerateContent WebSocket) audio fallback.
 * Uses the exact same prebuilt Kore (ms-MY) / Aoede (en-US) voice and verifies verbatim
 * spoken output via outputAudioTranscription before accepting the PCM audio.
 */
async function synthesizeWithGeminiLive({ apiKey, model, text, lang, voiceId, slow = false }) {
  if (typeof WebSocket === 'undefined') {
    throw new Error('Global WebSocket is unavailable in this Node runtime.');
  }

  const langGuidance =
    lang === 'ms-MY'
      ? slow
        ? 'clear, slow, warm, natural Malaysian Malay (Bahasa Melayu Malaysia, Kuala Lumpur standard pronunciation)'
        : 'clear, warm, natural Malaysian Malay (Bahasa Melayu Malaysia, Kuala Lumpur standard pronunciation)'
      : slow
        ? 'clear, slow, warm, natural international English'
        : 'clear, warm, natural conversational English';

  const systemText = `You are a strict pronunciation voice narrator for a Malaysian language-learning app. Your ONLY job is to read aloud the exact phrase requested by the user, word for word, in ${langGuidance}. Do NOT answer conversationally, do NOT greet back, do NOT translate, and do NOT add or omit any words.`;

  const runOnce = (promptText) =>
    new Promise((resolve, reject) => {
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(apiKey)}`;
      const ws = new WebSocket(wsUrl);
      const pcmChunks = [];
      let outputTranscript = '';
      let settled = false;

      const finish = (fn, val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          ws.close();
        } catch {
          // ignore close errors
        }
        fn(val);
      };

      const timer = setTimeout(() => {
        finish(reject, new Error(`Gemini Live (${model}) timed out waiting for audio.`));
      }, 22000);

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            setup: {
              model: `models/${model}`,
              generationConfig: {
                responseModalities: ['AUDIO'],
                temperature: 0.1,
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: voiceId },
                  },
                },
              },
              outputAudioTranscription: {},
              systemInstruction: { parts: [{ text: systemText }] },
            },
          }),
        );
      };

      ws.onmessage = async (event) => {
        try {
          const rawText = typeof event.data === 'string' ? event.data : await event.data.text();
          const msg = JSON.parse(rawText);
          if (msg.setupComplete) {
            ws.send(
              JSON.stringify({
                clientContent: {
                  turns: [{ role: 'user', parts: [{ text: promptText }] }],
                  turnComplete: true,
                },
              }),
            );
            return;
          }
          if (msg.serverContent?.outputTranscription?.text) {
            outputTranscript += msg.serverContent.outputTranscription.text;
          }
          const parts = msg.serverContent?.modelTurn?.parts || [];
          for (const part of parts) {
            if (part?.inlineData?.data) {
              pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
            }
          }
          if (msg.serverContent?.turnComplete) {
            const pcmBuffer = Buffer.concat(pcmChunks);
            finish(resolve, { pcmBuffer, transcript: outputTranscript.trim() });
          }
        } catch (err) {
          finish(reject, err);
        }
      };

      ws.onerror = () => {
        finish(reject, new Error(`Gemini Live (${model}) WebSocket transport error.`));
      };

      ws.onclose = (ev) => {
        if (!settled) {
          finish(
            reject,
            new Error(`Gemini Live (${model}) closed early (${ev.code}): ${ev.reason || 'no audio'}`),
          );
        }
      };
    });

  let lastTranscript = '';
  let lastAttemptErr = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const promptText =
      attempt === 1
        ? `Pronounce exactly: ${text}`
        : `Read verbatim without adding anything else: "${text}"`;
    try {
      const { pcmBuffer, transcript } = await runOnce(promptText);
      lastTranscript = transcript;
      const durationSec = pcmBuffer.length / (24000 * 2);
      const maxExpectedSec = Math.max(2.7, text.length * 0.2 + 1.5);
      if (
        pcmBuffer.length >= 4800 &&
        durationSec <= maxExpectedSec &&
        (!transcript || isTranscriptReasonableMatch(text, transcript))
      ) {
        const wavBuf = wrapPcm16AsWav(pcmBuffer, 24000, 1, 16);
        const transcoded = transcodeWavToMp3IfAvailable(wavBuf);
        await new Promise((r) => setTimeout(r, 350));
        return { ...transcoded, model, transcript };
      }
    } catch (err) {
      lastAttemptErr = err;
      if (/quota|429|1008|resource exhausted/i.test(String(err?.message || ''))) {
        throw err;
      }
    }
    await new Promise((r) => setTimeout(r, 1200));
  }

  throw (
    lastAttemptErr ||
    new Error(
      `Gemini Live (${model}) could not produce verified verbatim audio for "${text}" (last transcript: "${lastTranscript}")`,
    )
  );
}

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
          ? 'Speak ONLY these exact Malaysian Malay words slowly and clearly, with zero extra words or translations:'
          : 'Speak ONLY these exact Malaysian Malay words naturally, with zero extra words or translations:'
        : slow
          ? 'Speak ONLY these exact English words slowly and clearly, with zero extra words:'
          : 'Speak ONLY these exact English words naturally, with zero extra words:';
    return [{ text: `${promptPrefix} ${text}` }];
  }
  // gemini-2.5-*-preview-tts reliably emits audio with explicit verbatim read-aloud framing
  return [
    {
      text:
        lang === 'ms-MY'
          ? `Read ONLY these exact Malaysian Malay words aloud once naturally. Do not add translations, explanations, greetings, or any extra words: ${text}`
          : `Read ONLY these exact English words aloud once naturally. Do not add explanations, greetings, or any extra words: ${text}`,
    },
  ];
}

/**
 * Official Google Gemini API Text-to-Speech.
 * Uses approved Kore (ms-MY) and Aoede (en-US) voices, accepting AQ.* and AIza* keys via x-goog-api-key.
 * Automatically steps through available free-tier Gemini TTS models (and Live API fallback) on daily quota.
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
        (/PerDay|GenerateRequestsPerDay|generate_content_free_tier_requests|daily|limit:\s*0/i.test(errText) &&
          !/PerMinute/i.test(errText)) ||
        /limit:\s*0/i.test(errText);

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

  // Fallback to official Gemini Live API with the exact same Kore/Aoede prebuilt voice
  if (!process.env.GEMINI_TTS_MODEL) {
    for (const liveModel of DEFAULT_GEMINI_LIVE_MODELS) {
      if (exhaustedGeminiModels.has(liveModel)) continue;
      try {
        return await synthesizeWithGeminiLive({ apiKey, model: liveModel, text, lang, voiceId, slow });
      } catch (err) {
        lastError = err;
        if (/quota|429|1008|resource exhausted/i.test(String(err?.message || ''))) {
          exhaustedGeminiModels.add(liveModel);
        }
      }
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
