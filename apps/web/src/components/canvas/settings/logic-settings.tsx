//
import { useState } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { QuizType } from '@aery/types';
import { QuizTypeSelector } from './quiz-type-selector';
import { PlanMatcherSettings } from './logic/plan-matcher-settings';
import ConfirmQuizTypeDialog from './confirm-quiz-type-dialog';
import { EligibilitySettings } from './logic/eligibility-settings';
import { AssessmentSettings } from './logic/assessment-settings';
import { DiagnosticSettings } from './logic/diagnostic-settings';

export default function LogicSettings() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingType, setPendingType] = useState<QuizType | null>(null);

  const requestChange = (next: QuizType) => {
    setPendingType(next);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="text-xs font-semibold text-gray-500">Logic Settings</div>

      <QuizTypeSelector onRequestChange={requestChange} />

      {quizType === 'product-plan-matcher' && <PlanMatcherSettings />}
      {quizType === 'assessment-benchmark' && <AssessmentSettings />}
      {quizType === 'diagnostic' && <DiagnosticSettings />}
      {quizType === 'eligibility' && <EligibilitySettings />}

      <ConfirmQuizTypeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        pendingType={pendingType}
      />
    </div>
  );
}
