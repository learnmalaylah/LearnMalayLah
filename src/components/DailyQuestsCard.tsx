import { CheckCircle2, Flame, Sparkles, Target, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { useGamificationFeedback } from '../context/GamificationFeedbackContext';
import {
  buildDailyQuests,
  DAILY_GOAL_TIERS,
  type DailyQuestItem,
} from '../engine/dailyQuests';
import { buildAchievementEvent } from '../engine/gamificationCoordinator';
import { getLocalDateKey } from '../engine/srs';

export function DailyQuestsCard() {
  const { state, updateProfile, claimDailyQuestReward } = useAppState();
  const { triggerCelebration, unlockAudio } = useGamificationFeedback();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const todayKey = getLocalDateKey();
  const minutesToday = state.progress.dailyMinutes[todayKey] ?? 0;
  const dailyGoalMinutes = state.profile.dailyGoalMinutes;
  const goalPct = Math.min(100, Math.round((minutesToday / dailyGoalMinutes) * 100));
  const quests = buildDailyQuests(state.progress, dailyGoalMinutes, todayKey);

  const handleClaim = (quest: DailyQuestItem) => {
    if (!quest.completed || quest.claimed) return;
    unlockAudio();
    const res = claimDailyQuestReward(quest.id, quest.xpReward);
    if (res.claimed && res.xpAwarded > 0) {
      triggerCelebration(
        buildAchievementEvent({
          achievementId: `daily-quest-${todayKey}-${quest.id}`,
          category: 'xp-milestone',
          title: isMsUi ? 'Misi Harian Selesai!' : 'Daily Quest Complete!',
          malaySubtitle: isMsUi ? quest.titleMs : quest.titleEn,
          description: isMsUi
            ? 'Usaha harian yang konsisten membina keyakinan bahasa.'
            : 'Consistent daily practice builds lasting fluency.',
          metricValue: `+${res.xpAwarded} XP`,
          isMsUi,
        }),
      );
    }
  };

  return (
    <section
      className="card card-padded"
      aria-label={isMsUi ? 'Matlamat & Misi Harian' : 'Daily Goal and Quests'}
      data-testid="daily-quests-card"
      style={{ display: 'grid', gap: '12px', marginBottom: '14px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Target size={18} style={{ color: 'var(--brand-primary-ink)' }} aria-hidden="true" />
          <h2 style={{ fontSize: '1.02rem', margin: 0 }}>
            {isMsUi ? 'Matlamat & Misi Harian' : 'Daily Goal & Quests'}
          </h2>
        </div>
        <span className="badge badge-neutral" style={{ fontSize: '0.78rem' }}>
          <Flame size={13} aria-hidden="true" />
          <span>
            {minutesToday}/{dailyGoalMinutes} min ({goalPct}%)
          </span>
        </span>
      </div>

      {/* Inline Casual (5m) / Regular (10m) / Committed (15m) goal selector */}
      <div role="group" aria-label="Daily learning goal" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        {DAILY_GOAL_TIERS.map((tier) => {
          const active = dailyGoalMinutes === tier.minutes;
          return (
            <button
              key={tier.id}
              type="button"
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
              aria-pressed={active}
              onClick={() => updateProfile({ dailyGoalMinutes: tier.minutes })}
              style={{ minHeight: '38px' }}
            >
              <span>
                {isMsUi ? tier.labelMs : tier.labelEn} ({tier.minutes}m)
              </span>
            </button>
          );
        })}
      </div>

      {/* Progress bar */}
      <div
        role="progressbar"
        aria-valuenow={goalPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Daily goal progress"
        style={{
          height: '8px',
          borderRadius: '999px',
          background: 'var(--bg-subtle)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${goalPct}%`,
            height: '100%',
            background: 'linear-gradient(90deg, var(--brand-primary), #f59e0b)',
            transition: 'width 260ms ease',
          }}
        />
      </div>

      {/* 3 Achievable Daily Quests (Zero mic or ad requirements) */}
      <div style={{ display: 'grid', gap: '8px' }}>
        {quests.map((q) => {
          const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
          return (
            <div
              key={q.id}
              data-testid={`daily-quest-${q.id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1, minWidth: '180px', display: 'grid', gap: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {q.claimed ? (
                    <CheckCircle2 size={16} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
                  ) : (
                    <Trophy size={15} style={{ color: '#d97706' }} aria-hidden="true" />
                  )}
                  <strong style={{ fontSize: '0.88rem' }}>
                    {isMsUi ? q.titleMs : q.titleEn}
                  </strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  <span>
                    {q.current}/{q.target}
                  </span>
                  <div style={{ flex: 1, maxWidth: '120px', height: '5px', borderRadius: '999px', background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--brand-primary)' }} />
                  </div>
                  <span>+{q.xpReward} XP</span>
                </div>
              </div>

              {q.completed && !q.claimed ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleClaim(q)}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{isMsUi ? 'Tuntut' : 'Claim'}</span>
                </button>
              ) : q.claimed ? (
                <span className="badge badge-standard" style={{ fontSize: '0.74rem' }}>
                  {isMsUi ? 'Dituntut' : 'Claimed'}
                </span>
              ) : (
                <Link to={q.ctaTo} className="btn btn-ghost btn-sm">
                  {isMsUi ? 'Mula' : 'Go'}
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
