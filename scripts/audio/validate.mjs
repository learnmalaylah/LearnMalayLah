#!/usr/bin/env node
/**
 * LearnMalayLah Automated Audio Coverage & Integrity Validator
 *
 * Checks:
 *  - Missing audio references across all 30 lessons, 117 vocabulary items & spoken exercises
 *  - Missing, corrupted, too-short (<0.2s), or silent (max_volume < -45 dB) MP3 files
 *  - 100% Vocabulary audio coverage
 *  - 100% Spoken sentence/exercise audio coverage
 *  - 100% Listening & audio-to-picture exercise audio coverage
 *  - Production dist/audio/ availability (when --check-dist is passed or dist/ exists)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractCurriculumAudioInventory, loadTsDataModule } from './extract.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const checkDist = process.argv.includes('--check-dist');
const strict = !process.argv.includes('--report-only');

const inventory = extractCurriculumAudioInventory(ROOT_DIR);
const manifest = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/audioManifest.ts')).STATIC_AUDIO_MANIFEST;
const enMs = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/en-ms.ts')).enToMsCourse;
const msEn = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/ms-en.ts')).msToEnCourse;

const errors = [];
const warnings = [];

let vocabTotal = 0;
let vocabCovered = 0;
let spokenExTotal = 0;
let spokenExCovered = 0;
let listeningTotal = 0;
let listeningCovered = 0;

for (const course of [enMs, msEn]) {
  const expectedLang = course.id === 'en-to-ms' ? 'ms-MY' : 'en-US';
  for (const unit of course.units) {
    for (const lesson of unit.lessons) {
      if (lesson.status !== 'playable') continue;

      for (const vocab of lesson.vocabulary) {
        vocabTotal += 1;
        if (!vocab.audioId || !vocab.audioText) {
          errors.push(`Vocab ${vocab.id} (${lesson.id}) missing audioId/audioText`);
          continue;
        }
        if (vocab.audioLang !== expectedLang) {
          errors.push(`Vocab ${vocab.id} has audioLang ${vocab.audioLang}, expected ${expectedLang}`);
        }
        if (manifest[vocab.audioId]) {
          vocabCovered += 1;
        } else {
          errors.push(`Missing static MP3 for vocab ${vocab.id} (${vocab.audioId}: "${vocab.audioText}")`);
        }
      }

      for (const ex of lesson.exercises) {
        const isListening =
          ex.type === 'listening' ||
          ex.type === 'audio-to-picture' ||
          ex.type === 'guided-listening';
        if (isListening) listeningTotal += 1;

        if (ex.type !== 'word-match') {
          spokenExTotal += 1;
          if (!ex.audioId || !ex.audioText) {
            errors.push(`Exercise ${ex.id} (${ex.type}) missing audioId/audioText`);
            continue;
          }
          if (ex.audioLang !== expectedLang) {
            errors.push(`Exercise ${ex.id} has audioLang ${ex.audioLang}, expected ${expectedLang}`);
          }
          if (manifest[ex.audioId]) {
            spokenExCovered += 1;
            if (isListening) listeningCovered += 1;
          } else {
            errors.push(`Missing static MP3 for exercise ${ex.id} (${ex.audioId}: "${ex.audioText}")`);
          }
        }
      }
    }
  }
}

// Validate every unique clip in inventory & disk file health (ffprobe + ffmpeg volumedetect)
let validMp3s = 0;
let corruptMp3s = 0;
let silentMp3s = 0;
let missingDistMp3s = 0;
let totalBytes = 0;

const checkedFiles = new Set();
const distDir = path.join(ROOT_DIR, 'dist');
const inspectDist = checkDist || fs.existsSync(path.join(distDir, 'index.html'));

for (const item of inventory.items) {
  const entry = manifest[item.audioId];
  if (!entry) {
    if (!errors.some((e) => e.includes(item.audioId))) {
      errors.push(`Inventory clip ${item.audioId} (${item.lang}) missing from audioManifest.ts`);
    }
    continue;
  }

  const relPath = entry.src.replace(/^\.\//, '');
  const publicAbs = path.join(ROOT_DIR, 'public', relPath);
  if (!fs.existsSync(publicAbs)) {
    errors.push(`Manifest clip ${item.audioId} missing on disk: public/${relPath}`);
    continue;
  }

  if (inspectDist) {
    const distAbs = path.join(distDir, relPath);
    if (!fs.existsSync(distAbs)) {
      missingDistMp3s += 1;
      errors.push(`Production build missing audio asset: dist/${relPath}`);
    }
  }

  if (checkedFiles.has(publicAbs)) continue;
  checkedFiles.add(publicAbs);

  const stat = fs.statSync(publicAbs);
  totalBytes += stat.size;
  if (stat.size < 1000) {
    corruptMp3s += 1;
    errors.push(`MP3 file suspiciously small (${stat.size} B): public/${relPath}`);
    continue;
  }

  try {
    const durStr = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', publicAbs],
      { encoding: 'utf8' },
    ).trim();
    const duration = Number.parseFloat(durStr);
    if (!Number.isFinite(duration) || duration < 0.2) {
      corruptMp3s += 1;
      errors.push(`MP3 duration invalid (${durStr}s): public/${relPath}`);
      continue;
    }

    // Check max_volume via ffmpeg volumedetect (writes report to stderr)
    let volStderr = '';
    try {
      const res = execFileSync(
        'ffmpeg',
        ['-hide_banner', '-i', publicAbs, '-af', 'volumedetect', '-f', 'null', '-'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );
      volStderr = String(res || '');
    } catch (err) {
      volStderr = String(err.stderr || '');
    }
    const maxMatch = volStderr.match(/max_volume:\s*([-\d.]+)\s*dB/);
    if (maxMatch) {
      const maxDb = Number.parseFloat(maxMatch[1]);
      if (maxDb < -45) {
        silentMp3s += 1;
        errors.push(`MP3 appears silent (max_volume ${maxDb} dB): public/${relPath}`);
        continue;
      }
    }
    validMp3s += 1;
  } catch (err) {
    corruptMp3s += 1;
    errors.push(`MP3 failed ffprobe/ffmpeg validation (${err.message}): public/${relPath}`);
  }
}

// Also validate the 4 original house ad soundtracks (music + SFX + Aoede narration)
const HOUSE_AD_TRACKS = [
  'audio/ads/ad-heart-rescue.mp3',
  'audio/ads/ad-discover-malaysia.mp3',
  'audio/ads/ad-speak-with-confidence.mp3',
  'audio/ads/ad-streak-celebration.mp3',
];
let validAdTracks = 0;

for (const relPath of HOUSE_AD_TRACKS) {
  const publicAbs = path.join(ROOT_DIR, 'public', relPath);
  if (!fs.existsSync(publicAbs)) {
    errors.push(`House ad soundtrack missing on disk: public/${relPath}`);
    continue;
  }
  if (inspectDist) {
    const distAbs = path.join(distDir, relPath);
    if (!fs.existsSync(distAbs)) {
      missingDistMp3s += 1;
      errors.push(`Production build missing house ad soundtrack: dist/${relPath}`);
    }
  }
  const stat = fs.statSync(publicAbs);
  if (stat.size < 10_000) {
    errors.push(`House ad soundtrack suspiciously small (${stat.size} B): public/${relPath}`);
    continue;
  }
  try {
    const durStr = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', publicAbs],
      { encoding: 'utf8' },
    ).trim();
    const duration = Number.parseFloat(durStr);
    if (!Number.isFinite(duration) || duration < 4.5) {
      errors.push(`House ad soundtrack duration invalid (${durStr}s, expected >= 4.5s): public/${relPath}`);
      continue;
    }
    validAdTracks += 1;
  } catch (err) {
    errors.push(`House ad soundtrack failed ffprobe validation (${err.message}): public/${relPath}`);
  }
}

// Also validate all 16 pre-generated gamification celebration MP3 tracks (V3)
const GAMIFICATION_TRACKS = [
  'audio/gamification/streak-hebat.mp3',
  'audio/gamification/streak-syabas.mp3',
  'audio/gamification/streak-milestone.mp3',
  'audio/gamification/streak-legend.mp3',
  'audio/gamification/heart-ad-reward.mp3',
  'audio/gamification/heart-free-gift.mp3',
  'audio/gamification/heart-combo-bagus.mp3',
  'audio/gamification/heart-combo-hebat.mp3',
  'audio/gamification/heart-combo-great.mp3',
  'audio/gamification/lesson-complete.mp3',
  'audio/gamification/lesson-perfect.mp3',
  'audio/gamification/unit-complete.mp3',
  'audio/gamification/chapter-complete.mp3',
  'audio/gamification/speaking-milestone.mp3',
  'audio/gamification/achievement-unlock.mp3',
  'audio/gamification/passport-stamp.mp3',
];
let validGamifTracks = 0;

for (const relPath of GAMIFICATION_TRACKS) {
  const publicAbs = path.join(ROOT_DIR, 'public', relPath);
  if (!fs.existsSync(publicAbs)) {
    errors.push(`Gamification celebration audio missing on disk: public/${relPath}`);
    continue;
  }
  if (inspectDist) {
    const distAbs = path.join(distDir, relPath);
    if (!fs.existsSync(distAbs)) {
      missingDistMp3s += 1;
      errors.push(`Production build missing gamification audio: dist/${relPath}`);
    }
  }
  const stat = fs.statSync(publicAbs);
  if (stat.size < 5_000) {
    errors.push(`Gamification audio suspiciously small (${stat.size} B): public/${relPath}`);
    continue;
  }
  try {
    const durStr = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', publicAbs],
      { encoding: 'utf8' },
    ).trim();
    const duration = Number.parseFloat(durStr);
    if (!Number.isFinite(duration) || duration < 1.0) {
      errors.push(`Gamification audio duration invalid (${durStr}s): public/${relPath}`);
      continue;
    }
    validGamifTracks += 1;
  } catch (err) {
    errors.push(`Gamification audio failed ffprobe validation (${err.message}): public/${relPath}`);
  }
}

const pct = (n, d) => (d === 0 ? '100.0%' : `${((n / d) * 100).toFixed(1)}%`);

console.log('=== LearnMalayLah Audio Coverage & Integrity Report ===');
console.log(`Unique clips:       ${Object.keys(manifest).length}/${inventory.items.length} (${pct(Object.keys(manifest).length, inventory.items.length)})`);
console.log(`Vocabulary audio:   ${vocabCovered}/${vocabTotal} (${pct(vocabCovered, vocabTotal)})`);
console.log(`Exercise audio:     ${spokenExCovered}/${spokenExTotal} (${pct(spokenExCovered, spokenExTotal)})`);
console.log(`Listening audio:    ${listeningCovered}/${listeningTotal} (${pct(listeningCovered, listeningTotal)})`);
console.log(`House ad tracks:    ${validAdTracks}/${HOUSE_AD_TRACKS.length} (${pct(validAdTracks, HOUSE_AD_TRACKS.length)})`);
console.log(`Gamification MP3s:  ${validGamifTracks}/${GAMIFICATION_TRACKS.length} (${pct(validGamifTracks, GAMIFICATION_TRACKS.length)})`);
console.log(`Verified MP3s:      ${validMp3s} valid | ${corruptMp3s} corrupt | ${silentMp3s} silent | ${(totalBytes / 1024).toFixed(1)} KB total`);
if (inspectDist) {
  console.log(`Production dist/:   ${missingDistMp3s === 0 ? 'ALL PRESENT' : `${missingDistMp3s} MISSING`}`);
}
if (warnings.length > 0) {
  console.warn(`Warnings (${warnings.length}):`);
  for (const w of warnings) console.warn(` - ${w}`);
}

if (errors.length > 0) {
  console.error(`\nAudio validation found ${errors.length} issue(s):`);
  for (const e of errors.slice(0, 25)) console.error(` - ${e}`);
  if (errors.length > 25) console.error(` ... and ${errors.length - 25} more.`);
  if (strict) process.exit(1);
} else {
  console.log('Audio validation PASSED with 100% coverage and 0 errors.');
}
