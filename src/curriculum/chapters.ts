import type { CourseDirection, Unit } from './types';

export type ChapterId = 'chapter-1' | 'chapter-2' | 'chapter-3' | 'chapter-4' | 'chapter-5';

export type ChapterStatus = 'published' | 'coming-soon';

export interface ChapterDefinition {
  id: ChapterId;
  order: number;
  titleEn: string;
  titleMs: string;
  subtitleEn: string;
  subtitleMs: string;
  cefrTarget: 'A1 Foundations' | 'A1 Applied' | 'A2 Foundations' | 'A2 Applied' | 'B1 Intermediate';
  cefrDescriptorEn: string;
  cefrDescriptorMs: string;
  unitStart: number;
  unitEnd: number;
  status: ChapterStatus;
  accentColor: string;
  passportAchievement: {
    code: string;
    titleEn: string;
    titleMs: string;
    mottoEn: string;
    mottoMs: string;
  };
}

export const CEFR_HONEST_DISCLAIMER_EN =
  'CEFR labels indicate learning targets aligned with official CEFR descriptors. Completing a chapter builds real skills but is not a formal language certification.';

export const CEFR_HONEST_DISCLAIMER_MS =
  'Label CEFR menunjukkan sasaran pembelajaran sejajar dengan deskriptor CEFR rasmi. Menamatkan bab membina kemahiran sebenar tetapi bukan pensijilan bahasa rasmi.';

export const CHAPTER_DEFINITIONS: ChapterDefinition[] = [
  {
    id: 'chapter-1',
    order: 1,
    titleEn: 'Selamat Datang!',
    titleMs: 'Selamat Datang!',
    subtitleEn: 'Units 1–10 · Core words, greetings, dining, daily life & essentials',
    subtitleMs: 'Unit 1–10 · Asas perbualan, ucapan, makanan, rutin & komunikasi harian',
    cefrTarget: 'A1 Foundations',
    cefrDescriptorEn:
      'Recognize and use familiar everyday words, greetings, numbers, prices, and basic phrases to navigate Malaysia.',
    cefrDescriptorMs:
      'Mengenali dan menggunakan kata harian, ucapan sopan, nombor, harga, dan frasa asas untuk berkomunikasi dengan yakin.',
    unitStart: 1,
    unitEnd: 10,
    status: 'published',
    accentColor: '#059669',
    passportAchievement: {
      code: 'MY-CH1-A1',
      titleEn: 'Chapter 1: A1 Foundations Seal',
      titleMs: 'Bab 1: Cop Asas A1',
      mottoEn: 'Completed Units 1–10 & Foundations Mastery',
      mottoMs: 'Menamatkan Unit 1–10 & Penguasaan Asas',
    },
  },
  {
    id: 'chapter-2',
    order: 2,
    titleEn: 'Jom Belajar!',
    titleMs: 'Jom Belajar!',
    subtitleEn: 'Units 11–20 · Complete sentences, routines, plans, health & problem-solving',
    subtitleMs: 'Unit 11–20 · Ayat lengkap, rutin, rancangan, kesihatan & penyelesaian masalah',
    cefrTarget: 'A1 Applied',
    cefrDescriptorEn:
      'Form complete sentences, describe habits and preferences, make plans, follow short dialogues, and handle familiar everyday situations.',
    cefrDescriptorMs:
      'Membina ayat lengkap, menerangkan rutin dan minat, merancang aktiviti, memahami dialog pendek, serta mengendalikan situasi harian.',
    unitStart: 11,
    unitEnd: 20,
    status: 'published',
    accentColor: '#0284C7',
    passportAchievement: {
      code: 'MY-CH2-A1',
      titleEn: 'Chapter 2: A1 Applied Explorer Seal',
      titleMs: 'Bab 2: Cop Peneroka A1 Terapan',
      mottoEn: 'Completed Units 11–20 & A1 Conversation Mastery',
      mottoMs: 'Menamatkan Unit 11–20 & Penguasaan Perbualan A1',
    },
  },
  {
    id: 'chapter-3',
    order: 3,
    titleEn: 'Teroka Malaysia',
    titleMs: 'Teroka Malaysia',
    subtitleEn: 'Units 21–30 · Past experiences, stories, services & neighbourhood life',
    subtitleMs: 'Unit 21–30 · Pengalaman lalu, cerita, perkhidmatan & kehidupan komuniti',
    cefrTarget: 'A2 Foundations',
    cefrDescriptorEn:
      'Coming soon — exchange routine information, recount past experiences, and compare options comfortably.',
    cefrDescriptorMs:
      'Akan datang — bertukar maklumat rutin, menceritakan pengalaman lalu, dan membuat perbandingan dengan selesa.',
    unitStart: 21,
    unitEnd: 30,
    status: 'coming-soon',
    accentColor: '#D97706',
    passportAchievement: {
      code: 'MY-CH3-A2',
      titleEn: 'Chapter 3: A2 Foundations Seal',
      titleMs: 'Bab 3: Cop Asas A2',
      mottoEn: 'Coming Soon · Units 21–30',
      mottoMs: 'Akan Datang · Unit 21–30',
    },
  },
  {
    id: 'chapter-4',
    order: 4,
    titleEn: 'Sembang Santai',
    titleMs: 'Sembang Santai',
    subtitleEn: 'Units 31–40 · Natural social conversations, opinions & workplace teamwork',
    subtitleMs: 'Unit 31–40 · Perbualan sosial santai, pendapat & kerjasama tempat kerja',
    cefrTarget: 'A2 Applied',
    cefrDescriptorEn:
      'Coming soon — handle spontaneous conversations, explain reasons, and follow multi-turn local stories.',
    cefrDescriptorMs:
      'Akan datang — mengendalikan perbualan spontan, memberi sebab, dan mengikuti cerita harian.',
    unitStart: 31,
    unitEnd: 40,
    status: 'coming-soon',
    accentColor: '#7C3AED',
    passportAchievement: {
      code: 'MY-CH4-A2',
      titleEn: 'Chapter 4: A2 Applied Seal',
      titleMs: 'Bab 4: Cop A2 Terapan',
      mottoEn: 'Coming Soon · Units 31–40',
      mottoMs: 'Akan Datang · Unit 31–40',
    },
  },
  {
    id: 'chapter-5',
    order: 5,
    titleEn: 'Fasih & Yakin',
    titleMs: 'Fasih & Yakin',
    subtitleEn: 'Units 41–50 · Independent discussion, media comprehension & nuanced expression',
    subtitleMs: 'Unit 41–50 · Perbincangan bebas, kefahaman media & ungkapan bernuansa',
    cefrTarget: 'B1 Intermediate',
    cefrDescriptorEn:
      'Coming soon — navigate travel, study, and workplace discussions independently across formal and everyday registers.',
    cefrDescriptorMs:
      'Akan datang — mengemudi perbincangan perjalanan, pengajian dan kerjaya secara berdikari dalam ragam formal dan santai.',
    unitStart: 41,
    unitEnd: 50,
    status: 'coming-soon',
    accentColor: '#DC2626',
    passportAchievement: {
      code: 'MY-CH5-B1',
      titleEn: 'Chapter 5: B1 Intermediate Seal',
      titleMs: 'Bab 5: Cop Pertengahan B1',
      mottoEn: 'Coming Soon · Units 41–50',
      mottoMs: 'Akan Datang · Unit 41–50',
    },
  },
];

