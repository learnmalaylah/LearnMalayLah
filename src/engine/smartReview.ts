/**
 * Personalized Learning & Smart Review Engine (Phase 1).
 *
 * Pure, deterministic local algorithms using existing IndexedDB learner data
 * (SRS review items, categorized mistakeHistory, recentMistakeVocabIds, and
 * completed lesson records). Strictly AED 0 — zero paid AI inference.
 *
 * Respects guest Unit 1 boundaries and avoids negative learner labels.
 */

import { getCourse, getVocabularyById } from '../curriculum';
import type { CourseDirection, VocabularyEntry } from '../curriculum/types';
import type { MistakeCategory, ProgressState, ReviewItemRecord } from '../storage/types';
import { getDueReviewItems } from './srs';

export type SmartReviewReason =
  | 'recent-mistake'
  | 'weak-vocab'
  | 'confused-word'
  | 'srs-due'
  | 'reinforcement';

export interface SmartReviewCard {
  vocab: VocabularyEntry;
  reason: SmartReviewReason;
  reasonLabelEn: string;
  reasonLabelMs: string;
  priorityScore: number;
  reviewRecord?: ReviewItemRecord;
}

export interface SmartReviewTopicSuggestion {
  lessonId: string;
  lessonTitle: string;
  unitOrder: number;
  kind: 'grammar' | 'listening' | 'reading' | 'core';
  bestScore: number;
  reasonEn: string;
  reasonMs: string;
}

export interface SmartReviewPlan {
  cards: SmartReviewCard[];
  topicSuggestions: SmartReviewTopicSuggestion[];
  counts: {
    recentMistakes: number;
    weakVocab: number;
    srsDue: number;
    grammarOrListeningMistakes: number;
  };
}

export interface DashboardRecommendation {
  kind: 'mistakes' | 'srs-due' | 'real-life' | 'topic-reinforcement' | 'continue';
  titleEn: string;
  titleMs: string;
  subtitleEn: string;
  subtitleMs: string;
  ctaEn: string;
  ctaMs: string;
  to: string;
  count?: number;
}

const CONFUSABLE_FOCUS_WORDS = new Set([
  'kita',
  'kami',
  'air',
  'ais',
  'nak',
  'tak',
  'mahu',
  'tahu',
  'kiri',
  'kari',
  'panas',
  'penat',
  'manis',
  'masin',
  'baru',
  'biru',
  'sini',
  'sana',
  'ini',
  'itu',
]);

function getUnit1VocabIds(courseId: CourseDirection): Set<string> {
  const course = getCourse(courseId);
  const unit1 = course.units.find((u) => u.order === 1);
  const ids = new Set<string>();
  if (unit1) {
    for (const lesson of unit1.lessons) {
      for (const v of lesson.vocabulary) ids.add(v.id);
    }
  }
  return ids;
}

