import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateExpansionEstimates, extractCurriculumAudioInventory } from './extract.mjs';
import { syncCurriculumAudio } from './sync.mjs';

describe('automated curriculum audio pipeline', () => {
  it('extracts and deduplicates all spoken curriculum and landing phrases', () => {
    const inventory = extractCurriculumAudioInventory();
    expect(inventory.stats.playableLessons).toBeGreaterThanOrEqual(4);
    expect(inventory.stats.uniqueClipsToSynthesize).toBeGreaterThanOrEqual(20);
    expect(inventory.stats.malayClips).toBeGreaterThan(0);
    expect(inventory.stats.englishClips).toBeGreaterThan(0);
    expect(inventory.stats.dedupedById).toBeGreaterThan(0);

    const estimates = calculateExpansionEstimates(inventory.stats);
    expect(estimates).toHaveLength(5);
    expect(estimates[0].fitsAzureF0MonthlyFree).toBe(true);
    expect(estimates[4].fitsAzureF0MonthlyFree).toBe(true);
  });

  it('synthesizes incrementally, skips cached clips, prunes orphans, and writes audioManifest.ts', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lml-pipeline-test-'));
    try {
      const repoRoot = path.resolve(import.meta.dirname, '..', '..');
      fs.cpSync(
        path.join(repoRoot, 'src', 'curriculum', 'courses'),
        path.join(tmpRoot, 'src', 'curriculum', 'courses'),
        { recursive: true },
      );
      fs.mkdirSync(path.join(tmpRoot, 'src', 'pages'), { recursive: true });
      fs.copyFileSync(
        path.join(repoRoot, 'src', 'pages', 'LandingPage.tsx'),
        path.join(tmpRoot, 'src', 'pages', 'LandingPage.tsx'),
      );

      let synthCalls = 0;
      const fakeSynthesizer = async ({ text }) => {
        synthCalls += 1;
        return { buffer: Buffer.from(`FAKE-MP3:${text}`), ext: 'mp3' };
      };

      const firstRun = await syncCurriculumAudio({
        rootDir: tmpRoot,
        provider: 'azure',
        dryRun: false,
        delayMs: 0,
        synthesizer: fakeSynthesizer,
      });

      expect(firstRun.report.synthesized).toBe(firstRun.inventory.stats.uniqueClipsToSynthesize);
      expect(synthCalls).toBe(firstRun.inventory.stats.uniqueClipsToSynthesize);

      const manifestCode = fs.readFileSync(
        path.join(tmpRoot, 'src', 'curriculum', 'audioManifest.ts'),
        'utf8',
      );
      expect(manifestCode).toContain('"ms-my-selamat-pagi"');
      expect(manifestCode).toContain('"en-us-good-morning"');
      expect(manifestCode).toContain('./audio/ms-MY/ms-my-selamat-pagi.mp3');

      const orphanFile = path.join(tmpRoot, 'public', 'audio', 'ms-MY', 'obsolete-clip.mp3');
      fs.writeFileSync(orphanFile, Buffer.from('OLD'));

      const secondRun = await syncCurriculumAudio({
        rootDir: tmpRoot,
        provider: 'azure',
        dryRun: false,
        delayMs: 0,
        synthesizer: fakeSynthesizer,
      });

      expect(secondRun.report.synthesized).toBe(0);
      expect(secondRun.report.reusedCached).toBe(firstRun.inventory.stats.uniqueClipsToSynthesize);
      expect(secondRun.report.prunedOrphans).toBe(1);
      expect(fs.existsSync(orphanFile)).toBe(false);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
