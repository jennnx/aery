import { BusinessLogoHeader } from '@aery/quiz-ui/components/business-logo-header';
import { QuestionCard } from '@aery/quiz-ui/components/question-card';
import {
  Quiz,
  QuizAeryBadge,
  QuizContent,
  QuizHeader,
  QuizProgress,
} from '@aery/quiz-ui/components/quiz-layout';
import type { QuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { QuizReleasePayload } from '@aery/types';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { cn } from '@aery/ui/lib/utils';
import { useQuizPreviewStore } from '../../editor/hooks/use-quiz-preview-store'; // Import store to get back action
import { CompletionCta } from './completion-cta';

type QuizPreviewContentProps = {
  theme: QuizReleasePayload['C']['theme'];
  showProgress: boolean;
  displayAeryLogo: boolean;
  businessLogoImageUrl: string | null;
  businessLogoPlacement: QuizReleasePayload['C']['businessLogo']['placement'] | undefined;
  questions: Array<unknown>;
  currentIndex: number;

  composer:
    | {
        model: QuestionRenderModel;
        inputValue: string;
        error?: string;
        onInputChange: (value: string) => void;
        onPick: (opt: ChatOption) => void;
        onToggle: (opt: ChatOption) => void;
        onSubmit: (directValue?: string) => void;
        onSkip: () => void;
      }
    | undefined;
  showCompletionCta: boolean;
  previewUsageStatus: { message: string; canGenerate: boolean } | undefined;
  onShowComplete: () => void;
};

export function QuizPreviewContent({
  theme,
  showProgress,
  displayAeryLogo,
  businessLogoImageUrl,
  businessLogoPlacement,
  questions,
  currentIndex,
  composer,
  showCompletionCta,
  previewUsageStatus,
  onShowComplete,
}: QuizPreviewContentProps) {
  const back = useQuizPreviewStore(s => s.back);

  return (
    <Quiz theme={theme} contentClassName="h-full w-full">
      {/* 
        Progress Bar:
        We can keep the top progress bar or move it. 
        For now, let's keep it sticky at top if enabled.
      */}
      {showProgress && (
        <div className="absolute top-0 left-0 z-20 w-full px-4 pt-2 sm:pt-4">
          {/* Position it carefully so it doesn't overlap back button */}
          <div className="mx-auto w-full max-w-3xl">
            <QuizProgress
              current={Math.min(currentIndex + 1, questions.length)}
              total={questions.length}
              className="sm:bg-transparent"
            />
          </div>
        </div>
      )}

      {/* Business Logo Header */}
      {businessLogoImageUrl && (
        <QuizHeader className="absolute top-0 z-10 px-2 py-4 sm:px-8 sm:py-8 xl:px-32 pointer-events-none">
          {/* Allow pointer events only on logo if needed */}
          <div className="pointer-events-auto">
            <BusinessLogoHeader logoUrl={businessLogoImageUrl} placement={businessLogoPlacement} />
          </div>
        </QuizHeader>
      )}

      <QuizContent
        className={cn(
          'flex h-[100dvh] flex-col overflow-hidden',
          !businessLogoImageUrl && 'sm:pt-0'
        )}
      >
        {/* Render QuestionCard if we have a composer model (meaning active question) */}
        {composer ? (
          <QuestionCard
            model={composer.model}
            onPick={composer.onPick}
            onToggle={composer.onToggle}
            onInputChange={composer.onInputChange}
            inputValue={composer.inputValue}
            error={composer.error}
            onSubmit={composer.onSubmit}
            onSkip={composer.onSkip}
            onBack={back}
            isLastQuestion={currentIndex === questions.length - 1}
            canBack={true} // Always allow back in preview
            showAeryBadge={displayAeryLogo}
          />
        ) : showCompletionCta ? (
          <div className="flex h-full w-full flex-col">
            <div className="flex flex-1 flex-col justify-center transition-all duration-500 animate-in fade-in slide-in-from-bottom-4">
              <CompletionCta
                previewUsageStatus={previewUsageStatus}
                onShowComplete={onShowComplete}
                onBack={back}
              />
            </div>
            {displayAeryLogo && (
              <div className="flex-none pb-4 text-center animate-in fade-in duration-700 delay-300">
                <QuizAeryBadge className="border-t-0 p-0 transition-opacity" />
              </div>
            )}
          </div>
        ) : null}

        {/* Removed QuizMessages and deprecated Assistant/User messages */}
      </QuizContent>
      {/* Footer handles badge inside QuestionCard now for cleaner layout */}
    </Quiz>
  );
}
