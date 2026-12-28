import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const COURSES_DIR = path.join(ROOT_DIR, 'src', 'curriculum', 'courses');
const LANDING_FILE = path.join(ROOT_DIR, 'src', 'pages', 'LandingPage.tsx');

/**
 * Evaluates a pure data TypeScript module (such as src/curriculum/courses/*.ts)
 * using the installed TypeScript compiler so the pipeline needs zero extra runtimes.
 */
export function loadTsDataModule(filePath, cache = new Map()) {
  const absPath = path.resolve(filePath);
  if (cache.has(absPath)) return cache.get(absPath);

  const source = fs.readFileSync(absPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: absPath,
  });

  const moduleObj = { exports: {} };
  cache.set(absPath, moduleObj.exports);

  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const base = path.resolve(path.dirname(absPath), specifier);
      const candidates = [base, `${base}.ts`, path.join(base, 'index.ts')];
      for (const candidate of candidates) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return loadTsDataModule(candidate, cache);
        }
      }
    }
    return {};
  };

  const context = vm.createContext({
    exports: moduleObj.exports,
    module: moduleObj,
    require: localRequire,
  });
  vm.runInContext(transpiled.outputText, context, { filename: absPath });
  cache.set(absPath, moduleObj.exports);
  return moduleObj.exports;
}

/**
 * Extracts landing page Register Switcher demo phrases via TypeScript AST
 * so they stay automatically covered by the audio pipeline too.
 */
function extractLandingExamples(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const source = fs.readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.ES2022, true);
  const items = [];

  function getStringProp(objLit, propName) {
    for (const prop of objLit.properties) {
      if (
        ts.isPropertyAssignment(prop) &&
        ts.isIdentifier(prop.name) &&
        prop.name.text === propName &&
        ts.isStringLiteralLike(prop.initializer)
      ) {
        return prop.initializer.text;
      }
    }
    return null;
  }

  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'REGISTER_EXAMPLES' &&
      node.initializer &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      for (const el of node.initializer.elements) {
        if (!ts.isObjectLiteralExpression(el)) continue;
        const standard = getStringProp(el, 'standard');
        const standardAudioId = getStringProp(el, 'standardAudioId');
        const conversational = getStringProp(el, 'conversational');
        const conversationalAudioId = getStringProp(el, 'conversationalAudioId');

        if (standard && standardAudioId) {
          items.push({
            audioId: standardAudioId,
            text: standard.trim(),
            lang: 'ms-MY',
            kind: 'landing',
            courseId: 'en-to-ms',
            lessonId: 'landing-preview',
          });
        }
        if (conversational && conversationalAudioId) {
          items.push({
            audioId: conversationalAudioId,
            text: conversational.trim(),
            lang: 'ms-MY',
            kind: 'landing',
            courseId: 'en-to-ms',
            lessonId: 'landing-preview',
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return items;
}

export function normalizeTextForDedup(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:"'“”‘’]+$/g, '');
}

export function computeClipHash({ provider, voice, lang, text, slow = false }) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ provider, voice, lang, text: text.trim(), slow }))
    .digest('hex')
    .slice(0, 16);
}

/**
 * Extracts all spoken phrases across all course modules and the landing preview,
 * deduplicating by audioId and flagging any duplicate (lang, normalizedText) pairs.
 */
