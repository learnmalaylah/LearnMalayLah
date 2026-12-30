/**
 * Rimau Learning Companion Engine (Phase 6).
 *
 * Provides supportive, contextual Malaysian companion reactions without
 * interrupting every answer. Reuses existing animation & sound preferences.
 */

import type { RimauAnimationState } from '../components/rimauStates';

export type RimauCompanionContext =
  | 'thinking'
  | 'curious'
  | 'encouraging'
  | 'listening'
  | 'speaking'
  | 'explaining'
  | 'celebrating'
  | 'comforting';

export interface RimauCompanionReaction {
  state: RimauAnimationState;
  lineEn: string;
  lineMs: string;
}

const REACTIONS: Record<RimauCompanionContext, RimauCompanionReaction[]> = {
  thinking: [
    { state: 'thinking', lineEn: 'Take your time — you have got this!', lineMs: 'Ambil masa anda — anda boleh!' },
    { state: 'thinking', lineEn: 'Look closely at the word order.', lineMs: 'Perhatikan susunan kata dengan tenang.' },
  ],
  curious: [
    { state: 'curious', lineEn: 'Ooh, a real Malaysian phrase to explore!', lineMs: 'Menarik! Mari terokai ungkapan baharu ini.' },
  ],
  encouraging: [
    { state: 'encouraging', lineEn: 'Bagus! Steady practice makes it click.', lineMs: 'Bagus! Latihan berterusan membina keyakinan.' },
    { state: 'encouraging', lineEn: 'Keep going — your Malay is sounding more natural!', lineMs: 'Teruskan — sebutan dan pilihan kata anda makin mantap!' },
  ],
  listening: [
    { state: 'listening', lineEn: 'Listen closely — try Slow speed anytime.', lineMs: 'Dengar dengan teliti — cuba kelajuan perlahan bila-bila masa.' },
  ],
  speaking: [
    { state: 'speaking', lineEn: 'Speak naturally at your own pace!', lineMs: 'Sebut dengan tenang mengikut rentak anda!' },
  ],
  explaining: [
    { state: 'explaining', lineEn: 'Here is a quick tip to remember this next time.', lineMs: 'Ini tip ringkas supaya lebih mudah diingat nanti.' },
  ],
  celebrating: [
    { state: 'cheering', lineEn: 'Syabas! Fantastic momentum!', lineMs: 'Syabas! Semangat yang luar biasa!' },
  ],
  comforting: [
    { state: 'comforting', lineEn: 'Tak apa! Every mistake helps your memory stick.', lineMs: 'Tak apa! Setiap kesilapan membantu ingatan anda lebih kuat.' },
    { state: 'comforting', lineEn: 'No worries — let us try that together!', lineMs: 'Jangan risau — mari kita cuba bersama!' },
  ],
};

export function pickRimauCompanionReaction(
  context: RimauCompanionContext,
  seed: number = 0,
): RimauCompanionReaction {
  const pool = REACTIONS[context];
  return pool[Math.abs(seed) % pool.length];
}
