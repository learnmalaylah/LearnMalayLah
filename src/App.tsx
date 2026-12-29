import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { AppLayout } from './components/AppLayout';
import { MobilePreviewShell } from './components/MobilePreviewShell';
import { AppStateProvider } from './context/AppStateContext';
import { AuthProvider } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { HeartPracticePage } from './pages/HeartPracticePage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LessonPage } from './pages/LessonPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReferencePage } from './pages/ReferencePage';
import { ReviewPage } from './pages/ReviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { TermsPage } from './pages/TermsPage';

import { AI_LAB_ENABLED } from './ai/flags';

const VoiceAuditionPage = lazy(() => import('./pages/VoiceAuditionPage'));
const FeedbackLabPage = lazy(() => import('./pages/FeedbackLabPage'));
const AudioReviewPage = lazy(() => import('./pages/AudioReviewPage'));
const SpeakingLabPage = lazy(() => import('./pages/SpeakingLabPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const FriendsPage = lazy(() => import('./pages/FriendsPage'));
const PremiumPreviewPage = lazy(() => import('./pages/PremiumPreviewPage'));

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/phone" element={<DashboardPage />} />
      <Route path="/mobile" element={<DashboardPage />} />
      <Route
        path="/admin"
        element={
          <Suspense fallback={<div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center' }}>Loading Owner Administration...</div>}>
            <AdminPage />
          </Suspense>
        }
      />
      <Route
        path="/friends"
        element={
          <Suspense fallback={<div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center' }}>Loading Friends &amp; Notifications...</div>}>
            <FriendsPage />
          </Suspense>
        }
      />
      <Route
        path="/premium"
        element={
          <Suspense fallback={<div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center' }}>Loading Plans...</div>}>
            <PremiumPreviewPage />
          </Suspense>
        }
      />
      <Route
        path="/audition"
        element={
          <Suspense
            fallback={
              <div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center' }}>
                Loading voice audition samples...
              </div>
            }
          >
            <VoiceAuditionPage />
          </Suspense>
        }
      />
      <Route
        path="/lab"
        element={
          <Suspense
            fallback={
              <div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center' }}>
                Loading Animation &amp; Feedback Lab...
              </div>
            }
          >
            <FeedbackLabPage />
          </Suspense>
        }
      />
      <Route
        path="/audio-review"
        element={
          <Suspense
            fallback={
              <div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center' }}>
                Loading Audio Review Lab...
              </div>
            }
          >
            <AudioReviewPage />
          </Suspense>
        }
      />
      {AI_LAB_ENABLED ? (
        <Route
          path="/lab/speaking"
          element={
            <Suspense
              fallback={
                <div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center' }}>
                  Loading Speaking Lab…
                </div>
              }
            >
              <SpeakingLabPage />
            </Suspense>
          }
        />
      ) : null}
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/leaderboard" element={<LeaderboardPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/practice-hearts" element={<HeartPracticePage />} />
      <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
      <Route element={<AppLayout />}>
        <Route path="/learn" element={<DashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/vocabulary" element={<ReferencePage />} />
        <Route path="/reference" element={<ReferencePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<LandingPage />} />
    </Routes>
  );
}

import { PlatformRuntimeHydrator } from './components/PlatformRuntimeHydrator';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import { initPwaInstallCapture } from './engine/pwaInstall';

initPwaInstallCapture();

export default function App() {
  return (
    <AppErrorBoundary>
      <AppStateProvider>
        <AuthProvider>
          <HashRouter>
            <MobilePreviewShell>
              <PlatformRuntimeHydrator />
              <AppRoutes />
              <PwaUpdateBanner />
            </MobilePreviewShell>
          </HashRouter>
        </AuthProvider>
      </AppStateProvider>
    </AppErrorBoundary>
  );
}
