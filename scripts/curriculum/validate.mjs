/**
 * Curriculum quality gate.
 *
 * Runs against the typed data modules in src/curriculum/courses/*.ts (no extra runtime needed) and is the
 * mandatory "validation before publication" step for BOTH hand-written and AI-generated lessons.
 *
 *   npm run curriculum:validate            # human-readable report, exit 1 on errors
 *   npm run curriculum:validate -- --json  # machine-readable
 *
 * It enforces structure and policy. It can NOT verify linguistic correctness — that still requires a
 * qualified native Malaysian reviewer (reviewStatus REVIEW_REQUIRED -> NATIVE_REVIEWED).
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');

/** Cross-country comparison terms are banned from learner-facing copy (AGENTS.md guardrail 3). */
const BANNED_LEARNER_TERMS = [/\bindonesia(n)?\b/i, /\bbahasa indonesia\b/i, /\bindo\b/i, /\bbahasa indon/i];
const LEARNER_FACING_FIELDS = [
  'title', 'subtitle', 'objective', 'prompt', 'subprompt', 'explanation', 'usageTip', 'hintText',
  'culturalMicroNote', 'contextNote', 'doNotOvergeneralize', 'standardForm', 'conversationalForm',
  'meaning', 'exampleSentence', 'exampleTranslation', 'description',
];
const MAX_EXPLANATION_CHARS = 320;

function loadTsDataModule(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const out = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filePath,
  });
  const moduleObj = { exports: {} };
  const context = vm.createContext({ exports: moduleObj.exports, module: moduleObj, require: () => ({}) });
  vm.runInContext(out.outputText, context, { filename: filePath });
  return moduleObj.exports;
}

const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function walkStrings(node, visit, keyPath = '') {
  if (typeof node === 'string') return visit(keyPath, node);
  if (Array.isArray(node)) return node.forEach((n, i) => walkStrings(n, visit, `${keyPath}[${i}]`));
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) walkStrings(v, visit, k);
  }
}