export function extractCurriculumAudioInventory(rootDir = ROOT_DIR) {
  const coursesDir = path.join(rootDir, 'src', 'curriculum', 'courses');
  const landingFile = path.join(rootDir, 'src', 'pages', 'LandingPage.tsx');

  const rawItems = [];
  const courseFiles = fs
    .readdirSync(coursesDir)
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .sort();

  let playableLessons = 0;
  let plannedLessons = 0;

  for (const file of courseFiles) {
    const exportsObj = loadTsDataModule(path.join(coursesDir, file));
    for (const exported of Object.values(exportsObj)) {
      if (!exported || typeof exported !== 'object' || !Array.isArray(exported.units)) {
        continue;
      }
      for (const unit of exported.units) {
        for (const lesson of unit.lessons ?? []) {
          if (lesson.status === 'playable') playableLessons += 1;
          else plannedLessons += 1;

          for (const vocab of lesson.vocabulary ?? []) {
            if (vocab.audioId && vocab.audioText && vocab.audioLang) {
              rawItems.push({
                audioId: vocab.audioId,
                text: vocab.audioText.trim(),
                lang: vocab.audioLang,
                kind: 'vocabulary',
                courseId: lesson.courseId,
                lessonId: lesson.id,
              });
            }
          }

          for (const gWord of lesson.grammarConcept?.audioWords ?? []) {
            if (gWord.audioId && gWord.audioText && gWord.audioLang) {
              rawItems.push({
                audioId: gWord.audioId,
                text: gWord.audioText.trim(),
                lang: gWord.audioLang,
                kind: 'vocabulary',
                courseId: lesson.courseId,
                lessonId: lesson.id,
              });
            }
          }

          for (const ex of lesson.exercises ?? []) {
            if (ex.audioId && ex.audioText && ex.audioLang) {
              rawItems.push({
                audioId: ex.audioId,
                text: ex.audioText.trim(),
                lang: ex.audioLang,
                kind: 'exercise',
                courseId: lesson.courseId,
                lessonId: lesson.id,
              });
            }
            for (const tw of ex.tappableWords ?? []) {
              if (tw.audioId && tw.audioText && tw.audioLang) {
                rawItems.push({
                  audioId: tw.audioId,
                  text: tw.audioText.trim(),
                  lang: tw.audioLang,
                  kind: 'vocabulary',
                  courseId: lesson.courseId,
                  lessonId: lesson.id,
                });
              }
            }
          }
        }
      }
    }
  }

  rawItems.push(...extractLandingExamples(landingFile));

  // Deduplicate by audioId and record all references
  const byAudioId = new Map();
  const duplicateIdCount = { count: 0 };

  for (const item of rawItems) {
    const existing = byAudioId.get(item.audioId);
    if (existing) {
      duplicateIdCount.count += 1;
      existing.references.push({
        kind: item.kind,
        courseId: item.courseId,
        lessonId: item.lessonId,
      });
      // Prefer the fuller text if an alias had a minor punctuation difference
      if (item.text.length > existing.text.length) {
        existing.text = item.text;
      }
    } else {
      byAudioId.set(item.audioId, {
        audioId: item.audioId,
        text: item.text,
        lang: item.lang,
        references: [
          {
            kind: item.kind,
            courseId: item.courseId,
            lessonId: item.lessonId,
          },
        ],
      });
    }
  }

  // Also detect identical normalized text with different audioIds (dedup aliases)
  const textKeyToPrimaryId = new Map();
  const duplicateTextAliases = [];
  const uniqueItems = [];

  for (const entry of Array.from(byAudioId.values()).sort((a, b) =>
    a.audioId.localeCompare(b.audioId),
  )) {
    const textKey = `${entry.lang}::${normalizeTextForDedup(entry.text)}`;
    const primaryId = textKeyToPrimaryId.get(textKey);
    if (primaryId) {
      duplicateTextAliases.push({
        audioId: entry.audioId,
        aliasOf: primaryId,
        lang: entry.lang,
        text: entry.text,
      });
      entry.aliasOf = primaryId;
    } else {
      textKeyToPrimaryId.set(textKey, entry.audioId);
    }
    uniqueItems.push(entry);
  }

  const synthesizeTargets = uniqueItems.filter((item) => !item.aliasOf);
  const malayTargets = synthesizeTargets.filter((i) => i.lang === 'ms-MY');
  const englishTargets = synthesizeTargets.filter((i) => i.lang === 'en-US');

  const totalChars = synthesizeTargets.reduce((sum, item) => sum + item.text.length, 0);
  const malayChars = malayTargets.reduce((sum, item) => sum + item.text.length, 0);
  const englishChars = englishTargets.reduce((sum, item) => sum + item.text.length, 0);

  // Average learner phrase pacing ~12 characters/sec (~2.2 sec/clip)
  const estimatedAudioSeconds = synthesizeTargets.reduce(
    (sum, item) => sum + Math.max(1.2, item.text.length / 12),
    0,
  );

  return {
    generatedAt: new Date().toISOString(),
    stats: {
      courseFiles: courseFiles.length,
      playableLessons,
      plannedLessons,
      rawReferences: rawItems.length,
      dedupedById: duplicateIdCount.count,
      dedupedByTextAliases: duplicateTextAliases.length,
      uniqueAudioIds: uniqueItems.length,
      uniqueClipsToSynthesize: synthesizeTargets.length,
      malayClips: malayTargets.length,
      englishClips: englishTargets.length,
      totalChars,
      malayChars,
      englishChars,
      estimatedAudioSeconds: Number(estimatedAudioSeconds.toFixed(1)),
      estimatedAudioMinutes: Number((estimatedAudioSeconds / 60).toFixed(2)),
    },
    duplicateTextAliases,
    items: uniqueItems,
  };
}

