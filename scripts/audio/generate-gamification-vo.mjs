#!/usr/bin/env node
/**
 * Generates clean, natural voice-over clips for LearnMalayLah gamification celebrations
 * using the existing zero-cost Gemini TTS provider (`Aoede` / `Kore`) into `/tmp/lml-gamif-vo/`.
 *
 * Run once during development; mixed with original music + SFX by `build-gamification-tracks.py`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { synthesizeClip } from './providers.mjs';

const OUT_DIR = '/tmp/lml-gamif-vo';
fs.mkdirSync(OUT_DIR, { recursive: true });

const CLIPS = [
  { id: 'streak-hebat', text: 'Hebat! Keep your streak going!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'streak-syabas', text: 'Syabas! Another day of learning!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'streak-milestone', text: 'Syabas! What an amazing milestone!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'heart-ad-reward', text: 'More hearts, more learning!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'heart-free-gift', text: "Let's keep going!", lang: 'en-US', voiceId: 'Aoede' },
  { id: 'heart-combo-bagus', text: 'Bagus!', lang: 'ms-MY', voiceId: 'Kore' },
  { id: 'heart-combo-hebat', text: 'Hebat!', lang: 'ms-MY', voiceId: 'Kore' },
  { id: 'heart-combo-great', text: "You're doing great!", lang: 'en-US', voiceId: 'Aoede' },
  { id: 'unit-complete', text: 'Tahniah! Unit complete!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'chapter-complete', text: 'Syabas! You completed the chapter!', lang: 'en-US', voiceId: 'Aoede' },
  // Celebration Experience V3 tracks
  { id: 'lesson-complete', text: 'Tahniah! Lesson complete!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'lesson-perfect', text: 'Sempurna! A perfect lesson!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'streak-legend', text: 'Luar biasa! You are unstoppable!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'speaking-milestone', text: 'Syabas! Great job speaking Malay!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'achievement-unlock', text: 'Hebat! New achievement unlocked!', lang: 'en-US', voiceId: 'Aoede' },
  { id: 'passport-stamp', text: 'Selamat datang! New passport stamp!', lang: 'en-US', voiceId: 'Aoede' },
];

for (const clip of CLIPS) {
  const wavPath = path.join(OUT_DIR, `${clip.id}.wav`);
  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 4000) {
    console.log(`[skip] ${clip.id}.wav already exists`);
    continue;
  }
  console.log(`[gen] ${clip.id} (${clip.voiceId}, ${clip.lang}): "${clip.text}"`);
  const result = await synthesizeClip({
    provider: 'gemini',
    text: clip.text,
    lang: clip.lang,
    voiceId: clip.voiceId,
    slow: false,
  });
  const tmpRaw = path.join(OUT_DIR, `${clip.id}.raw.${result.ext || 'mp3'}`);
  fs.writeFileSync(tmpRaw, result.buffer);
  // Trim silence and convert to 44.1kHz mono WAV for clean mixing
  execFileSync('ffmpeg', [
    '-y',
    '-i',
    tmpRaw,
    '-af',
    'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06,areverse,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-ar',
    '44100',
    '-ac',
    '1',
    wavPath,
  ], { stdio: 'ignore' });
  fs.unlinkSync(tmpRaw);
  const dur = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    wavPath,
  ], { encoding: 'utf8' }).trim();
  console.log(`  -> ${clip.id}.wav (${dur}s)`);
}

console.log('Done generating gamification voice-overs.');
