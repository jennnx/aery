import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  ONBOARDING_LOADING_STATE_KEY,
  type OnboardingLoadingStatePayload,
} from '@/feature/onboarding/components/onboarding-chat';
import { OnboardingLoadingScreen } from '@/feature/onboarding/components/onboarding-loading-screen';
import { useOnboardingLoading } from '@/feature/onboarding/hooks/use-onboarding-loading';
import { useAuthState } from '@/hooks/use-auth-state';

export default function OnboardingLoadingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isTestMode = searchParams.get('testMode') === 'true';
  const locationState = location.state as OnboardingLoadingStatePayload | null;
  const [persistedState, setPersistedState] = useState<OnboardingLoadingStatePayload | null>(null);

  useEffect(() => {
    if (locationState) {
      setPersistedState(locationState);
      return;
    }
    try {
      const stored = sessionStorage.getItem(ONBOARDING_LOADING_STATE_KEY);
      if (stored) {
        setPersistedState(JSON.parse(stored) as OnboardingLoadingStatePayload);
      }
    } catch {
      setPersistedState(null);
    }
  }, [locationState]);

  const state = locationState ?? persistedState;
  const { activeBusinessProfileId } = useAuthState();

  const {
    researchDisplayState,
    metadataDisplayState,
    quizDisplayState,
    quizId,
    completionVisible,
    setCompletionVisible,
    hasError,
  } = useOnboardingLoading({
    payload: state ?? null,
    activeBusinessProfileId,
    testMode: isTestMode,
  });

  if (!(state && activeBusinessProfileId)) {
    return <Navigate to="/onboarding" replace={true} />;
  }

  const handleSeeQuiz = () => {
    if (!quizId) return;
    navigate(`/quiz/${quizId}/preview`, { replace: true });
  };

  const handleEditQuiz = () => {
    if (!quizId) return;
    navigate(`/quiz/${quizId}/edit`, { replace: true });
  };

  return (
    <OnboardingLoadingScreen
      researchDisplayState={researchDisplayState}
      metadataDisplayState={metadataDisplayState}
      quizDisplayState={quizDisplayState}
      hasError={hasError}
      completionVisible={completionVisible}
      onCompletionVisibleChange={setCompletionVisible}
      onReturnToChat={() => navigate('/onboarding')}
      onSeeQuiz={handleSeeQuiz}
      onEditQuiz={handleEditQuiz}
      quizReady={Boolean(quizId)}
      testMode={isTestMode}
    />
  );
}
