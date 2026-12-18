#!/usr/bin/env node
/**
 * LearnMalayLah Automated Audio Spoken-Content Accuracy Auditor
 *
 * Audits every static MP3 recording against its canonical expectedSpokenText:
 *  1. Structural checks: file presence, ffprobe duration, abnormal duration vs text length,
 *     lockfile text drift, conflicting audioText across curriculum references.
 *  2. Automated speech transcription via free-tier Gemini (gemini-2.5-flash, batched
 *     10 clips per call using GEMINI_API_KEY_RAW via x-goog-api-key) — supporting evidence
 *     for flagging extra words, missing words, repetition, wrong language, or wrong content.
 *
 * Writes structured JSON report to src/curriculum/audioAuditReport.json (consumed ONLY
 * by the lazy dev-only Audio Review Lab at /#/audio-review).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractCurriculumAudioInventory, loadTsDataModule } from './extract.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const REPORT_PATH = path.join(ROOT_DIR, 'src', 'curriculum', 'audioAuditReport.json');
const LOCKFILE_PATH = path.join(ROOT_DIR, 'scripts', 'audio', 'audio-lock.json');

const skipTranscribe = process.argv.includes('--no-transcribe');
const onlyIdsArg = process.argv.find((a) => a.startsWith('--only='));
const onlyIds = onlyIdsArg
  ? new Set(onlyIdsArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
  : null;

function normalizeForCompare(str) {
  return String(str || '')
    .toLowerCase()
    .replaceAll('’', "'")
    .replaceAll('‘', "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(str) {
  const norm = normalizeForCompare(str);
  return norm ? norm.split(' ') : [];
}

function getDurationSec(filePath) {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', filePath],
      { encoding: 'utf8' },
    ).trim();
    const val = Number.parseFloat(out);
    return Number.isFinite(val) ? Number(val.toFixed(2)) : null;
  } catch {
    return null;
  }
}

function collectExactReferences() {
  const enMs = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/en-ms.ts')).enToMsCourse;
  const msEn = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/ms-en.ts')).msToEnCourse;

  const refsById = new Map();
  const addRef = (audioId, text, lessonId, label) => {
    if (!audioId || !text) return;
    if (!refsById.has(audioId)) {
      refsById.set(audioId, { texts: new Set(), lessons: new Set(), labels: new Set() });
    }
    const bucket = refsById.get(audioId);
    bucket.texts.add(text.trim());
    if (lessonId) bucket.lessons.add(lessonId);
    if (label) bucket.labels.add(label);
  };

  for (const course of [enMs, msEn]) {
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        if (lesson.status !== 'playable') continue;
        for (const v of lesson.vocabulary ?? []) {
          addRef(v.audioId, v.audioText, lesson.id, v.lemma);
        }
        for (const w of lesson.grammarConcept?.audioWords ?? []) {
          addRef(w.audioId, w.audioText, lesson.id, w.label);
        }
        for (const ex of lesson.exercises ?? []) {
          addRef(ex.audioId, ex.audioText, lesson.id, ex.id);
        }
      }
    }
  }
  return refsById;
}

async function transcribeBatchWithGemini(batch, apiKey) {
  const parts = [
    {
      text: [
        'You are an exact verbatim speech-to-text auditor for a Malaysian Malay (ms-MY) and English (en-US) language-learning app.',
        'I will provide several short audio clips in order, each preceded by its Clip ID and expected language.',
        'For EACH clip, transcribe EVERY SINGLE WORD actually spoken in the audio verbatim — including any extra words, repeated words, explanations, translations, or intros!',
        'Do NOT correct mistakes or match the expected word; write ONLY what you literally hear spoken.',
        'If the clip is silent or unintelligible, return empty string "".',
        'Return STRICT JSON ONLY as an object mapping each Clip ID to its verbatim transcript string. No markdown fences, no commentary.',
      ].join(' '),
    },
  ];

  for (const clip of batch) {
    parts.push({
      text: `Clip ID: ${clip.audioId} (Expected language: ${clip.lang})`,
    });
    const b64 = fs.readFileSync(clip.diskPath).toString('base64');
    parts.push({
      inlineData: {
        mimeType: 'audio/mpeg',
        data: b64,
      },
    });
  }

  const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash'];
  let lastErr = null;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      lastErr = new Error(`${model} HTTP ${res.status}: ${txt.slice(0, 220)}`);
      if (res.status === 429 || res.status === 404 || res.status === 503) {
        continue;
      }
      throw lastErr;
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p?.text || '')
      .join('')
      .trim();

    if (!rawText) {
      lastErr = new Error(`${model} returned empty transcript payload`);
      continue;
    }

    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    return { transcripts: parsed, model };
  }

  throw lastErr || new Error('All Gemini transcription models failed');
}

function evaluateTranscript(expected, detected, durationSec, lockedText, conflictingTexts) {
  const flags = [];
  const expNorm = normalizeForCompare(expected);
  const detNorm = normalizeForCompare(detected);
  const expTokens = tokenize(expected);
  const detTokens = tokenize(detected);

  if (lockedText && normalizeForCompare(lockedText) !== expNorm) {
    flags.push('LOCKFILE_TEXT_DRIFT');
  }

  if (conflictingTexts.length > 1) {
    flags.push('CONFLICTING_TEXT_REFS');
  }

  // Duration heuristic: short 1-2 word clips > 4.2s often contain extra generated chatter
  const maxReasonableSec = Math.max(3.6, expected.length * 0.22 + 2.2);
  if (durationSec !== null && durationSec > maxReasonableSec) {
    flags.push('ABNORMAL_DURATION_LONG');
  }
  if (durationSec !== null && durationSec < 0.3) {
    flags.push('ABNORMAL_DURATION_SHORT');
  }

  if (detected !== null) {
    if (!detNorm) {
      flags.push('EMPTY_TRANSCRIPT');
    } else if (detNorm !== expNorm) {
      const expSet = new Set(expTokens);
      const detSet = new Set(detTokens);
      const matchedExp = expTokens.filter((t) => detSet.has(t)).length;
      const extraDet = detTokens.filter((t) => !expSet.has(t));

      // Detect repetition (e.g., "Air. Air.")
      if (detTokens.length >= expTokens.length * 2 && matchedExp === expTokens.length) {
        flags.push('REPETITION');
      }

      // Detect extra words added beyond expected phrase
      if (extraDet.length >= 2 || (detTokens.length >= expTokens.length + 2 && extraDet.length >= 1)) {
        flags.push('EXTRA_WORDS');
      }

      // Detect missing words
      if (expTokens.length >= 2 && matchedExp < Math.ceil(expTokens.length * 0.6)) {
        flags.push('MISSING_WORDS');
      } else if (expTokens.length === 1 && matchedExp === 0) {
        // Short single-word Malay clips sometimes have minor ASR spelling drift (e.g., "teh" -> "te"),
        // still flag as SHORT_WORD_DIFF so human reviewer can listen.
        flags.push('TRANSCRIPT_DIFF');
      } else if (extraDet.length === 1 && detTokens.length > expTokens.length) {
        flags.push('MINOR_EXTRA_WORD');
      }
    }
  }

  const highRiskFlags = new Set([
    'LOCKFILE_TEXT_DRIFT',
    'EXTRA_WORDS',
    'MISSING_WORDS',
    'REPETITION',
    'EMPTY_TRANSCRIPT',
    'ABNORMAL_DURATION_LONG',
    'ABNORMAL_DURATION_SHORT',
  ]);

  let status = 'ok';
  if (flags.some((f) => highRiskFlags.has(f))) {
    status = 'mismatch';
  } else if (flags.length > 0) {
    status = 'suspicious';
  }

  return { status, flags };
}

async function main() {
  const inventory = extractCurriculumAudioInventory(ROOT_DIR);
  const manifest = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/audioManifest.ts')).STATIC_AUDIO_MANIFEST;
  const lock = fs.existsSync(LOCKFILE_PATH)
    ? JSON.parse(fs.readFileSync(LOCKFILE_PATH, 'utf8'))
    : { clips: {} };
  const exactRefs = collectExactReferences();

  // Merge existing report if --only or --no-transcribe is used so prior transcripts stay preserved
  const existingById = new Map();
  if ((onlyIds || skipTranscribe) && fs.existsSync(REPORT_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
      for (const item of prev.clips ?? []) {
        existingById.set(item.audioId, item);
      }
    } catch {
      // ignore corrupted previous report
    }
  }

  const clipRecords = [];
  for (const item of inventory.items) {
    const entry = manifest[item.audioId];
    if (!entry) continue;
    const relPath = entry.src.replace(/^\.\//, '');
    const diskPath = path.join(ROOT_DIR, 'public', relPath);
    if (!fs.existsSync(diskPath)) continue;

    const lockEntry = lock.clips?.[item.audioId];
    const refInfo = exactRefs.get(item.audioId);
    const conflictingTexts = refInfo ? Array.from(refInfo.texts) : [item.text];
    const durationSec = getDurationSec(diskPath);
    const bytes = fs.statSync(diskPath).size;

    clipRecords.push({
      audioId: item.audioId,
      lang: item.lang,
      expectedSpokenText: item.text,
      lockedText: lockEntry?.text ?? null,
      speaker: entry.speaker,
      src: entry.src,
      diskPath,
      durationSec,
      bytes,
      lessons: refInfo ? Array.from(refInfo.lessons).sort() : [],
      conflictingTexts,
      detectedTranscript: existingById.get(item.audioId)?.detectedTranscript ?? null,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY_RAW || process.env.GEMINI_API_KEY;
  let transcriptionModel = null;
  let transcribedCount = 0;

  if (!skipTranscribe && apiKey) {
    const toTranscribe = onlyIds
      ? clipRecords.filter((c) => onlyIds.has(c.audioId))
      : clipRecords;
    const BATCH_SIZE = 10;
    console.log(`Transcribing ${toTranscribe.length} clips in ${Math.ceil(toTranscribe.length / BATCH_SIZE)} batches via free-tier Gemini...`);

    for (let i = 0; i < toTranscribe.length; i += BATCH_SIZE) {
      const batch = toTranscribe.slice(i, i + BATCH_SIZE);
      const batchNum = Math.floor(i / BATCH_SIZE) + 1;
      const totalBatches = Math.ceil(toTranscribe.length / BATCH_SIZE);
      try {
        const { transcripts, model } = await transcribeBatchWithGemini(batch, apiKey);
        transcriptionModel = model;
        for (const clip of batch) {
          if (typeof transcripts[clip.audioId] === 'string') {
            clip.detectedTranscript = transcripts[clip.audioId].trim();
            transcribedCount += 1;
          }
        }
        console.log(`  Batch ${batchNum}/${totalBatches} complete (${model})`);
      } catch (err) {
        console.error(`  Batch ${batchNum}/${totalBatches} failed: ${err.message}`);
      }
      if (i + BATCH_SIZE < toTranscribe.length) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  } else if (!skipTranscribe) {
    console.warn('No GEMINI_API_KEY_RAW found — running structural & duration audit only.');
  }

  const evaluatedClips = clipRecords.map((clip) => {
    const { status, flags } = evaluateTranscript(
      clip.expectedSpokenText,
      clip.detectedTranscript,
      clip.durationSec,
      clip.lockedText,
      clip.conflictingTexts,
    );
    return {
      audioId: clip.audioId,
      lang: clip.lang,
      expectedSpokenText: clip.expectedSpokenText,
      lockedText: clip.lockedText,
      detectedTranscript: clip.detectedTranscript,
      speaker: clip.speaker,
      src: clip.src,
      durationSec: clip.durationSec,
      bytes: clip.bytes,
      lessons: clip.lessons,
      status,
      flags,
      humanReviewStatus: 'PENDING_HUMAN_REVIEW',
    };
  });

  const okCount = evaluatedClips.filter((c) => c.status === 'ok').length;
  const suspiciousCount = evaluatedClips.filter((c) => c.status === 'suspicious').length;
  const mismatchCount = evaluatedClips.filter((c) => c.status === 'mismatch').length;

  const report = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    transcriptionModel,
    disclaimer:
      'Automated speech-to-text transcription is supporting triage evidence only — it does not replace native Malaysian speaker verification. Every clip remains PENDING_HUMAN_REVIEW until manually signed off.',
    summary: {
      totalClips: evaluatedClips.length,
      transcribedClips: transcribedCount,
      okCount,
      suspiciousCount,
      mismatchCount,
    },
    clips: evaluatedClips,
  };

  fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log('\n=== LearnMalayLah Audio Accuracy Audit Summary ===');
  console.log(`Total clips audited: ${evaluatedClips.length} (transcribed: ${transcribedCount}, model: ${transcriptionModel ?? 'none'})`);
  console.log(`OK (automated match): ${okCount}`);
  console.log(`Suspicious (review):  ${suspiciousCount}`);
  console.log(`Mismatch (priority):  ${mismatchCount}`);

  const flagged = evaluatedClips.filter((c) => c.status !== 'ok');
  if (flagged.length > 0) {
    console.log('\nFlagged clips:');
    for (const c of flagged) {
      console.log(
        `  [${c.status.toUpperCase()}] ${c.audioId} (${c.durationSec}s) | expected: "${c.expectedSpokenText}" | heard: "${c.detectedTranscript ?? 'N/A'}" | flags: ${c.flags.join(', ')}`,
      );
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
