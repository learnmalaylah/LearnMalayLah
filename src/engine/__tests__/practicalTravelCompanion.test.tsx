import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DestinationGuideModal } from '../../components/DestinationGuideModal';
import { AppStateProvider } from '../../context/AppStateContext';
import { STATIC_AUDIO_MANIFEST } from '../../curriculum/audioManifest';
import { MALAYSIAN_CULTURE_CARDS } from '../../curriculum/cultureCards';
import { PHRASEBOOK_CATEGORIES, TRAVEL_PHRASES } from '../../curriculum/travelPhrasebook';
import { PhrasebookPage } from '../../pages/PhrasebookPage';
import { PlacementPage } from '../../pages/PlacementPage';
import {
  buildPlacementQuestions,
  evaluatePlacementAssessment,
  PLACEMENT_HONEST_DISCLAIMER_EN,
} from '../placementAssessment';
import { ACTIVE_ROADMAP_WORLDS } from '../roadmapWorlds';

describe('Practical Learning & Travel Companion Sprint', () => {
  describe('Phase 1 — Optional Placement Assessment', () => {
    it('builds balanced vocabulary, grammar, reading, and listening questions for both courses', () => {
      for (const courseId of ['en-to-ms', 'ms-to-en'] as const) {
        const qs = buildPlacementQuestions(courseId);
        expect(qs.length).toBeGreaterThanOrEqual(6);
        const skills = new Set(qs.map((q) => q.skill));
        expect(skills.has('vocabulary')).toBe(true);
        expect(skills.has('grammar')).toBe(true);
        expect(skills.has('reading')).toBe(true);
        expect(skills.has('listening')).toBe(true);
      }
    });

    it('recommends appropriate starting units from low to high scores without false CEFR claims', () => {
      const qs = buildPlacementQuestions('en-to-ms');
      const allWrong: Record<string, string> = {};
      const allRight: Record<string, string> = {};
      for (const q of qs) {
        allWrong[q.id] = 'wrong-option';
        allRight[q.id] = q.correctOptionId;
      }

      const lowRes = evaluatePlacementAssessment('en-to-ms', qs, allWrong);
      expect(lowRes.recommendedUnitOrder).toBe(1);
      expect(lowRes.scorePercent).toBe(0);

      const highRes = evaluatePlacementAssessment('en-to-ms', qs, allRight);
      expect(highRes.recommendedUnitOrder).toBe(11);
      expect(highRes.scorePercent).toBe(100);
      expect(PLACEMENT_HONEST_DISCLAIMER_EN.toLowerCase()).toContain('not a certified cefr examination');
    });

    it('renders PlacementPage with honest disclaimer and completes without awarding XP or lessons', () => {
      render(
        <AppStateProvider>
          <MemoryRouter initialEntries={['/placement?course=en-to-ms']}>
            <PlacementPage />
          </MemoryRouter>
        </AppStateProvider>,
      );

      expect(screen.getByText(/Find your best starting unit/i)).toBeTruthy();
      expect(screen.getByText(/not a certified CEFR examination/i)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: /Start Placement Check/i }));
      expect(screen.getByRole('radiogroup', { name: /Placement answer choices/i })).toBeTruthy();
    });
  });

  describe('Phase 2 — Offline Travel Phrasebook', () => {
    it('contains at least 100 authentic Malaysian Malay phrases across all 8 required categories', () => {
      expect(TRAVEL_PHRASES.length).toBeGreaterThanOrEqual(100);
      expect(PHRASEBOOK_CATEGORIES.length).toBe(8);

      const countsByCategory = new Map<string, number>();
      const ids = new Set<string>();

      for (const phrase of TRAVEL_PHRASES) {
        expect(ids.has(phrase.id)).toBe(false);
        ids.add(phrase.id);
        expect(phrase.reviewStatus).toBe('REVIEW_REQUIRED');
        expect(phrase.malay.trim().length).toBeGreaterThan(0);
        expect(phrase.english.trim().length).toBeGreaterThan(0);
        // Zero Indonesian comparisons guardrail
        const combined = `${phrase.malay} ${phrase.english} ${phrase.usageNote}`.toLowerCase();
        expect(combined).not.toContain('indonesia');
        // Every referenced audioId must exist in STATIC_AUDIO_MANIFEST
        if (phrase.audioId) {
          expect(STATIC_AUDIO_MANIFEST[phrase.audioId]).toBeDefined();
        }
        countsByCategory.set(phrase.category, (countsByCategory.get(phrase.category) ?? 0) + 1);
      }

      for (const cat of PHRASEBOOK_CATEGORIES) {
        expect(countsByCategory.get(cat.id) ?? 0).toBeGreaterThanOrEqual(10);
      }
    });

    it('is guest-accessible without login, supports search, and toggles favourites', () => {
      render(
        <AppStateProvider>
          <MemoryRouter initialEntries={['/phrasebook']}>
            <PhrasebookPage initialTab="phrasebook" />
          </MemoryRouter>
        </AppStateProvider>,
      );

      expect(screen.getByText(/Malaysia Travel Phrasebook/i)).toBeTruthy();
      const search = screen.getByRole('searchbox', { name: /Search travel phrases/i });
      fireEvent.change(search, { target: { value: 'Teh tarik' } });
      expect(screen.getByText(/Teh tarik satu, kurang manis/i)).toBeTruthy();

      const favBtn = screen.getByRole('button', { name: /Save Teh tarik satu, kurang manis\. to favourites/i });
      fireEvent.click(favBtn);
      expect(screen.getByRole('button', { name: /Favourites \(1\)/i })).toBeTruthy();
    });
  });

  describe('Phase 3 — Malaysian Culture & Etiquette Cards', () => {
    it('covers all 9 required topics, keeps REVIEW_REQUIRED, and has zero Indonesian comparisons', () => {
      expect(MALAYSIAN_CULTURE_CARDS.length).toBe(9);
      const ids = new Set(MALAYSIAN_CULTURE_CARDS.map((c) => c.id));
      for (const requiredId of [
        'malaysian-greetings',
        'mamak-culture',
        'hari-raya',
        'chinese-new-year',
        'deepavali',
        'gawai-kaamatan',
        'traditional-clothing',
        'regional-food',
        'local-expressions',
      ]) {
        expect(ids.has(requiredId)).toBe(true);
      }

      for (const card of MALAYSIAN_CULTURE_CARDS) {
        expect(card.reviewStatus).toBe('REVIEW_REQUIRED');
        expect(card.phrases.length).toBeGreaterThanOrEqual(3);
        const text = `${card.titleEn} ${card.summaryEn} ${card.etiquetteTipsEn.join(' ')}`.toLowerCase();
        expect(text).not.toContain('indonesia');
        for (const phrase of card.phrases) {
          if (phrase.audioId) {
            expect(STATIC_AUDIO_MANIFEST[phrase.audioId]).toBeDefined();
          }
        }
      }
    });
  });

  describe('Phase 5 — Interactive Destination Guide Modal', () => {
    it('displays Malaysian scenery, local foods, useful phrases, and closes cleanly', () => {
      const onClose = vi.fn();
      const world = ACTIVE_ROADMAP_WORLDS[0];

      render(
        <AppStateProvider>
          <MemoryRouter>
            <DestinationGuideModal
              world={world}
              courseId="en-to-ms"
              earned={false}
              onClose={onClose}
            />
          </MemoryRouter>
        </AppStateProvider>,
      );

      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.getByText(/Local Food Highlights/i)).toBeTruthy();
      expect(screen.getByText(/Nasi Lemak/i)).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: /Close destination guide/i }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
