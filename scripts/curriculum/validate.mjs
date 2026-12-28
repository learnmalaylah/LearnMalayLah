#!/usr/bin/env node
/**
 * LearnMalayLah Curriculum Validator & Asset Manifest Generator
 *
 * - Validates all courses, units, lessons, exercises, vocabulary, audio IDs,
 *   illustration IDs, and Malaysian-only content rules.
 * - Optionally writes:
 *     docs/ILLUSTRATION_MANIFEST.json   (for Google Colab NVIDIA GPU bulk generation)
 *     docs/CURRICULUM_REVIEW_QUEUE.md   (structured record of REVIEW_REQUIRED items)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTsDataModule } from '../audio/extract.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const writeDocs = process.argv.includes('--write-docs');

const enMsMod = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/en-ms.ts'));
const msEnMod = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/courses/ms-en.ts'));
const illusMod = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/illustrations.ts'));
const audioMod = loadTsDataModule(path.join(ROOT_DIR, 'src/curriculum/audioManifest.ts'));

const courses = [enMsMod.enToMsCourse, msEnMod.msToEnCourse];
const illustrationCatalog = illusMod.ILLUSTRATION_CATALOG;
const staticAudioManifest = audioMod.STATIC_AUDIO_MANIFEST;

const forbidden = /\b(indonesia|indonesian|bahasa indonesia|selamat sore|kabar|nggak)\b/i;

const errors = [];
const lessonIds = new Set();
const exerciseIds = new Set();
const vocabIds = new Set();
const audioRefs = new Map();
const illustrationUsage = new Map();

let totalPlayable = 0;
let totalExercises = 0;
let totalVocab = 0;
let lessonsAwaitingReview = 0;
let vocabAwaitingReview = 0;

for (const course of courses) {
  let expectedOrder = 1;
  for (const unit of course.units) {
    for (const lesson of unit.lessons) {
      if (lessonIds.has(lesson.id)) errors.push(`Duplicate lesson ID: ${lesson.id}`);
      lessonIds.add(lesson.id);

      if (lesson.status === 'playable') {
        totalPlayable += 1;
        if (lesson.order !== expectedOrder) {
          errors.push(`Lesson ${lesson.id} has order ${lesson.order}, expected ${expectedOrder}`);
        }
        expectedOrder += 1;
        if (lesson.exercises.length < 5) {
          errors.push(`Lesson ${lesson.id} has fewer than 5 exercises (${lesson.exercises.length})`);
        }
        const minVocab =
          lesson.lessonKind === 'grammar' || lesson.lessonKind === 'listening' ? 1 : 2;
        if (lesson.vocabulary.length < minVocab) {
          errors.push(`Lesson ${lesson.id} has fewer than ${minVocab} vocabulary entries (${lesson.vocabulary.length})`);
        }
      }

      if (lesson.reviewStatus === 'REVIEW_REQUIRED') lessonsAwaitingReview += 1;
      for (const txt of [
        lesson.title,
        lesson.objective,
        lesson.culturalMicroNote,
        lesson.registerFocus?.contextNote,
        lesson.grammarConcept?.ruleTitle,
        lesson.grammarConcept?.memoryRule,
        lesson.grammarConcept?.explanation,
      ]) {
        if (txt && forbidden.test(txt)) errors.push(`Forbidden comparison text in ${lesson.id}: "${txt}"`);
      }

      for (const vocab of lesson.vocabulary) {
        totalVocab += 1;
        if (vocabIds.has(vocab.id)) errors.push(`Duplicate vocab ID: ${vocab.id}`);
        vocabIds.add(vocab.id);
        if (vocab.reviewStatus === 'REVIEW_REQUIRED') vocabAwaitingReview += 1;
        if (!vocab.audioId || !vocab.audioText) errors.push(`Vocab ${vocab.id} missing audioId/audioText`);
        else audioRefs.set(vocab.audioId, { lang: vocab.audioLang, text: vocab.audioText });

        if (vocab.illustrationId) {
          if (!illustrationCatalog[vocab.illustrationId]) {
            errors.push(`Unknown illustrationId "${vocab.illustrationId}" on vocab ${vocab.id}`);
          } else {
            if (!illustrationUsage.has(vocab.illustrationId)) illustrationUsage.set(vocab.illustrationId, new Set());
            illustrationUsage.get(vocab.illustrationId).add(lesson.id);
          }
        }
      }

      for (const ex of lesson.exercises) {
        totalExercises += 1;
        if (exerciseIds.has(ex.id)) errors.push(`Duplicate exercise ID: ${ex.id}`);
        exerciseIds.add(ex.id);
        if (forbidden.test(`${ex.prompt} ${ex.explanation} ${ex.usageTip ?? ''}`)) {
          errors.push(`Forbidden comparison text in exercise ${ex.id}`);
        }
        if (ex.placeholder && /\b(e\.g\.|contoh:)/i.test(ex.placeholder)) {
          errors.push(`Answer-leaking placeholder in exercise ${ex.id}: "${ex.placeholder}"`);
        }
        if (ex.audioId && ex.audioText) {
          audioRefs.set(ex.audioId, { lang: ex.audioLang, text: ex.audioText });
        }
        if (ex.illustrationId) {
          if (!illustrationCatalog[ex.illustrationId]) {
            errors.push(`Unknown illustrationId "${ex.illustrationId}" on exercise ${ex.id}`);
          } else {
            if (!illustrationUsage.has(ex.illustrationId)) illustrationUsage.set(ex.illustrationId, new Set());
            illustrationUsage.get(ex.illustrationId).add(lesson.id);
          }
        }
        if (ex.options) {
          const optIds = new Set(ex.options.map((o) => o.id));
          if (!optIds.has(ex.correctOptionId)) {
            errors.push(`Exercise ${ex.id} correctOptionId "${ex.correctOptionId}" not found in options`);
          }
          for (const opt of ex.options) {
            if (opt.illustrationId) {
              if (!illustrationCatalog[opt.illustrationId]) {
                errors.push(`Unknown option illustrationId "${opt.illustrationId}" on ${ex.id}`);
              } else {
                if (!illustrationUsage.has(opt.illustrationId)) illustrationUsage.set(opt.illustrationId, new Set());
                illustrationUsage.get(opt.illustrationId).add(lesson.id);
              }
            }
          }
        }
      }
    }
  }
}

let audioGenerated = 0;
let msTotal = 0;
let msGenerated = 0;
let enTotal = 0;
let enGenerated = 0;
for (const [id, info] of audioRefs.entries()) {
  const entry = staticAudioManifest[id];
  const present = Boolean(entry);
  if (present) {
    audioGenerated += 1;
    const diskPath = path.join(ROOT_DIR, 'public', entry.src.replace(/^\.\//, ''));
    if (!fs.existsSync(diskPath)) {
      errors.push(`Audio clip "${id}" listed in manifest but missing on disk: ${entry.src}`);
    }
  }
  if (info.lang === 'ms-MY') {
    msTotal += 1;
    if (present) msGenerated += 1;
  } else {
    enTotal += 1;
    if (present) enGenerated += 1;
  }
}

if (writeDocs) {
  const manifestPayload = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString().slice(0, 10),
    styleGuide:
      'Original Malaysian storybook flat-vector gouache style matching Rimau tiger mascot (soft cream backdrop, jungle green #0F6B4F & warm gold #C77D1A accents, centered single icon, zero text, WebP 512x512 target <= 35 KB).',
    colabCoordinationNote:
      'Prepared for the second Antigravity agent / Google Colab NVIDIA GPU pipeline (do not modify feature/ai-speech-experiments from main). Save generated WebP files to public/<targetAssetPath> and flip status to "ai-generated" in src/curriculum/illustrations.ts.',
    totalAssets: Object.keys(illustrationCatalog).length,
    usedInCurriculumCount: illustrationUsage.size,
    assets: Object.values(illustrationCatalog).map((asset) => ({
      id: asset.id,
      category: asset.category,
      title: asset.title,
      altText: asset.altText,
      status: asset.status,
      targetAssetPath: asset.targetAssetPath,
      license: asset.license,
      usedInLessons: Array.from(illustrationUsage.get(asset.id) ?? []).sort(),
      colabPrompt: asset.colabPrompt,
    })),
  };

  fs.writeFileSync(
    path.join(ROOT_DIR, 'docs/ILLUSTRATION_MANIFEST.json'),
    `${JSON.stringify(manifestPayload, null, 2)}\n`,
    'utf8',
  );

  const lines = [
    '# LearnMalayLah — Curriculum Native-Speaker Review Queue',
    '',
    '> **Honest Content Governance**: All lessons and vocabulary entries listed below are AI-drafted provisional educational content marked `reviewStatus: "REVIEW_REQUIRED"` in `src/curriculum/`. They are **not** professionally verified or native-certified until reviewed and signed off by qualified native Malaysian Malay speakers and educators.',
    '',
    '## Summary',
    '',
    `- **Playable lessons**: ${totalPlayable} (${courses[0].units.reduce((s, u) => s + u.lessons.length, 0)} EN→MS · ${courses[1].units.reduce((s, u) => s + u.lessons.length, 0)} MS→EN)`,
    `- **Lessons awaiting native review**: ${lessonsAwaitingReview} / ${totalPlayable}`,
    `- **Total exercises**: ${totalExercises}`,
    `- **Unique vocabulary items awaiting review**: ${vocabAwaitingReview} / ${totalVocab}`,
    `- **Unique audio clips tracked**: ${audioRefs.size} (${audioGenerated} generated · ${audioRefs.size - audioGenerated} queued for free-tier sync)`,
    `- **Original vector illustrations**: ${Object.keys(illustrationCatalog).length} catalog assets (${illustrationUsage.size} referenced directly in lessons)`,
    '',
  ];

  for (const course of courses) {
    lines.push(`## ${course.title} (\`${course.id}\`)`);
    lines.push('');
    lines.push('| # | Lesson ID | Unit | Title | Exercises | Vocab | Status |');
    lines.push('| :--- | :--- | :--- | :--- | :---: | :---: | :--- |');
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        lines.push(
          `| ${lesson.order} | \`${lesson.id}\` | Unit ${unit.order} | ${lesson.title} (${lesson.subtitle}) | ${lesson.exercises.length} | ${lesson.vocabulary.length} | \`${lesson.reviewStatus}\` |`,
        );
      }
    }
    lines.push('');
  }

  lines.push('## Native-Speaker Review Checklist');
  lines.push('');
  lines.push('- [ ] Confirm Dewan Bahasa dan Pustaka (DBP) spelling and natural Malaysian everyday phrasing (`nak`, `tak`, `dah`, `jom`)');
  lines.push('- [ ] Confirm zero regional cross-country comparisons or non-Malaysian vocabulary');
  lines.push('- [ ] Verify all accepted answer variants and cultural micro-notes');
  lines.push('- [ ] Spot-check Kore (`ms-MY`) and Aoede (`en-US`) pronunciation recordings once synced');
  lines.push('');

  fs.writeFileSync(path.join(ROOT_DIR, 'docs/CURRICULUM_REVIEW_QUEUE.md'), lines.join('\n'), 'utf8');
}

console.log('=== LearnMalayLah Curriculum Validation Report ===');
console.log(`Playable lessons: ${totalPlayable} (EN->MS: ${courses[0].units.reduce((s, u) => s + u.lessons.length, 0)}, MS->EN: ${courses[1].units.reduce((s, u) => s + u.lessons.length, 0)})`);
console.log(`Exercises:        ${totalExercises}`);
console.log(`Vocabulary items: ${totalVocab} (all REVIEW_REQUIRED: ${vocabAwaitingReview})`);
console.log(`Illustrations:    ${Object.keys(illustrationCatalog).length} catalog (${illustrationUsage.size} referenced in lessons)`);
console.log(`Audio clips:      ${audioGenerated}/${audioRefs.size} active (ms-MY: ${msGenerated}/${msTotal}, en-US: ${enGenerated}/${enTotal})`);

if (errors.length > 0) {
  console.error(`\nValidation FAILED with ${errors.length} error(s):`);
  for (const err of errors) console.error(` - ${err}`);
  process.exit(1);
}

console.log('Validation PASSED with 0 errors.');
