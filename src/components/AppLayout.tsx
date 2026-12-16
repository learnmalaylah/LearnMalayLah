import { BookMarked, Compass, Moon, RefreshCw, Settings, Smartphone, Sun } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { getDueReviewItems } from '../engine/srs';
import { BrandLogo } from './BrandLogo';
import { setPhonePreviewMode } from './MobilePreviewShell';

export function AppLayout() {
  const { state, resolvedTheme, updateProfile } = useAppState();
  const dueCount = getDueReviewItems(state.progress.reviewItems, state.profile.activeCourse).length;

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
          <Link to="/" className="brand-lockup" aria-label="LearnMalayLah Home">
            <BrandLogo size={34} />
            <span>LearnMalayLah</span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            <NavLink to="/learn" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Compass size={17} aria-hidden="true" />
              <span>Learn</span>
            </NavLink>
            <NavLink
              to="/review"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <RefreshCw size={17} aria-hidden="true" />
              <span>Review</span>
              {dueCount > 0 && (
                <span className="badge badge-conversational" style={{ padding: '2px 7px' }}>
                  {dueCount}
                </span>
              )}
            </NavLink>
            <NavLink
              to="/reference"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <BookMarked size={17} aria-hidden="true" />
              <span>Reference</span>
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Settings size={17} aria-hidden="true" />
              <span>Settings</span>
            </NavLink>
          </nav>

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
        <Outlet />
      </main>

      <nav className="mobile-tabs" aria-label="Mobile navigation">
        <NavLink to="/learn" className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}>
          <span className="mobile-tab-icon-wrap">
            <Compass size={20} aria-hidden="true" />
          </span>
          <span>Learn</span>
        </NavLink>
        <NavLink
          to="/review"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <span className="mobile-tab-icon-wrap">
            <RefreshCw size={20} aria-hidden="true" />
            {dueCount > 0 && (
              <span className="mobile-tab-badge" aria-label={`${dueCount} due`}>
                {dueCount}
              </span>
            )}
          </span>
          <span>Review</span>
        </NavLink>
        <NavLink
          to="/reference"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <span className="mobile-tab-icon-wrap">
            <BookMarked size={20} aria-hidden="true" />
          </span>
          <span>Reference</span>
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <span className="mobile-tab-icon-wrap">
            <Settings size={20} aria-hidden="true" />
          </span>
          <span>Settings</span>
        </NavLink>
      </nav>
    </>
  );
}
