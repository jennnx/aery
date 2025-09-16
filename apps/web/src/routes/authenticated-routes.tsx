import { Routes, Route, Navigate } from 'react-router';
import Home from '../pages/home';
import Onboarding from '../pages/onboarding';
import { useAuthState } from '../hooks/use-auth-state';
import QuizEditorPage from '@/pages/quiz-editor';
import Spinner from '@/pages/spinner';
import AppLayout from '@/components/app-layout';

export default function AuthenticatedRoutes() {
  const { isLoading, isOnboarded } = useAuthState();

  if (isLoading) {
    return <Spinner />;
  }

  if (!isOnboarded) {
    return <Onboarding />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Home />} handle={{ breadcrumb: 'Home' }} />
        <Route path="/callback" element={<Navigate to="/" replace />} />
      </Route>
      <Route path="/quiz/:id/edit" element={<QuizEditorPage />} />
    </Routes>
  );
}
