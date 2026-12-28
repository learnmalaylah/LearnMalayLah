import { Bell, Check, ShieldBan, UserPlus, Users, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { RimauMascot } from '../components/RimauMascot';
import { useAuth } from '../context/AuthContext';
import { apiFetchJson } from '../engine/platformApi';

interface FriendItem {
  id: string;
  peerUid: string;
  peerUsername: string;
  peerAvatarId: string;
  direction: 'incoming' | 'outgoing';
  status: 'pending' | 'accepted' | 'blocked';
}

interface NotificationItem {
  id: string;
  category: string;
  title: string;
  body: string;
  read_at: number | null;
  created_at: number;
}

/**
 * Safe Social Learning & In-App Notification Center (Stages 11 & 12).
 * - Exact username search only; zero public chat, DMs, contact-book upload, or email exposure.
 * - Server-validated friend requests, accept/decline/remove/block.
 */
export default function FriendsPage() {
  const { user } = useAuth();
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [searchUsername, setSearchUsername] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    const [fRes, nRes] = await Promise.all([
      apiFetchJson<{ friends: FriendItem[] }>('/api/friends', { requireAuth: true }),
      apiFetchJson<{ notifications: NotificationItem[] }>('/api/notifications', { requireAuth: true }),
    ]);
    if (fRes.ok && fRes.data) setFriends(fRes.data.friends);
    if (nRes.ok && nRes.data) setNotifications(nRes.data.notifications);
  }, [user]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const handleSendRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const trimmed = searchUsername.trim();
    if (!trimmed) return;
    setBusy(true);
    const res = await apiFetchJson<{ ok: boolean; targetUsername: string }>('/api/friends/request', {
      method: 'POST',
      requireAuth: true,
      body: { username: trimmed },
    });
    setBusy(false);
    if (res.ok) {
      setMessage(`Friend request sent to ${res.data?.targetUsername ?? trimmed}.`);
      setSearchUsername('');
      void loadData();
    } else {
      setError(res.error ?? 'Could not send friend request.');
    }
  };

  const handleRespond = async (id: string, action: 'accept' | 'decline' | 'remove' | 'block') => {
    setError(null);
    const res = await apiFetchJson('/api/friends/respond', {
      method: 'POST',
      requireAuth: true,
      body: { id, action },
    });
    if (res.ok) {
      void loadData();
    } else {
      setError(res.error ?? 'Action failed.');
    }
  };

  const handleMarkRead = async () => {
    await apiFetchJson('/api/notifications/read', { method: 'POST', requireAuth: true });
    void loadData();
  };

  if (!user) {
    return (
      <main className="container-narrow" style={{ padding: '40px 16px' }}>
        <div className="card-elevated card-padded" style={{ textAlign: 'center', display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <RimauMascot size="sm" mood="waving" />
          </div>
          <h1 style={{ fontSize: '1.35rem', margin: 0 }}>Friends &amp; Notifications</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Create a free account to add friends by exact username and see your in-app learning updates.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/auth?mode=register&returnTo=%2Ffriends" className="btn btn-primary">Create free account</Link>
            <Link to="/learn" className="btn btn-secondary">Back to Dashboard</Link>
          </div>
        </div>
      </main>
    );
  }

  const accepted = friends.filter((f) => f.status === 'accepted');
  const pendingIncoming = friends.filter((f) => f.status === 'pending' && f.direction === 'incoming');
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <main className="container-narrow animate-rise" style={{ padding: '20px 16px 48px', display: 'grid', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', margin: 0 }}>Friends &amp; Updates</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
            Safe learning community — exact username search only, no chat, no email sharing.
          </p>
        </div>
        <Link to="/learn" className="btn btn-secondary btn-sm">Back</Link>
      </div>

      {/* Add Friend by Exact Username */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <h2 style={{ fontSize: '1.02rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <UserPlus size={17} aria-hidden="true" /> Add Friend by Exact Username
        </h2>
        <form onSubmit={(e) => void handleSendRequest(e)} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="auth-input"
            placeholder="Exact public username…"
            value={searchUsername}
            onChange={(e) => setSearchUsername(e.target.value)}
            style={{ flex: 1, minWidth: '180px', minHeight: '44px' }}
          />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Send Request
          </button>
        </form>
        {message && <div role="status" style={{ color: 'var(--success)', fontSize: '0.86rem', fontWeight: 600 }}>{message}</div>}
        {error && <div role="alert" style={{ color: 'var(--error)', fontSize: '0.86rem', fontWeight: 600 }}>{error}</div>}
      </section>

      {/* Incoming Requests */}
      {pendingIncoming.length > 0 && (
        <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
          <h2 style={{ fontSize: '1.02rem', margin: 0 }}>Pending Requests ({pendingIncoming.length})</h2>
          {pendingIncoming.map((r) => (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <strong>{r.peerUsername}</strong>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleRespond(r.id, 'accept')}>
                  <Check size={14} /> Accept
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleRespond(r.id, 'decline')}>
                  <X size={14} /> Decline
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleRespond(r.id, 'block')}>
                  <ShieldBan size={14} /> Block
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Friends List */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <h2 style={{ fontSize: '1.02rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Users size={17} aria-hidden="true" /> Your Friends ({accepted.length})
        </h2>
        {accepted.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.88rem' }}>
            No friends added yet. Share your public username from Profile to connect with friends.
          </p>
        ) : (
          accepted.map((f) => (
            <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <strong>{f.peerUsername}</strong>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleRespond(f.id, 'remove')}>Remove</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleRespond(f.id, 'block')}>Block</button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* In-App Notification Center */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <h2 style={{ fontSize: '1.02rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Bell size={17} aria-hidden="true" /> Notifications {unreadCount > 0 ? `(${unreadCount} new)` : ''}
          </h2>
          {unreadCount > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleMarkRead()}>
              Mark all read
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.88rem' }}>You are all caught up.</p>
        ) : (
          notifications.map((n) => (
            <div key={n.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', opacity: n.read_at ? 0.72 : 1 }}>
              <strong style={{ fontSize: '0.9rem' }}>{n.title}</strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{n.body}</p>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