export function calculateExpansionEstimates(currentStats) {
  const avgClipsPerLesson = Math.max(
    1,
    currentStats.uniqueClipsToSynthesize / Math.max(1, currentStats.playableLessons),
  );
  const avgCharsPerLesson = Math.max(
    1,
    currentStats.totalChars / Math.max(1, currentStats.playableLessons),
  );
  const avgSecondsPerLesson = Math.max(
    1,
    currentStats.estimatedAudioSeconds / Math.max(1, currentStats.playableLessons),
  );

  const scenarios = [
    { name: 'Current Curriculum (4 playable lessons + landing)', lessons: currentStats.playableLessons, exact: true },
    { name: 'Unit 1 Expanded (15 lessons, 1 direction)', lessons: 15, exact: false },
    { name: 'Unit 1 Both Directions (30 lessons)', lessons: 30, exact: false },
    { name: 'Full Core Course (60 lessons, 1 direction)', lessons: 60, exact: false },
    { name: 'Full Dual-Direction App (120 lessons)', lessons: 120, exact: false },
  ];

  return scenarios.map((sc) => {
    const clips = sc.exact
      ? currentStats.uniqueClipsToSynthesize
      : Math.round(sc.lessons * avgClipsPerLesson);
    const chars = sc.exact ? currentStats.totalChars : Math.round(sc.lessons * avgCharsPerLesson);
    const minutes = sc.exact
      ? currentStats.estimatedAudioMinutes
      : Number(((sc.lessons * avgSecondsPerLesson) / 60).toFixed(2));

    // Pricing models (verified Dec 2026):
    // - Azure Speech F0: 500,000 neural chars/month free (hard cap); S0 paid: $15 / 1M chars
    // - Google Cloud WaveNet: 1,000,000 chars/month free (requires billing); paid: $16 / 1M chars (or $4 Standard)
    // - Gemini 3.8 Flash-Lite TTS: Free Tier available in AI Studio; Paid ~$0.009/min (2026) / ~$0.018/min (2027)
    // - Gemini 3.8 Flash TTS: Free Tier available in AI Studio; Paid ~$0.0135/min (2026) / ~$0.027/min (2027)
    const azureS0Usd = Number(((chars / 1_000_000) * 15).toFixed(4));
    const googleWaveNetPaidUsd = Number(((chars / 1_000_000) * 16).toFixed(4));
    const geminiFlashLitePaidUsd = Number((minutes * 0.018).toFixed(4)); // conservative 2027 rate
    const geminiFlashPaidUsd = Number((minutes * 0.027).toFixed(4)); // conservative 2027 rate

    return {
      scenario: sc.name,
      lessons: sc.lessons,
      clips,
      chars,
      minutes,
      estStaticMp3Mb: Number(((minutes * 60 * 6) / 1024).toFixed(2)), // 48 kbps = 6 KB/s
      fitsAzureF0MonthlyFree: chars <= 500_000,
      fitsGoogleWaveNetMonthlyFree: chars <= 1_000_000,
      paidCostUsd: {
        azureS0: azureS0Usd,
        googleWaveNet: googleWaveNetPaidUsd,
        geminiFlashLite: geminiFlashLitePaidUsd,
        geminiFlash: geminiFlashPaidUsd,
      },
    };
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const inventory = extractCurriculumAudioInventory();
  const estimates = calculateExpansionEstimates(inventory.stats);
  console.log(JSON.stringify({ stats: inventory.stats, estimates }, null, 2));
}
