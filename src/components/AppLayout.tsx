import { BookMarked, BookOpen, Compass, Moon, RefreshCw, Settings, Sun } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import rimauMascotImg from '../assets/rimau-mascot.jpg';
import { useAppState } from '../context/AppStateContext';
import { getDueReviewItems } from '../engine/srs';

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
            <img
              src={rimauMascotImg}
              alt=""
              className="brand-avatar"
              width={38}
              height={38}
            />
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
              title="Guest progress is saved locally in your browser via IndexedDB"
            >
              {state.progress.xp} XP
            </span>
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
          <BookOpen size={20} aria-hidden="true" />
          <span>Learn</span>
        </NavLink>
        <NavLink
          to="/review"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <RefreshCw size={20} aria-hidden="true" />
          <span>{dueCount > 0 ? `Review (${dueCount})` : 'Review'}</span>
        </NavLink>
        <NavLink
          to="/reference"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <BookMarked size={20} aria-hidden="true" />
          <span>Reference</span>
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <Settings size={20} aria-hidden="true" />
          <span>Settings</span>
        </NavLink>
      </nav>
    </>
  );
}
