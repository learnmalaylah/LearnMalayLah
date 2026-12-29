import type { ProgressState } from '../storage/types';

export interface AchievementDefinition {
  id: string;
  title: string;
  malaySubtitle: string;
  description: string;
  descriptionMs: string;
  check: (progress: ProgressState) => boolean;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-lesson',
    title: 'First Step',
    malaySubtitle: 'Langkah Pertama',
    description: 'Complete your first interactive lesson in LearnMalayLah.',
    descriptionMs: 'Lengkapkan pelajaran pertama anda.',
    check: (p) =>
      Object.values(p.lessons).some((l) => l.status === 'completed' || l.status === 'mastered'),
  },
  {
    id: 'register-detective',
    title: 'Register Detective',
    malaySubtitle: 'Pakar Laras Bahasa',
    description: 'Complete two different lessons in either course.',
    descriptionMs: 'Lengkapkan dua pelajaran yang berbeza.',
    check: (p) =>
      Object.values(p.lessons).filter((l) => l.status === 'completed' || l.status === 'mastered')
        .length >= 2,
  },
  {
    id: 'bilingual-explorer',
    title: 'Bilingual Explorer',
    malaySubtitle: 'Penjelajah Dwibahasa',
    description: 'Complete at least one lesson in both English → Malay and Malay → English.',
    descriptionMs: 'Lengkapkan satu pelajaran bagi setiap arah kursus.',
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
    descriptionMs: 'Dapatkan sekurang-kurangnya 90% dalam satu pelajaran.',
    check: (p) => Object.values(p.lessons).some((l) => l.bestScore >= 90),
  },
  {
    id: 'review-keeper',
    title: 'Memory Keeper',
    malaySubtitle: 'Ingatan Mantap',
    description: 'Complete three card reviews.',
    descriptionMs: 'Ulang kaji tiga kad.',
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
