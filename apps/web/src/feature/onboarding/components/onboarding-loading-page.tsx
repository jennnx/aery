import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { OnboardingLoadingStatePayload } from '@/feature/onboarding/components/onboarding-chat';
import { OnboardingLoadingScreen } from '@/feature/onboarding/components/onboarding-loading-screen';
import { useOnboardingLoading } from '@/feature/onboarding/hooks/use-onboarding-loading';
import { useAppAuth } from '@/hooks/use-app-auth';

export default function OnboardingLoadingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isTestMode = searchParams.get('testMode') === 'true';
  const state = (location.state ?? null) as OnboardingLoadingStatePayload | null;
  const { activeBusinessProfileId, status: authStatus } = useAppAuth();
  const authLoading = authStatus === 'loading';

  const {
    researchDisplayState,
    metadataDisplayState,
    quizDisplayState,
    quizId,
    completionVisible,
    setCompletionVisible,
    hasError,
  } = useOnboardingLoading({
    payload: state,
    activeBusinessProfileId,
    testMode: isTestMode,
  });

  if (!state) {
    return <Navigate to="/onboarding" replace={true} />;
  }

  if (!activeBusinessProfileId && !authLoading) {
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
