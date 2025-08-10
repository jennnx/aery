import { Routes, Route } from "react-router";
import Home from "../pages/home";
import Onboarding from "../pages/onboarding";
import { useAuthState } from "../hooks/use-auth-state";
import QuizEditorPage from "@/pages/quiz-editor";

export default function AuthenticatedRoutes() {
  const { isOnboarded } = useAuthState();

  if (!isOnboarded) {
    return <Onboarding />;
  }

  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="/editor/:quizId" element={<QuizEditorPage />} />
    </Routes>
  );
}
