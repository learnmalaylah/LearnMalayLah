import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DailyQuestsCard } from '../../components/DailyQuestsCard';
import { RealLifePracticeSession } from '../../components/RealLifePracticeSession';
import { RIMAU_ANIMATION_STATES } from '../../components/rimauStates';
import { AppStateProvider } from '../../context/AppStateContext';
import { GamificationFeedbackProvider } from '../../context/GamificationFeedbackContext';
import { getCourse } from '../../curriculum';
import { STATIC_AUDIO_MANIFEST } from '../../curriculum/audioManifest';
import {
  ILLUSTRATION_CATALOG,
  inferIllustrationIdForVocab,
} from '../../curriculum/illustrations';
import {
  getRealLifeScenariosForCourse,
  REAL_LIFE_SCENARIOS,
} from '../../curriculum/realLifeScenarios';
import { createDefaultGuestState } from '../../storage/db';
import { buildDailyQuests } from '../dailyQuests';
import { evaluateTextAnswer } from '../evaluator';
import { pickRimauCompanionReaction } from '../rimauCompanion';
import { buildSmartReviewPlan, getDashboardRecommendation } from '../smartReview';

describe('Phase 1 — Personalized Learning & Smart Review', () => {
  it('prioritizes recent mistakes and weak vocabulary and respects guest Unit 1 boundaries', () => {
    const course = getCourse('en-to-ms');
    const unit1VocabId = course.units[0].lessons[0].vocabulary[0].id;
    const unit2VocabId = course.units[1].lessons[0].vocabulary[0].id;

    const base = createDefaultGuestState();
    base.progress.recentMistakeVocabIds = [unit1VocabId, unit2VocabId];
    base.progress.mistakeHistory = [
      {
        id: 'm1',
        courseId: 'en-to-ms',
        lessonId: course.units[0].lessons[0].id,
        exerciseId: 'ex-1',
        exerciseType: 'translation',
        category: 'word-order',
        vocabId: unit1VocabId,
        prompt: 'Translate hot tea',
        expectedAnswer: 'teh panas',
        userInput: 'panas teh',
        timestamp: Date.now(),
      },
    ];

    const guestPlan = buildSmartReviewPlan(base.progress, 'en-to-ms', { isAuthenticated: false });
    expect(guestPlan.cards.length).toBeGreaterThan(0);
    expect(guestPlan.cards[0].vocab.id).toBe(unit1VocabId);
    expect(guestPlan.cards[0].reason).toBe('recent-mistake');
    expect(guestPlan.cards.some((c) => c.vocab.id === unit2VocabId)).toBe(false);

    const authPlan = buildSmartReviewPlan(base.progress, 'en-to-ms', { isAuthenticated: true });
    expect(authPlan.cards.some((c) => c.vocab.id === unit2VocabId)).toBe(true);

    const rec = getDashboardRecommendation(base.progress, 'en-to-ms', false);
    expect(rec.kind).toBe('mistakes');
    expect(rec.titleEn).toMatch(/Practise 1 word you struggled with/i);
  });
});

describe('Phase 2 — Interactive Real-Life Practice Scenarios', () => {
  it('provides 6 independently authored scenarios per course (12 total), all REVIEW_REQUIRED with valid audio IDs and zero Indonesian comparisons', () => {
    const enMs = getRealLifeScenariosForCourse('en-to-ms');
    const msEn = getRealLifeScenariosForCourse('ms-to-en');
    expect(enMs.length).toBe(6);
    expect(msEn.length).toBe(6);
    expect(REAL_LIFE_SCENARIOS.length).toBe(12);

    for (const sc of REAL_LIFE_SCENARIOS) {
      expect(sc.reviewStatus).toBe('REVIEW_REQUIRED');
      expect(sc.nodes[sc.startNodeId]).toBeDefined();
      const serialized = JSON.stringify(sc).toLowerCase();
      expect(serialized).not.toContain('indonesian');
      expect(serialized).not.toContain('bahasa indonesia');

      for (const turn of Object.values(sc.nodes)) {
        if (turn.speakerAudioId) {
          expect(STATIC_AUDIO_MANIFEST[turn.speakerAudioId]).toBeDefined();
        }
        if (turn.targetAudioId) {
          expect(STATIC_AUDIO_MANIFEST[turn.targetAudioId]).toBeDefined();
        }
      }
    }
  });

  it('supports branching choices and completes a real-life conversation cleanly', () => {
    const mamak = getRealLifeScenariosForCourse('en-to-ms')[0];
    render(
      <MemoryRouter>
        <AppStateProvider>
          <GamificationFeedbackProvider>
            <RealLifePracticeSession scenario={mamak} onExit={() => {}} />
          </GamificationFeedbackProvider>
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('real-life-session')).toBeInTheDocument();
    // Choose the Nasi Lemak branch
    fireEvent.click(screen.getByText(/Saya mahu nasi lemak satu, bungkus ya\./i));
    fireEvent.click(screen.getByRole('button', { name: /Continue Conversation/i }));
    // Verify branching led to the Nasi Lemak sambal node!
    expect(screen.getByText(/Nak sambal lebih atau biasa/i)).toBeInTheDocument();
  });
});

