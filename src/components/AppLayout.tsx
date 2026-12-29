import { BookMarked, Compass, Moon, RefreshCw, Trophy, UserRound, Smartphone, Sun } from 'lucide-react';
import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { getDueReviewItems } from '../engine/srs';
import { BrandLogo } from './BrandLogo';
import { setPhonePreviewMode } from './MobilePreviewShell';

export function AppLayout() {
  const { state, resolvedTheme, updateProfile } = useAppState();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const dueCount = getDueReviewItems(state.progress.reviewItems, state.profile.activeCourse).length;

  const destinations = [
    { to: '/learn', label: isMsUi ? 'Belajar' : 'Learn', icon: Compass },
    { to: '/review', label: isMsUi ? 'Ulang kaji' : 'Review', icon: RefreshCw },
    { to: '/vocabulary', label: isMsUi ? 'Kata' : 'Words', icon: BookMarked },
    { to: '/leaderboard', label: isMsUi ? 'Carta' : 'Ranks', icon: Trophy },
    { to: '/profile', label: isMsUi ? 'Profil' : 'Profile', icon: UserRound },
  ];

  const renderNavigation = (mobile: boolean) => (
    <nav className={mobile ? 'mobile-tabs' : 'desktop-nav'}
      aria-label={isMsUi ? 'Navigasi utama' : 'Primary navigation'}>
      {destinations.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) =>
          `${mobile ? 'mobile-tab' : 'nav-link'}${isActive ? ' active' : ''}`}>
          <span className="mobile-tab-icon-wrap">
            <Icon size={mobile ? 20 : 17} aria-hidden="true" />
            {to === '/review' && dueCount > 0 && (
              <span className="mobile-tab-badge" aria-label={isMsUi ? `${dueCount} perlu diulang` : `${dueCount} due`}>
                {dueCount}
              </span>
            )}
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const toggleTheme = () => {
    updateProfile({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="container app-header-inner">
          <Link to="/learn" className="brand-lockup" aria-label="LearnMalayLah Home">
            <BrandLogo size={34} />
            <span>LearnMalayLah</span>
          </Link>

          {renderNavigation(false)}

          <div className="header-actions">
            <span
              className="badge badge-neutral"
              title="Guest progress is saved locally on this device"
            >
              {state.progress.xp} XP
            </span>
            <Link
              to="/phone"
              className="icon-btn desktop-only-btn"
              aria-label="Open interactive phone view"
              title="Phone View (390×844)"
              onClick={() => setPhonePreviewMode(true)}
            >
              <Smartphone size={18} aria-hidden="true" />
            </Link>
            <button
              type="button"
              id="theme-toggle-btn"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="main-with-tabs">
        <Suspense
          fallback={
            <div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              Loading…
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>

      {renderNavigation(true)}
    </>
  );
}
