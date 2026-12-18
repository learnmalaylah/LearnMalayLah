import { BookOpen, CheckCircle2, Lightbulb, Users, XCircle } from 'lucide-react';
import type { GrammarConcept } from '../curriculum/types';
import { AudioButton } from './AudioButton';

interface GrammarIntroPanelProps {
  concept: GrammarConcept;
  isMsUi?: boolean;
}

/**
 * Interactive visual teaching block for dedicated Grammar Lessons.
 * Teaches the rule clearly in plain language with visual scenarios, progressive word-order
 * ladders, word-by-word breakdowns, and separate word audio BEFORE assessment begins.
 */
export function GrammarIntroPanel({ concept, isMsUi = false }: GrammarIntroPanelProps) {
  return (
    <div style={{ display: 'grid', gap: '10px' }} aria-label="Grammar rule guide">
      {/* Memory Rule Banner */}
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--brand-primary-soft)',
          border: '1.5px solid color-mix(in srgb, var(--brand-primary) 35%, transparent)',
          display: 'grid',
          gap: '4px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontWeight: 800,
            fontSize: '0.86rem',
            color: 'var(--brand-primary-ink)',
          }}
        >
          <Lightbulb size={16} aria-hidden="true" />
          <span>{concept.ruleTitle}</span>
        </div>
        <p style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
          {concept.memoryRule}
        </p>
        <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.38 }}>
          {concept.explanation}
        </p>
      </div>

      {/* Individual word audio controls (e.g. Kita & Kami separately, Mahu & Nak separately) */}
      {concept.audioWords && concept.audioWords.length > 0 && (
        <div style={{ display: 'grid', gap: '6px' }}>
          {concept.audioWords.map((word) => (
            <div
              key={`${word.audioId}-${word.label}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
                padding: '7px 10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
              }}
            >
              <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{word.label}</span>
              <AudioButton
                audioId={word.audioId}
                text={word.audioText}
                lang={word.audioLang}
                compact
                showSlow
                label={isMsUi ? 'Dengar' : 'Listen'}
              />
            </div>
          ))}
        </div>
      )}

      {/* Visual Pronoun Scenarios (e.g. Kita vs Kami with Rimau & friends) */}
      {concept.scenarioCards && concept.scenarioCards.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '8px',
          }}
        >
          {concept.scenarioCards.map((card) => (
            <div
              key={card.title}
              style={{
                padding: '10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                border: card.listenerIncluded
                  ? '1.5px solid var(--brand-primary)'
                  : '1.5px solid var(--border-strong)',
                display: 'grid',
                gap: '5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>{card.title}</strong>
                <span
                  className={`badge ${card.listenerIncluded ? 'badge-standard' : 'badge-conversational'}`}
                  style={{ fontSize: '0.7rem', padding: '2px 7px' }}
                >
                  {card.badge}
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <Users size={14} aria-hidden="true" style={{ flexShrink: 0, color: 'var(--brand-primary-ink)' }} />
                <span>{card.participants}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                “{card.example}”
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {card.translation}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Progressive Word-Order Ladder (e.g. Kunci -> Kunci rumah -> Kunci rumah saya -> Ini kunci rumah saya) */}
      {concept.progressiveSteps && concept.progressiveSteps.length > 0 && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-subtle)',
            display: 'grid',
            gap: '6px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
            }}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>{isMsUi ? 'Langkah Demi Langkah' : 'Step-by-Step Build'}</span>
          </div>
          {concept.progressiveSteps.map((step, i) => (
            <div
              key={step.phrase}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
                paddingTop: i > 0 ? '5px' : 0,
                borderTop: i > 0 ? '1px solid var(--border-subtle)' : 'none',
              }}
            >
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                {i + 1}. {step.phrase}
              </strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {step.gloss}
                {step.note ? ` · ${step.note}` : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Word-by-word breakdown pills */}
      {concept.wordBreakdown && concept.wordBreakdown.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {concept.wordBreakdown.map((part) => (
            <div
              key={`${part.word}-${part.role}`}
              style={{
                padding: '5px 9px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.8rem',
              }}
            >
              <strong>{part.word}</strong>{' '}
              <span style={{ color: 'var(--text-secondary)' }}>({part.role})</span>
            </div>
          ))}
        </div>
      )}

      {/* Right vs Wrong Examples */}
      {concept.examples.length > 0 && (
        <div style={{ display: 'grid', gap: '6px' }}>
          {concept.examples.map((ex) => (
            <div
              key={ex.correct}
              style={{
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-subtle)',
                fontSize: '0.82rem',
                display: 'grid',
                gap: '3px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-success-ink)', fontWeight: 700 }}>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{ex.correct}</span>
                <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>— {ex.translation}</span>
              </div>
              {ex.incorrect && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-error-ink)' }}>
                  <XCircle size={14} aria-hidden="true" />
                  <span style={{ textDecoration: 'line-through' }}>{ex.incorrect}</span>
                </div>
              )}
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.79rem' }}>{ex.why}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
