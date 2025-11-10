import { BusinessLogoHeader } from '@aery/quiz-ui/components/business-logo-header';
import { AssistantMessage, UserMessage } from '@aery/quiz-ui/components/message';
import { QuestionComposer } from '@aery/quiz-ui/components/question-composer';
import {
  Quiz,
  QuizAeryBadge,
  QuizContent,
  QuizFooter,
  QuizHeader,
  QuizMessages,
  QuizProgress,
} from '@aery/quiz-ui/components/quiz-layout';
import type { QuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { QuizReleasePayload } from '@aery/types';
import { cn } from '@aery/ui/lib/utils';
import type { ChatOption } from '@aery/ui/components/chat-options';
import type { QuizMessage } from '../lib/quiz-message-types';
import { CompletionCta } from './completion-cta';

type QuizPreviewContentProps = {
  theme: QuizReleasePayload['C']['theme'];
  showProgress: boolean;
  displayAeryLogo: boolean;
  businessLogoImageUrl: string | null;
  businessLogoPlacement: QuizReleasePayload['C']['businessLogo']['placement'] | undefined;
  assistantLogoImageUrl: string | null;
  assistantLogo: QuizReleasePayload['C']['assistantLogo'];
  questions: Array<unknown>;
  currentIndex: number;
  rendererMessages: Array<QuizMessage>;
  composer:
    | {
        model: QuestionRenderModel;
        inputValue: string;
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
  assistantLogoImageUrl,
  assistantLogo,
  questions,
  currentIndex,
  rendererMessages,
  composer,
  showCompletionCta,
  previewUsageStatus,
  onShowComplete,
}: QuizPreviewContentProps) {
  return (
    <Quiz theme={theme} contentClassName="h-full w-full">
      {showProgress && (
        <div
          className={cn(
            'sticky top-0 z-20 sm:hidden',
            !businessLogoImageUrl && 'pt-2 min-[375px]:pt-3 min-[414px]:pt-4'
          )}
        >
          <QuizProgress current={currentIndex + 1} total={questions.length} />
        </div>
      )}

      {businessLogoImageUrl && (
        <QuizHeader className="px-2 py-4 sm:px-8 sm:py-8 xl:px-32">
          <BusinessLogoHeader logoUrl={businessLogoImageUrl} placement={businessLogoPlacement} />
        </QuizHeader>
      )}

      <QuizContent>
        {showProgress && (
          <div className="hidden sm:block">
            <QuizProgress current={currentIndex + 1} total={questions.length} />
          </div>
        )}

        <QuizMessages>
          {rendererMessages.map(msg =>
            msg.role === 'assistant' ? (
              <AssistantMessage
                key={msg.id}
                message={msg.content}
                assistantLogoSrc={assistantLogoImageUrl ?? undefined}
                assistantLogoConfig={assistantLogo}
              />
            ) : (
              <UserMessage key={msg.id} message={msg.content} />
            )
          )}
        </QuizMessages>

        {composer && <QuestionComposer {...composer} />}

        {showCompletionCta && (
          <CompletionCta previewUsageStatus={previewUsageStatus} onShowComplete={onShowComplete} />
        )}
      </QuizContent>

      {displayAeryLogo && (
        <QuizFooter className="hidden sm:block">
          <QuizAeryBadge />
        </QuizFooter>
      )}
    </Quiz>
  );
}
