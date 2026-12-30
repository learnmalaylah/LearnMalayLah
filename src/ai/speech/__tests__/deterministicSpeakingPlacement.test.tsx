import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OwnerSpeakingDiagnostics } from '../../../components/OwnerSpeakingDiagnostics';
import { STATIC_AUDIO_MANIFEST } from '../../../curriculum/audioManifest';
import { enToMsCourse } from '../../../curriculum/courses/en-ms';
import { msToEnCourse } from '../../../curriculum/courses/ms-en';
import { getLessonSpeakingExercises } from '../../../curriculum/speakingExercises';
import { useSpeakingBetaAccess } from '../useSpeakingBetaAccess';

let mockAuthUser: { uid: string; mode: 'google' | 'email' | 'guest' } | null = null;

vi.mock('../../../context/AuthContext', () => ({
  useOptionalAuth: () => ({ user: mockAuthUser }),
}));

afterEach(() => {
  cleanup();
  mockAuthUser = null;
});

describe('Deterministic Speaking Placement & Displayed Lesson 4 Mapping', () => {
  it('maps Displayed Unit 1 Lesson 4 in both EN->MS and MS->EN to 2 speaking exercises with verified static audio', () => {
    const enU1L4 = enToMsCourse.units[0].lessons[3];
    const msU1L4 = msToEnCourse.units[0].lessons[3];

    expect(enU1L4.id).toBe('en-ms-u1-l2b');
    expect(msU1L4.id).toBe('ms-en-u1-l3');

    const enSpk = getLessonSpeakingExercises(enU1L4.id);
    const msSpk = getLessonSpeakingExercises(msU1L4.id);

    expect(enSpk).toHaveLength(2);
    expect(msSpk).toHaveLength(2);

    for (const ex of [...enSpk, ...msSpk]) {
      expect(ex.audioId).toBeTruthy();
      expect(STATIC_AUDIO_MANIFEST[ex.audioId!]).toBeTruthy();
      expect(ex.reviewStatus).toBe('REVIEW_REQUIRED');
    }

    // Original en-ms-u1-l4 (Displayed Lesson 9) also stays intact
    expect(getLessonSpeakingExercises('en-ms-u1-l4')).toHaveLength(2);
  });

  it('authorizes Google users SYNCHRONOUSLY on initial render without waiting on async /quota', () => {
    mockAuthUser = { uid: 'google-user-1', mode: 'google' };
    let initialAuthorized: boolean | null = null;

    function Probe() {
      const access = useSpeakingBetaAccess();
      if (initialAuthorized === null) {
        initialAuthorized = access.authorized;
      }
      return <div data-testid="auth-state">{String(access.authorized)}</div>;
    }

    render(<Probe />);
    // Must be synchronously true on the very first render (deterministic placement!)
    expect(initialAuthorized).toBe(true);
    expect(screen.getByTestId('auth-state')).toHaveTextContent('true');
  });

  it('strictly excludes guests and email-only users from speaking exercises', () => {
    mockAuthUser = null;
    function Probe() {
      const access = useSpeakingBetaAccess();
      return <div data-testid="auth-state">{String(access.authorized)}</div>;
    }
    const { rerender } = render(<Probe />);
    expect(screen.getByTestId('auth-state')).toHaveTextContent('false');

    mockAuthUser = { uid: 'email-user-1', mode: 'email' };
    rerender(<Probe />);
    expect(screen.getByTestId('auth-state')).toHaveTextContent('false');
  });

  it('renders OwnerSpeakingDiagnostics with safe non-PII telemetry only when owner is verified', () => {
    mockAuthUser = { uid: 'owner-uid', mode: 'google' };

    function Harness({ forceOwner }: { forceOwner: boolean }) {
      const access = useSpeakingBetaAccess();
      return (
        <OwnerSpeakingDiagnostics
          lessonId="en-ms-u1-l2b"
          lessonTitle="Saying Where You Live"
          courseId="en-to-ms"
          speakingExerciseCount={2}
          queuedSpeakingCount={2}
          phase="playing"
          speakingAccess={access}
          forceOwnerForTest={forceOwner}
        />
      );
    }

    const { rerender } = render(<Harness forceOwner={false} />);
    expect(screen.queryByTestId('owner-speaking-diagnostics')).toBeNull();

    rerender(<Harness forceOwner />);
    const panel = screen.getByTestId('owner-speaking-diagnostics');
    expect(panel).toHaveTextContent('en-ms-u1-l2b (2 spk / 2 queued)');

    // Expand details and verify zero raw token / email leakage
    fireEvent.click(screen.getByRole('button', { name: /Owner Speaking Diagnostics/i }));
    expect(panel).toHaveTextContent('providerMode=google');
    expect(panel).toHaveTextContent('googleEligible=true');
    expect(panel).not.toHaveTextContent('owner-uid');
    expect(panel).not.toHaveTextContent('Bearer');
  });
});
