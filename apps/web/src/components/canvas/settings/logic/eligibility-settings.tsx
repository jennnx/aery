import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export function EligibilitySettings() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  if (quizType !== 'eligibility') return null;
  // Outcomes and AI routing have moved to the Logic Preview panel.
  return null;
}