export function getChapterForUnitOrder(unitOrder: number): ChapterDefinition {
  return (
    CHAPTER_DEFINITIONS.find((ch) => unitOrder >= ch.unitStart && unitOrder <= ch.unitEnd) ??
    CHAPTER_DEFINITIONS[0]
  );
}

export function getChapterById(chapterId: ChapterId): ChapterDefinition {
  return CHAPTER_DEFINITIONS.find((ch) => ch.id === chapterId) ?? CHAPTER_DEFINITIONS[0];
}

export function getUnitsForChapter(units: Unit[], chapterOrder: number): Unit[] {
  const ch = CHAPTER_DEFINITIONS.find((c) => c.order === chapterOrder);
  if (!ch) return [];
  return units.filter((u) => u.order >= ch.unitStart && u.order <= ch.unitEnd);
}

export function getLocalizedChapterCopy(chapter: ChapterDefinition, courseId: CourseDirection) {
  const isMsUi = courseId === 'ms-to-en';
  return {
    title: isMsUi ? chapter.titleMs : chapter.titleEn,
    subtitle: isMsUi ? chapter.subtitleMs : chapter.subtitleEn,
    cefrDescriptor: isMsUi ? chapter.cefrDescriptorMs : chapter.cefrDescriptorEn,
    disclaimer: isMsUi ? CEFR_HONEST_DISCLAIMER_MS : CEFR_HONEST_DISCLAIMER_EN,
    passportTitle: isMsUi ? chapter.passportAchievement.titleMs : chapter.passportAchievement.titleEn,
    passportMotto: isMsUi ? chapter.passportAchievement.mottoMs : chapter.passportAchievement.mottoEn,
  };
}
