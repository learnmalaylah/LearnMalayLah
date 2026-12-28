#!/usr/bin/env node
/**
 * LearnMalayLah Acoustic Phrase Alignment Generator
 *
 * Uses ffmpeg `silencedetect` to measure ACTUAL acoustic speech-segment boundaries
 * for every guided-listening clip:
 *  - When measured speech intervals cleanly match the clip's dialogue turns or
 *    sentence-level phrases, emits `mode: 'verified-phrase'` with real timestamps.
 *  - Never fabricates evenly spaced word timestamps.
 *  - Clips without clean measured multi-phrase pauses are recorded honestly as
 *    `mode: 'static-transcript'`.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTsDataModule } from './extract.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

function getDurationSec(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', filePath],
    { encoding: 'utf8' },
  ).trim();
  const val = Number.parseFloat(out);
  return Number.isFinite(val) ? Number(val.toFixed(2)) : 0;
}

function detectSpeechSegments(filePath, durationSec, noiseDb = '-34dB', minSilence = 0.22) {
  const res = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-i', filePath, '-af', `silencedetect=noise=${noiseDb}:d=${minSilence}`, '-f', 'null', '-'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const stderr = String(res.stderr || '');

  const silences = [];
  let pendingStart = null;
  for (const line of stderr.split('\n')) {
    const startMatch = line.match(/silence_start:\s*([\d.]+)/);
    if (startMatch) {
      pendingStart = Number.parseFloat(startMatch[1]);
    }
    const endMatch = line.match(/silence_end:\s*([\d.]+)/);
    if (endMatch) {
      const endVal = Number.parseFloat(endMatch[1]);
      silences.push({ start: pendingStart ?? 0, end: endVal });
      pendingStart = null;
    }
  }
  if (pendingStart !== null) {
    silences.push({ start: pendingStart, end: durationSec });
  }

  const speech = [];
  let cursor = 0;
  for (const s of silences) {
    if (s.start - cursor >= 0.2) {
      speech.push({
        startSec: Number(cursor.toFixed(2)),
        endSec: Number(s.start.toFixed(2)),
      });
    }
    cursor = Math.max(cursor, s.end);
  }
  if (durationSec - cursor >= 0.2) {
    speech.push({
      startSec: Number(cursor.toFixed(2)),
      endSec: Number(durationSec.toFixed(2)),
    });
  }
  return speech;
}

function splitSentences(text) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function main() {
  const enMs = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/en-ms.ts')).enToMsCourse;
  const msEn = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/ms-en.ts')).msToEnCourse;
  const manifest = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/audioManifest.ts')).STATIC_AUDIO_MANIFEST;

  const guidedExercises = [];
  for (const course of [enMs, msEn]) {
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        if (lesson.status !== 'playable') continue;
        for (const ex of lesson.exercises) {
          if (ex.type === 'guided-listening' && ex.audioId) {
            guidedExercises.push(ex);
          }
        }
      }
    }
  }

  const alignments = {};
  let verifiedPhraseCount = 0;
  let staticCount = 0;

  for (const ex of guidedExercises) {
    if (alignments[ex.audioId]) continue;
    const entry = manifest[ex.audioId];
    if (!entry) continue;
    const absPath = path.join(ROOT_DIR, 'public', entry.src.replace(/^\.\//, ''));
    if (!fs.existsSync(absPath)) continue;

    const durationSec = getDurationSec(absPath);
    const targetPhrases =
      ex.dialogueLines && ex.dialogueLines.length > 1
        ? ex.dialogueLines.map((l) => l.text.trim())
        : splitSentences(ex.transcript);

    let matchedSegments = null;
    if (targetPhrases.length >= 2) {
      // Measure real acoustic silences; when a speaker takes a brief breath inside a turn,
      // select the longest (N-1) internal pauses >= 0.24s to split into N exact acoustic turns.
      for (const [noise, minDur] of [
        ['-34dB', 0.22],
        ['-30dB', 0.18],
        ['-28dB', 0.16],
        ['-26dB', 0.15],
      ]) {
        const speech = detectSpeechSegments(absPath, durationSec, noise, minDur);
        if (speech.length === targetPhrases.length) {
          matchedSegments = targetPhrases.map((text, idx) => ({
            text,
            startSec: speech[idx].startSec,
            endSec: speech[idx].endSec,
          }));
          break;
        }
        if (speech.length > targetPhrases.length) {
          // Compute internal gaps between consecutive speech chunks
          const gaps = [];
          for (let i = 0; i < speech.length - 1; i += 1) {
            const gapDur = speech[i + 1].startSec - speech[i].endSec;
            gaps.push({ idx: i, gapDur });
          }
          const needed = targetPhrases.length - 1;
          const topGaps = [...gaps]
            .sort((a, b) => b.gapDur - a.gapDur)
            .slice(0, needed);
          if (topGaps.every((g) => g.gapDur >= 0.24)) {
            const splitIndices = topGaps.map((g) => g.idx).sort((a, b) => a - b);
            const merged = [];
            let segStart = speech[0].startSec;
            for (const splitAfter of splitIndices) {
              merged.push({ startSec: segStart, endSec: speech[splitAfter].endSec });
              segStart = speech[splitAfter + 1].startSec;
            }
            merged.push({ startSec: segStart, endSec: speech[speech.length - 1].endSec });
            matchedSegments = targetPhrases.map((text, idx) => ({
              text,
              startSec: merged[idx].startSec,
              endSec: merged[idx].endSec,
            }));
            break;
          }
        }
      }
    }

    if (matchedSegments) {
      verifiedPhraseCount += 1;
      alignments[ex.audioId] = {
        audioId: ex.audioId,
        mode: 'verified-phrase',
        durationSec,
        method: 'ffmpeg-silencedetect-phrase-boundaries',
        segments: matchedSegments,
      };
    } else {
      staticCount += 1;
      alignments[ex.audioId] = {
        audioId: ex.audioId,
        mode: 'static-transcript',
        durationSec,
        method: 'no-fabricated-timestamps',
        segments: [],
      };
    }
  }

  const outPath = path.join(ROOT_DIR, 'src', 'curriculum', 'audioAlignments.ts');
  const source = `// AUTO-GENERATED by scripts/audio/align-phrases.mjs — verified acoustic boundaries only.
// Never contains fabricated evenly spaced word estimates.

export type AlignmentMode = 'verified-word' | 'verified-phrase' | 'static-transcript';

export interface AlignedSegment {
  text: string;
  startSec: number;
  endSec: number;
}

export interface AudioAlignmentRecord {
  audioId: string;
  mode: AlignmentMode;
  durationSec: number;
  method: string;
  segments: AlignedSegment[];
}

export const AUDIO_ALIGNMENTS: Record<string, AudioAlignmentRecord> = ${JSON.stringify(alignments, null, 2)};

export function getAudioAlignment(audioId?: string): AudioAlignmentRecord | undefined {
  if (!audioId) return undefined;
  return AUDIO_ALIGNMENTS[audioId];
}
`;

  fs.writeFileSync(outPath, source, 'utf8');
  console.log('=== LearnMalayLah Acoustic Phrase Alignment Report ===');
  console.log(`Guided listening clips analyzed: ${Object.keys(alignments).length}`);
  console.log(`Verified phrase-level aligned:   ${verifiedPhraseCount}`);
  console.log(`Static transcript (honest):      ${staticCount}`);
}

main();
