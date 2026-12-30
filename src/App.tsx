import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { AppLayout } from './components/AppLayout';
import { MobilePreviewShell } from './components/MobilePreviewShell';
import { AppStateProvider } from './context/AppStateContext';
import { AuthProvider } from './context/AuthContext';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';

import { AI_LAB_ENABLED } from './ai/flags';

const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const HeartPracticePage = lazy(() =>
  import('./pages/HeartPracticePage').then((m) => ({ default: m.HeartPracticePage })),
);
const LeaderboardPage = lazy(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })),
);
const LessonPage = lazy(() => import('./pages/LessonPage').then((m) => ({ default: m.LessonPage })));
const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const ReferencePage = lazy(() =>
  import('./pages/ReferencePage').then((m) => ({ default: m.ReferencePage })),
);
const ReviewPage = lazy(() => import('./pages/ReviewPage').then((m) => ({ default: m.ReviewPage })));
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));

const VoiceAuditionPage = lazy(() => import('./pages/VoiceAuditionPage'));
const FeedbackLabPage = lazy(() => import('./pages/FeedbackLabPage'));
const AudioReviewPage = lazy(() => import('./pages/AudioReviewPage'));
const SpeakingLabPage = lazy(() => import('./pages/SpeakingLabPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const FriendsPage = lazy(() => import('./pages/FriendsPage'));
const PremiumPreviewPage = lazy(() => import('./pages/PremiumPreviewPage'));
const PlacementPage = lazy(() =>
  import('./pages/PlacementPage').then((m) => ({ default: m.PlacementPage })),
);
const PhrasebookPage = lazy(() =>
  import('./pages/PhrasebookPage').then((m) => ({ default: m.PhrasebookPage })),
);

const RouteFallback = (
  <div className="container-narrow" style={{ paddingTop: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
    Loading…
  </div>
);

export function AppRoutes() {
  return (
    <Suspense fallback={RouteFallback}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/phone" element={<DashboardPage />} />
        <Route path="/mobile" element={<DashboardPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="/premium" element={<PremiumPreviewPage />} />
        <Route path="/audition" element={<VoiceAuditionPage />} />
        <Route path="/lab" element={<FeedbackLabPage />} />
        <Route path="/audio-review" element={<AudioReviewPage />} />
        {AI_LAB_ENABLED ? <Route path="/lab/speaking" element={<SpeakingLabPage />} /> : null}
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/placement" element={<PlacementPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/practice-hearts" element={<HeartPracticePage />} />
        <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
        <Route element={<AppLayout />}>
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/learn" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/phrasebook" element={<PhrasebookPage initialTab="phrasebook" />} />
          <Route path="/culture" element={<PhrasebookPage initialTab="culture" />} />
          <Route path="/vocabulary" element={<ReferencePage />} />
          <Route path="/reference" element={<ReferencePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<LandingPage />} />
      </Routes>
    </Suspense>
  );
}

import { PlatformRuntimeHydrator } from './components/PlatformRuntimeHydrator';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import { GamificationFeedbackProvider } from './context/GamificationFeedbackContext';
import { initPwaInstallCapture } from './engine/pwaInstall';

initPwaInstallCapture();

export default function App() {
  return (
    <AppErrorBoundary>
      <AppStateProvider>
        <GamificationFeedbackProvider>
          <AuthProvider>
            <HashRouter>
              <MobilePreviewShell>
                <PlatformRuntimeHydrator />
                <AppRoutes />
                <PwaUpdateBanner />
              </MobilePreviewShell>
            </HashRouter>
          </AuthProvider>
        </GamificationFeedbackProvider>
      </AppStateProvider>
    </AppErrorBoundary>
  );
}