export function validateCurriculum(rootDir = ROOT_DIR) {
  const issues = [];
  const add = (severity, where, rule, message) => issues.push({ severity, where, rule, message });
  const coursesDir = path.join(rootDir, 'src', 'curriculum', 'courses');
  const courses = [];
  for (const file of fs.readdirSync(coursesDir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).sort()) {
    for (const exp of Object.values(loadTsDataModule(path.join(coursesDir, file)))) {
      if (exp && typeof exp === 'object' && Array.isArray(exp.units)) courses.push({ file, course: exp });
    }
  }
  if (courses.length === 0) add('error', coursesDir, 'structure', 'No course exports found.');

  const ids = new Map();
  const claim = (id, where) => {
    if (ids.has(id)) add('error', where, 'unique-id', `Duplicate id "${id}" (also at ${ids.get(id)}).`);
    else ids.set(id, where);
  };
  const stats = { courses: courses.length, lessons: 0, playableLessons: 0, exercises: 0, vocabulary: 0 };

  for (const { course } of courses) {
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        const lw = `${course.id}/${lesson.id}`;
        stats.lessons += 1;
        claim(lesson.id, lw);
        const playable = lesson.status === 'playable';
        if (playable) stats.playableLessons += 1;
        if (!['REVIEW_REQUIRED', 'NATIVE_REVIEWED'].includes(lesson.reviewStatus)) {
          add('error', lw, 'review-status', 'Lesson needs reviewStatus REVIEW_REQUIRED or NATIVE_REVIEWED.');
        }
        if (playable && !(lesson.exercises?.length >= 3)) {
          add('error', lw, 'exercise-count', 'Playable lesson needs at least 3 exercises.');
        }
        if (playable && !(lesson.vocabulary?.length >= 1)) {
          add('error', lw, 'vocabulary-count', 'Playable lesson needs vocabulary.');
        }
        if (!lesson.culturalMicroNote) add('warning', lw, 'cultural-note', 'Missing culturalMicroNote.');

        const kinds = new Set((lesson.exercises ?? []).map((e) => e.type));
        if (playable && kinds.size < 2) add('warning', lw, 'variety', 'Use at least two exercise types.');

        for (const v of lesson.vocabulary ?? []) {
          const vw = `${lw}/${v.id}`;
          stats.vocabulary += 1;
          claim(v.id, vw);
          if (!v.audioId || !v.audioText || !v.audioLang) add('error', vw, 'audio-ref', 'Vocabulary needs audioId, audioText, audioLang.');
          if (v.reviewStatus !== 'REVIEW_REQUIRED' && v.reviewStatus !== 'NATIVE_REVIEWED') {
            add('error', vw, 'review-status', 'Vocabulary needs a valid reviewStatus.');
          }
        }

        for (const ex of lesson.exercises ?? []) {
          const ew = `${lw}/${ex.id}`;
          stats.exercises += 1;
          claim(ex.id, ew);
          if (!ex.standardAnswer?.trim()) add('error', ew, 'answer', 'standardAnswer is empty.');
          if (!Array.isArray(ex.acceptedVariants)) add('error', ew, 'answer', 'acceptedVariants must be an array.');
          if (!ex.explanation?.trim()) add('error', ew, 'explanation', 'Every exercise needs a corrective explanation.');
          else if (ex.explanation.length > MAX_EXPLANATION_CHARS) {
            add('warning', ew, 'explanation-length', `Explanation is ${ex.explanation.length} chars (max ${MAX_EXPLANATION_CHARS}).`);
          }
          if (!['REVIEW_REQUIRED', 'NATIVE_REVIEWED'].includes(ex.reviewStatus)) {
            add('error', ew, 'review-status', 'Exercise needs a valid reviewStatus.');
          }
          const variants = new Set((ex.acceptedVariants ?? []).map(norm));
          if (variants.has(norm(ex.standardAnswer)) && variants.size > 0) {
            add('warning', ew, 'redundant-variant', 'acceptedVariants repeats standardAnswer.');
          }
          switch (ex.type) {
            case 'multiple-choice':
            case 'listening': {
              const optionIds = (ex.options ?? []).map((o) => o.id);
              if (!optionIds.includes(ex.correctOptionId)) add('error', ew, 'options', 'correctOptionId is not among options.');
              if (new Set(optionIds).size !== optionIds.length) add('error', ew, 'options', 'Duplicate option ids.');
              if (optionIds.length < 3) add('warning', ew, 'options', 'Fewer than 3 options.');
              if (ex.type === 'listening' && (!ex.audioText || !ex.transcript)) {
                add('error', ew, 'transcript', 'Listening exercises need audioText and a visible transcript (accessibility).');
              }
              break;
            }
            case 'fill-blank':
              if (!(ex.choices ?? []).map(norm).includes(norm(ex.standardAnswer))) {
                add('error', ew, 'choices', 'standardAnswer is not among choices.');
              }
              break;
            case 'sentence-builder': {
              const assembled = norm((ex.tokens ?? []).join(' '));
              const accepted = [ex.standardAnswer, ...(ex.acceptedVariants ?? [])].map(norm);
              const sortedTokens = (s) => s.split(' ').sort().join(' ');
              if (!accepted.some((a) => sortedTokens(a) === sortedTokens(assembled))) {
                add('error', ew, 'tokens', 'Tokens cannot assemble any accepted answer.');
              }
              break;
            }
            case 'word-match': {
              const lefts = (ex.pairs ?? []).map((p) => p.left);
              if (new Set(lefts).size !== lefts.length) add('error', ew, 'pairs', 'Duplicate left items.');
              if ((ex.pairs ?? []).length < 3) add('warning', ew, 'pairs', 'Fewer than 3 pairs.');
              break;
            }
            default:
              break;
          }
        }

        walkStrings(lesson, (key, text) => {
          if (!LEARNER_FACING_FIELDS.includes(key.replace(/\[\d+\]/g, ''))) return;
          for (const re of BANNED_LEARNER_TERMS) {
            if (re.test(text)) {
              add('error', lw, 'no-cross-country-comparison', `Learner-facing "${key}" mentions a banned comparison term: "${text.slice(0, 80)}"`);
              break;
            }
          }
        });
      }
    }
  }
  return { ok: !issues.some((i) => i.severity === 'error'), stats, issues };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = validateCurriculum();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const { stats, issues } = result;
    console.log(`Curriculum: ${stats.courses} courses, ${stats.lessons} lessons (${stats.playableLessons} playable), ${stats.exercises} exercises, ${stats.vocabulary} vocab`);
    for (const i of issues) console.log(`${i.severity.toUpperCase().padEnd(7)} [${i.rule}] ${i.where} — ${i.message}`);
    console.log(result.ok ? 'PASS — structural/policy checks only; native review is still required.' : 'FAIL');
  }
  process.exit(result.ok ? 0 : 1);
}
