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
import type { QuestionRelease, QuizReleasePayload } from '@aery/types';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { cn } from '@aery/ui/lib/utils';
import type { RuntimeQuizMessage } from '../lib/build-runtime-quiz-history';
import { RuntimeCompletionCta } from './runtime-completion-cta';

type RuntimeQuizContentProps = {
  theme: QuizReleasePayload['C']['theme'];
  showProgress: boolean;
  displayAeryLogo: boolean;
  businessLogoImageUrl: string | null;
  businessLogoPlacement: QuizReleasePayload['C']['businessLogo']['placement'] | undefined;
  assistantLogoImageUrl: string | null;
  assistantLogo: QuizReleasePayload['C']['assistantLogo'];
  questions: Array<QuestionRelease>;
  currentIndex: number;
  rendererMessages: Array<RuntimeQuizMessage>;
  disableMobileSpacer?: boolean;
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
  onShowComplete: () => void;
  embedded: boolean;
};

export function RuntimeQuizContent({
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
  onShowComplete,
  embedded,
  disableMobileSpacer,
}: RuntimeQuizContentProps) {
  return (
    <Quiz theme={theme} contentClassName={embedded ? 'h-full w-full' : 'h-full w-full'}>
      {showProgress && questions.length > 0 && (
        <div
          className={cn(
            'sticky top-0 z-20 sm:hidden',
            !businessLogoImageUrl && 'pt-2 min-[375px]:pt-3 min-[414px]:pt-4'
          )}
        >
          <QuizProgress
            current={Math.min(currentIndex + 1, questions.length)}
            total={questions.length}
          />
        </div>
      )}

      {businessLogoImageUrl && (
        <QuizHeader className="px-2 py-4 sm:px-8 sm:py-8 xl:px-32">
          <BusinessLogoHeader logoUrl={businessLogoImageUrl} placement={businessLogoPlacement} />
        </QuizHeader>
      )}

      <QuizContent>
        {showProgress && questions.length > 0 && (
          <div className="hidden sm:block">
            <QuizProgress
              current={Math.min(currentIndex + 1, questions.length)}
              total={questions.length}
            />
          </div>
        )}

        <QuizMessages disableMobileSpacer={Boolean(disableMobileSpacer)}>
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

        {showCompletionCta && <RuntimeCompletionCta onShowComplete={onShowComplete} />}
      </QuizContent>

      {displayAeryLogo && (
        <QuizFooter className="hidden sm:block">
          <QuizAeryBadge />
        </QuizFooter>
      )}
    </Quiz>
  );
}
