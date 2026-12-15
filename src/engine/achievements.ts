import type { ProgressState } from '../storage/types';

export interface AchievementDefinition {
  id: string;
  title: string;
  malaySubtitle: string;
  description: string;
  check: (progress: ProgressState) => boolean;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-lesson',
    title: 'First Step',
    malaySubtitle: 'Langkah Pertama',
    description: 'Complete your first interactive lesson in LearnMalayLah.',
    check: (p) =>
      Object.values(p.lessons).some((l) => l.status === 'completed' || l.status === 'mastered'),
  },
  {
    id: 'register-detective',
    title: 'Register Detective',
    malaySubtitle: 'Pakar Laras Bahasa',
    description: 'Complete 2 lessons exploring Standard ↔ Conversational Malaysian Malay.',
    check: (p) =>
      Object.values(p.lessons).filter((l) => l.status === 'completed' || l.status === 'mastered')
        .length >= 2,
  },
  {
    id: 'bilingual-explorer',
    title: 'Bilingual Explorer',
    malaySubtitle: 'Penjelajah Dwibahasa',
    description: 'Complete at least one lesson in both English → Malay and Malay → English.',
    check: (p) => {
      const completed = Object.values(p.lessons).filter(
        (l) => l.status === 'completed' || l.status === 'mastered',
      );
      const hasEnMs = completed.some((l) => l.courseId === 'en-to-ms');
      const hasMsEn = completed.some((l) => l.courseId === 'ms-to-en');
      return hasEnMs && hasMsEn;
    },
  },
  {
    id: 'mastery-focus',
    title: 'Sharp Focus',
    malaySubtitle: 'Fokus Hebat',
    description: 'Achieve 90% or higher mastery score on any lesson.',
    check: (p) => Object.values(p.lessons).some((l) => l.bestScore >= 90),
  },
  {
    id: 'review-keeper',
    title: 'Memory Keeper',
    malaySubtitle: 'Ingatan Mantap',
    description: 'Practice at least 3 cards in your spaced-repetition Review Queue.',
    check: (p) => p.totalReviewsCompleted >= 3,
  },
];

export function evaluateAchievements(progress: ProgressState): string[] {
  const unlocked = new Set(progress.achievements);
  for (const achievement of ACHIEVEMENTS) {
    if (achievement.check(progress)) {
      unlocked.add(achievement.id);
    }
  }
  return Array.from(unlocked);
}