export function buildSmartReviewPlan(
  progress: ProgressState,
  courseId: CourseDirection,
  options?: { isAuthenticated?: boolean; nowMs?: number; maxCards?: number },
): SmartReviewPlan {
  const isAuthenticated = options?.isAuthenticated ?? true;
  const nowMs = options?.nowMs ?? Date.now();
  const maxCards = options?.maxCards ?? 8;

  const unit1Ids = isAuthenticated ? null : getUnit1VocabIds(courseId);
  const isAllowedVocab = (vocabId: string) => !unit1Ids || unit1Ids.has(vocabId);

  const courseMistakes = (progress.mistakeHistory ?? []).filter((m) => m.courseId === courseId);
  const mistakeVocabIds = new Set<string>([
    ...(progress.recentMistakeVocabIds ?? []),
    ...courseMistakes.map((m) => m.vocabId).filter((id): id is string => Boolean(id)),
  ]);

  const dueItems = getDueReviewItems(progress.reviewItems, courseId, nowMs).filter((r) =>
    isAllowedVocab(r.itemId),
  );
  const dueMap = new Map(dueItems.map((d) => [d.itemId, d]));

  const courseReviewItems = Object.values(progress.reviewItems).filter(
    (r) => r.courseId === courseId && isAllowedVocab(r.itemId),
  );

  const candidateIds = new Set<string>();
  for (const id of mistakeVocabIds) {
    if (isAllowedVocab(id)) candidateIds.add(id);
  }
  for (const item of courseReviewItems) {
    candidateIds.add(item.itemId);
  }

  let recentMistakesCount = 0;
  let weakVocabCount = 0;

  const scored: SmartReviewCard[] = [];
  for (const vocabId of candidateIds) {
    const vocab = getVocabularyById(vocabId);
    if (!vocab) continue;

    const rec = progress.reviewItems[vocabId];
    const isRecentMistake = mistakeVocabIds.has(vocabId);
    const isWeak =
      Boolean(rec) &&
      (rec.lastResult === 'again' || rec.lastResult === 'hard' || rec.ease < 2.2);
    const isDue = dueMap.has(vocabId);
    const lowerLemma = vocab.lemma.toLowerCase();
    const isConfusable = lowerLemma
      .split(/\s+/)
      .some((w) => CONFUSABLE_FOCUS_WORDS.has(w.replace(/[^a-z]/g, '')));

    let score = 10;
    let reason: SmartReviewReason = 'reinforcement';
    let reasonLabelEn = 'Quick reinforcement';
    let reasonLabelMs = 'Pengukuhan pantas';

    if (isRecentMistake) {
      score += 50;
      recentMistakesCount += 1;
      reason = 'recent-mistake';
      reasonLabelEn = 'Recent practice focus';
      reasonLabelMs = 'Fokus latihan terkini';
    }
    if (isWeak) {
      score += 35;
      weakVocabCount += 1;
      if (reason === 'reinforcement') {
        reason = 'weak-vocab';
        reasonLabelEn = 'Building confidence';
        reasonLabelMs = 'Membina keyakinan';
      }
    }
    if (isDue) {
      score += 28;
      if (reason === 'reinforcement') {
        reason = 'srs-due';
        reasonLabelEn = 'Ready for recall';
        reasonLabelMs = 'Sedia diulang kaji';
      }
    }
    if (isConfusable && (isRecentMistake || isWeak)) {
      score += 12;
      reason = 'confused-word';
      reasonLabelEn = 'Look-alike pair check';
      reasonLabelMs = 'Semakan kata hampir serupa';
    }

    scored.push({
      vocab,
      reason,
      reasonLabelEn,
      reasonLabelMs,
      priorityScore: score,
      reviewRecord: rec,
    });
  }

  scored.sort((a, b) => b.priorityScore - a.priorityScore);

  // Identify grammar, listening, or previously learned topics needing gentle reinforcement
  const course = getCourse(courseId);
  const mistakeLessonCounts = new Map<string, { count: number; categories: Set<MistakeCategory> }>();
  let grammarOrListeningMistakes = 0;

  for (const m of courseMistakes) {
    if (m.category === 'grammar' || m.category === 'listening' || m.category === 'word-order') {
      grammarOrListeningMistakes += 1;
    }
    const existing = mistakeLessonCounts.get(m.lessonId) ?? {
      count: 0,
      categories: new Set<MistakeCategory>(),
    };
    existing.count += 1;
    existing.categories.add(m.category);
    mistakeLessonCounts.set(m.lessonId, existing);
  }

  const topicSuggestions: SmartReviewTopicSuggestion[] = [];
  for (const unit of course.units) {
    if (!isAuthenticated && unit.order > 1) continue;
    for (const lesson of unit.lessons) {
      if (lesson.status !== 'playable') continue;
      const rec = progress.lessons[lesson.id];
      const mistakeInfo = mistakeLessonCounts.get(lesson.id);
      if (!rec && !mistakeInfo) continue;

      const bestScore = rec?.bestScore ?? 0;
      const needsRefresh = Boolean(mistakeInfo) || (rec && bestScore < 90);
      if (!needsRefresh) continue;

      const kind =
        lesson.lessonKind === 'grammar' ||
        lesson.lessonKind === 'listening' ||
        lesson.lessonKind === 'reading'
          ? lesson.lessonKind
          : 'core';

      const reasonEn = mistakeInfo
        ? kind === 'listening'
          ? 'Replay audio to sharpen listening'
          : kind === 'grammar'
            ? 'Quick grammar refresher'
            : 'Revisit a few tricky phrases'
        : `Polish from ${bestScore}% to mastery`;
      const reasonMs = mistakeInfo
        ? kind === 'listening'
          ? 'Main semula audio untuk tajamkan pendengaran'
          : kind === 'grammar'
            ? 'Ulang kaji tatabahasa ringkas'
            : 'Semak semula beberapa frasa penting'
        : `Tingkatkan daripada ${bestScore}% ke penguasaan penuh`;

      topicSuggestions.push({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        unitOrder: unit.order,
        kind,
        bestScore,
        reasonEn,
        reasonMs,
      });
    }
  }

  topicSuggestions.sort((a, b) => a.bestScore - b.bestScore);

  return {
    cards: scored.slice(0, maxCards),
    topicSuggestions: topicSuggestions.slice(0, 4),
    counts: {
      recentMistakes: recentMistakesCount,
      weakVocab: weakVocabCount,
      srsDue: dueItems.length,
      grammarOrListeningMistakes,
    },
  };
}

