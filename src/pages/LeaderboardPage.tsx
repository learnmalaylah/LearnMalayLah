import { ArrowLeft, Clock, Info, ShieldCheck, Sparkles, Trophy, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LearnerAvatar } from '../components/LearnerAvatar';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';
import { fetchWeeklyLeaderboard, type WeeklyLeaderboardResponse } from '../engine/cloudSync';
import { formatWeeklyCountdown } from '../engine/weeklyWindow';

export function LeaderboardPage() {
  const { state, featureFlags } = useAppState();
  const { user } = useAuth();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';

  const [scope, setScope] = useState<'global' | 'friends'>('global');
  const [board, setBoard] = useState<WeeklyLeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void fetchWeeklyLeaderboard(state, user?.uid ?? null, scope).then((res) => {
      if (active) {
        setBoard(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [scope, state, user?.uid]);

  if (!featureFlags.publicLeaderboardEnabled) {
    return (
      <div className="container-narrow" style={{ paddingTop: '24px' }}>
        <div className="card card-padded" style={{ display: 'grid', gap: '12px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.25rem', margin: 0 }}>Weekly Leaderboard Paused</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Leaderboards are currently turned off by the app administrator.
          </p>
          <Link to="/learn" className="btn btn-primary">
            Back to Learn
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-canvas)', paddingBottom: '48px' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="container-narrow"
          style={{ minHeight: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}
        >
          <Link to="/profile" className="btn btn-secondary" style={{ minHeight: '44px', padding: '0 14px' }}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Profil' : 'Profile'}</span>
          </Link>
          {board && (
            <span
              className="badge badge-conversational"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              title="Resets Monday 00:00 Malaysia Time (UTC+8)"
            >
              <Clock size={13} aria-hidden="true" />
              <span>Resets in {formatWeeklyCountdown(board.msRemaining)}</span>
            </span>
          )}
        </div>
      </header>

      <main className="container-narrow" style={{ paddingTop: '18px', display: 'grid', gap: '14px' }}>
        <section className="card-elevated card-padded" style={{ display: 'grid', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Trophy size={24} aria-hidden="true" style={{ color: 'var(--brand-gold-ink)' }} />
              <div>
                <h1 style={{ fontSize: '1.3rem', margin: 0 }}>
                  {isMsUi ? 'Papan Pendahulu Mingguan' : 'Weekly XP Leaderboard'}
                </h1>
                <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {board ? `Week of ${board.weekKey} · Monday 00:00 MYT (UTC+8)` : 'Loading weekly window...'}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${scope === 'global' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setScope('global')}
              >
                Global
              </button>
              <button
                type="button"
                className={`btn btn-sm ${scope === 'friends' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setScope('friends')}
              >
                Friends
              </button>
              <Link to="/friends" className="btn btn-ghost btn-sm">
                Manage Friends
              </Link>
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-muted)',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
            }}
          >
            <Info size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              Only verified lessons and reviews completed this week count toward weekly rankings.
              Rewarded ads and imported guest backups never inflate leaderboard scores.
            </span>
          </div>
        </section>

        {!user && (
          <section className="card card-padded" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <RimauMascot size="sm" mood="waving" />
              <div>
                <strong style={{ fontSize: '0.94rem' }}>Join with an optional account</strong>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Guest learners keep all personal XP locally. Sign in and opt in to appear on the weekly board.
                </p>
              </div>
            </div>
            <Link to="/auth" className="btn btn-primary" style={{ minHeight: '44px' }}>
              <UserCheck size={16} aria-hidden="true" />
              <span>Sign In</span>
            </Link>
          </section>
        )}

        {user && !board?.currentUserOptedIn && (
          <section className="card card-padded" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem' }}>
              <ShieldCheck size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
              <span>
                Your profile is private by default. Set a public username &amp; opt in from Profile to appear here.
              </span>
            </div>
            <Link to="/profile" className="btn btn-secondary btn-sm" style={{ minHeight: '40px' }}>
              Update Privacy in Profile
            </Link>
          </section>
        )}

        <section className="card card-padded" style={{ display: 'grid', gap: '10px' }} aria-label="Weekly rankings">
          {loading ? (
            <p style={{ margin: 0, textAlign: 'center', color: 'var(--text-secondary)' }}>
              Loading rankings...
            </p>
          ) : !board || board.entries.length === 0 ? (
            <div style={{ display: 'grid', justifyItems: 'center', gap: '10px', padding: '18px 8px', textAlign: 'center' }}>
              <RimauMascot size="sm" mood="idle" />
              <strong style={{ fontSize: '1rem' }}>No public rankings yet this week</strong>
              <p style={{ margin: 0, maxWidth: '380px', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                LearnMalayLah never populates leaderboards with fake users. Complete a lesson after
                opting in from your Profile to claim the #1 spot for this MYT week!
              </p>
            </div>
          ) : (
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '8px' }}>
              {board.entries.map((entry) => (
                <li
                  key={entry.uid}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: entry.isCurrentUser
                      ? '2px solid var(--brand-primary)'
                      : '1px solid var(--border-subtle)',
                    background: entry.isCurrentUser
                      ? 'color-mix(in srgb, var(--brand-primary) 10%, var(--bg-surface))'
                      : 'var(--bg-elevated)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span
                      style={{
                        width: '28px',
                        textAlign: 'center',
                        fontWeight: 800,
                        color: entry.rank <= 3 ? 'var(--brand-gold-ink)' : 'var(--text-secondary)',
                      }}
                    >
                      #{entry.rank}
                    </span>
                    <LearnerAvatar avatarId={entry.avatarId} size={38} />
                    <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {entry.username} {entry.isCurrentUser ? '(You)' : ''}
                    </span>
                  </div>
                  <span className="badge badge-formal" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={13} aria-hidden="true" />
                    <span>{entry.weeklyXp} XP</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
    </div>
  );
}
