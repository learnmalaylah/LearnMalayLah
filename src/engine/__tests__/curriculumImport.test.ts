import { describe, expect, it } from 'vitest';
import {
  generateCurriculumCsvTemplate,
  validateCurriculumCsv,
} from '../curriculumImport';

describe('Stage 4 — Curriculum CSV Template & Dry-Run Validator', () => {
  it('generates a valid template that passes dry-run validation cleanly', () => {
    const template = generateCurriculumCsvTemplate();
    const res = validateCurriculumCsv(template);
    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.summary.totalRows).toBe(1);
    expect(res.summary.uniqueLessons).toBe(1);
    expect(res.rows[0].reviewStatus).toBe('REVIEW_REQUIRED');
  });

  it('detects duplicate exerciseIds, invalid chapterIds, and Indonesian comparisons in learner-facing copy', () => {
    const header = generateCurriculumCsvTemplate().split('\n')[0];
    const row1 =
      'en-to-ms,chapter-1,en-ms-unit-4,en-ms-u4-l1,At Home,Home vocab,4,dup-ex-1,translation,Hello,Helo,,Greeting,,ms-my-helo,REVIEW_REQUIRED';
    const row2 =
      'en-to-ms,chapter-1,en-ms-unit-4,en-ms-u4-l1,At Home,Home vocab,4,dup-ex-1,translation,Hello,Helo,,Duplicate ID,,ms-my-helo,REVIEW_REQUIRED';
    const row3 =
      'en-to-ms,chapter-1,en-ms-unit-4,en-ms-u4-l1,At Home,Home vocab,4,bad-ex-3,translation,Hello,Helo,,Unlike Bahasa Indonesia this is Malay,,ms-my-helo,REVIEW_REQUIRED';
    const row4 =
      'en-to-ms,chapter-9,en-ms-unit-4,en-ms-u4-l1,At Home,Home vocab,4,bad-ex-4,translation,Hello,Helo,,Bad chapter,,ms-my-helo,REVIEW_REQUIRED';

    const res = validateCurriculumCsv(`${header}\n${row1}\n${row2}\n${row3}\n${row4}\n`);
    expect(res.valid).toBe(false);
    expect(res.duplicates).toContain('dup-ex-1');
    expect(res.errors.some((e) => e.message.includes('Indonesian'))).toBe(true);
    expect(res.errors.some((e) => e.message.includes('Invalid chapterId'))).toBe(true);
  });
});
