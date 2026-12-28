import { Check, Copy, ExternalLink, Flag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { APP_VERSION_DISPLAY, FEEDBACK_ISSUES_URL } from '../config/appMeta';

export type FeedbackCategory =
  | 'Incorrect translation'
  | 'Confusing explanation'
  | 'Audio or pronunciation problem'
  | 'Visual or layout bug'
  | 'Technical problem'
  | 'General suggestion';

const CATEGORIES: { value: FeedbackCategory; labelEn: string; labelMs: string }[] = [
  {
    value: 'Incorrect translation',
    labelEn: 'Incorrect translation',
    labelMs: 'Terjemahan kurang tepat',
  },
  {
    value: 'Confusing explanation',
    labelEn: 'Confusing explanation',
    labelMs: 'Penjelasan mengelirukan',
  },
  {
    value: 'Audio or pronunciation problem',
    labelEn: 'Audio or pronunciation problem',
    labelMs: 'Masalah audio atau sebutan',
  },
  {
    value: 'Visual or layout bug',
    labelEn: 'Visual or layout bug',
    labelMs: 'Pepijat paparan atau susun atur',
  },
  {
    value: 'Technical problem',
    labelEn: 'Technical problem',
    labelMs: 'Masalah teknikal',
  },
  {
    value: 'General suggestion',
    labelEn: 'General suggestion',
    labelMs: 'Cadangan umum',
  },
];

export interface BetaFeedbackContext {
  screen?: string;
  courseId?: string;
  lessonId?: string;
  lessonTitle?: string;
  exerciseId?: string;
}

interface BetaFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  context?: BetaFeedbackContext;
  isMsUi?: boolean;
}

function buildStructuredFeedbackReport(
  category: FeedbackCategory,
  details: string,
  context?: BetaFeedbackContext,
): string {
  const lines = [
    'LearnMalayLah Beta Feedback',
    `Version: ${APP_VERSION_DISPLAY}`,
    `Category: ${category}`,
  ];
  if (context?.courseId) lines.push(`Course: ${context.courseId}`);
  if (context?.lessonId) {
    lines.push(
      `Lesson: ${context.lessonId}${context.lessonTitle ? ` (${context.lessonTitle})` : ''}`,
    );
  }
  if (context?.exerciseId) lines.push(`Exercise: ${context.exerciseId}`);
  if (context?.screen) lines.push(`Screen: ${context.screen}`);
  if (typeof window !== 'undefined') {
    lines.push(`Viewport: ${window.innerWidth}x${window.innerHeight}`);
  }
  lines.push('');
  lines.push('Details:');
  lines.push(details.trim() || '(No extra note provided)');
  return lines.join('\n');
}

export function BetaFeedbackModal({
  open,
  onClose,
  context,
  isMsUi = false,
}: BetaFeedbackModalProps) {
  const [category, setCategory] = useState<FeedbackCategory>('Incorrect translation');
  const [details, setDetails] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const reportText = buildStructuredFeedbackReport(category, details, context);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(reportText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = reportText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  const githubUrl = `${FEEDBACK_ISSUES_URL}?title=${encodeURIComponent(
    `[Beta Feedback] ${category}${context?.lessonId ? ` (${context.lessonId})` : ''}`,
  )}&body=${encodeURIComponent(reportText)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="beta-feedback-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 130,
        background: 'rgba(10, 22, 18, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding:
          'calc(16px + env(safe-area-inset-top, 0px)) 16px calc(16px + env(safe-area-inset-bottom, 0px))',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card-elevated card-padded animate-rise"
        style={{
          width: '100%',
          maxWidth: '460px',
          maxHeight: '88dvh',
          overflowY: 'auto',
          display: 'grid',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Flag size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <div>
              <h2 id="beta-feedback-title" style={{ fontSize: '1.1rem' }}>
                {isMsUi ? 'Lapor Masalah / Hantar Maklum Balas' : 'Report a Problem / Send Feedback'}
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {APP_VERSION_DISPLAY}
                {context?.lessonId ? ` · ${context.lessonId}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={isMsUi ? 'Tutup borang maklum balas' : 'Close feedback dialog'}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          {isMsUi
            ? 'Tiada akaun atau maklumat peribadi diperlukan. Pilih kategori, tulis nota ringkas, kemudian salin laporan untuk dihantar melalui WhatsApp, e-mel, atau GitHub.'
            : 'No account or personal details needed. Pick a category, add a short note, and copy the structured report to share via WhatsApp, message, email, or GitHub.'}
        </p>

        <div style={{ display: 'grid', gap: '6px' }}>
          <label
            htmlFor="feedback-category-select"
            style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}
          >
            {isMsUi ? 'Kategori' : 'Category'}
          </label>
          <select
            id="feedback-category-select"
            className="text-input"
            value={category}
            onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
            style={{ minHeight: '44px' }}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {isMsUi ? c.labelMs : c.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gap: '6px' }}>
          <label
            htmlFor="feedback-details-input"
            style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}
          >
            {isMsUi ? 'Apa yang anda perhatikan?' : 'What did you notice?'}
          </label>
          <textarea
            id="feedback-details-input"
            className="text-input"
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={
              isMsUi
                ? 'Contoh: Sebutan perkataan kurang jelas atau terjemahan perlu diperbaiki...'
                : 'Example: Pronunciation sounded clipped, or translation could be clearer...'
            }
            style={{ resize: 'vertical', minHeight: '84px', padding: '10px 12px' }}
          />
        </div>

        <pre
          aria-label={isMsUi ? 'Pratonton laporan maklum balas' : 'Structured feedback report preview'}
          style={{
            margin: 0,
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.76rem',
            lineHeight: 1.45,
            color: 'var(--text-secondary)',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {reportText}
        </pre>

        {copied && (
          <div
            role="status"
            style={{
              padding: '9px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--status-success-bg)',
              color: 'var(--status-success-ink)',
              fontSize: '0.84rem',
              fontWeight: 700,
            }}
          >
            {isMsUi
              ? 'Laporan disalin! Tampalkan ke dalam WhatsApp atau e-mel untuk dihantar.'
              : 'Report copied! Paste it into WhatsApp, message, or email to send to the team.'}
          </div>
        )}

        <div style={{ display: 'grid', gap: '8px' }}>
          <button
            type="button"
            id="copy-feedback-report-btn"
            className="btn btn-primary btn-block"
            onClick={handleCopy}
          >
            {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
            <span>
              {copied
                ? isMsUi
                  ? 'Disalin ke Papan Keratan'
                  : 'Copied to Clipboard'
                : isMsUi
                  ? 'Salin Laporan Maklum Balas'
                  : 'Copy Feedback Report'}
            </span>
          </button>

          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-block"
          >
            <ExternalLink size={16} aria-hidden="true" />
            <span>
              {isMsUi ? 'Hantar melalui GitHub Issue (Percuma)' : 'Submit via GitHub Issue (Free)'}
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