describe('Phase 3 — Diagnostic Mistake Explanations', () => {
  it('explains meaning-changing spelling pairs without weakening protected-pair rejection', () => {
    const res = evaluateTextAnswer('air', 'ais');
    expect(res.isCorrect).toBe(false);
    expect(res.mistakeCategory).toBe('spelling');
    expect(res.diagnosticExplanation).toMatch(/water/i);
    expect(res.correctExample).toContain('ais');
  });

  it('explains word order, missing words, and formal vs informal Malay register differences', () => {
    const orderRes = evaluateTextAnswer('panas teh', 'teh panas');
    expect(orderRes.isCorrect).toBe(false);
    expect(orderRes.mistakeCategory).toBe('word-order');
    expect(orderRes.diagnosticExplanation).toMatch(/word order/i);

    const missingRes = evaluateTextAnswer('terima', 'terima kasih');
    expect(missingRes.isCorrect).toBe(false);
    expect(missingRes.mistakeCategory).toBe('missing-words');
    expect(missingRes.diagnosticExplanation).toContain('kasih');

    const regRes = evaluateTextAnswer('Saya nak makan', 'Saya mahu makan', [], { allowTypos: false });
    expect(regRes.isCorrect).toBe(false);
    expect(regRes.mistakeCategory).toBe('register');
    expect(regRes.diagnosticExplanation).toMatch(/Mahu.*nak/i);
  });
});

describe('Phase 4, 5 & 6 — Daily Goals/Quests, Illustrated Vocab & Rimau Companion', () => {
  it('generates 3 achievable daily quests requiring neither microphone nor ads', () => {
    const base = createDefaultGuestState();
    const quests = buildDailyQuests(base.progress, 10, '2026-12-30');
    expect(quests.length).toBe(3);
    for (const q of quests) {
      expect(q.requiresMicrophone).toBe(false);
      expect(q.requiresAds).toBe(false);
    }

    render(
      <MemoryRouter>
        <AppStateProvider>
          <GamificationFeedbackProvider>
            <DailyQuestsCard />
          </GamificationFeedbackProvider>
        </AppStateProvider>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('daily-quests-card')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Casual \(5m\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Committed \(15m\)/i })).toBeInTheDocument();
  });

  it('includes the 12 new Malaysian vocabulary illustrations and smart inference helper', () => {
    const newIds = [
      'mee-goreng',
      'air-kelapa',
      'satay',
      'syiling-sen',
      'meja-kerusi',
      'kunci-rumah',
      'ibu-bapa',
      'adik-beradik',
      'bas-awam',
      'kereta-my',
      'baju-kurung',
      'hujan-payung',
    ];
    for (const id of newIds) {
      expect(ILLUSTRATION_CATALOG[id]).toBeDefined();
    }
    expect(inferIllustrationIdForVocab('Air kelapa', 'Coconut water')).toBe('air-kelapa');
    expect(inferIllustrationIdForVocab('Hujan', 'Rain')).toBe('hujan-payung');
  });

  it('supports all contextual Rimau learning companion reactions', () => {
    const ids = new Set(RIMAU_ANIMATION_STATES.map((s) => s.id));
    for (const required of ['thinking', 'curious', 'encouraging', 'listening', 'speaking', 'explaining', 'comforting']) {
      expect(ids.has(required as never)).toBe(true);
    }
    const reaction = pickRimauCompanionReaction('comforting', 0);
    expect(reaction.lineEn).toMatch(/Tak apa/i);
  });
});