export function getDashboardRecommendation(
  progress: ProgressState,
  courseId: CourseDirection,
  isAuthenticated: boolean,
): DashboardRecommendation {
  const plan = buildSmartReviewPlan(progress, courseId, { isAuthenticated, maxCards: 6 });

  const struggleCount = plan.cards.filter(
    (c) =>
      c.reason === 'recent-mistake' ||
      c.reason === 'weak-vocab' ||
      c.reason === 'confused-word',
  ).length;

  if (struggleCount > 0) {
    const n = Math.min(5, struggleCount);
    return {
      kind: 'mistakes',
      titleEn: `Practise ${n} word${n === 1 ? '' : 's'} you struggled with`,
      titleMs: `Latih ${n} perkataan yang perlu dikukuhkan`,
      subtitleEn: 'A quick, stress-free Smart Review tailored to your recent sessions.',
      subtitleMs: 'Ulang kaji pintar yang santai berdasarkan latihan terkini anda.',
      ctaEn: 'Start Smart Review',
      ctaMs: 'Mula Ulang Kaji Pintar',
      to: '/review?tab=smart',
      count: n,
    };
  }

  if (plan.counts.srsDue > 0) {
    const n = Math.min(6, plan.counts.srsDue);
    return {
      kind: 'srs-due',
      titleEn: `Refresh ${n} word${n === 1 ? '' : 's'} ready for recall`,
      titleMs: `Segarkan ${n} perkataan yang sedia diulang kaji`,
      subtitleEn: 'Timed with spaced repetition right before memories fade.',
      subtitleMs: 'Dijadualkan tepat pada masanya untuk mengukuhkan ingatan.',
      ctaEn: 'Quick Recall',
      ctaMs: 'Ulang Kaji Pantas',
      to: '/review?tab=smart',
      count: n,
    };
  }

  if (plan.topicSuggestions.length > 0) {
    const top = plan.topicSuggestions[0];
    return {
      kind: 'topic-reinforcement',
      titleEn: `Revisit ${top.lessonTitle}`,
      titleMs: `Ulang semula ${top.lessonTitle}`,
      subtitleEn: top.reasonEn,
      subtitleMs: top.reasonMs,
      ctaEn: 'Practice Topic',
      ctaMs: 'Latih Topik',
      to: `/lesson/${courseId}/${top.lessonId}`,
    };
  }

  return {
    kind: 'real-life',
    titleEn: 'Try a Real-Life Malaysian Conversation',
    titleMs: 'Cuba Perbualan Situasi Sebenar',
    subtitleEn: 'Order at a mamak stall or meet someone new in a friendly branching chat.',
    subtitleMs: 'Berlatih memesan makanan atau berkenalan dalam perbualan interaktif.',
    ctaEn: 'Open Real-Life Practice',
    ctaMs: 'Buka Latihan Situasi',
    to: '/review?tab=real-life',
  };
}
