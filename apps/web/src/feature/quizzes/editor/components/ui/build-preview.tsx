import { QuestionImages } from '@aery/quiz-ui/components/question-images';
import { type QuizChatMessage, QuizRenderer } from '@aery/quiz-ui/components/quiz-renderer';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { QuestionDraft } from '@aery/types';
import { DEFAULT_QUIZ_THEME, isQuestionSkippable } from '@aery/types';
import * as React from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';

type BuildPreviewProps = {
  question: QuestionDraft;
  index?: number;
  total?: number;
};

export function BuildPreview({ question, index, total }: BuildPreviewProps) {
  const theme = useQuizDraftStore(s => s.draft?.C.theme ?? DEFAULT_QUIZ_THEME);
  const assistantLogo = useQuizDraftStore(s => s.draft?.C.assistantLogo);
  const assistantLogoStorageId = useQuizDraftStore(s =>
    s.draft?.C.assistantLogo?.type === 'image' ? s.draft?.C.assistantLogo.imageStorageId : undefined
  );
  const businessLogo = useQuizDraftStore(s => s.draft?.C.businessLogo);
  const showProgress = useQuizDraftStore(s => s.draft?.C.showProgress ?? true);
  const displayAeryLogo = useQuizDraftStore(s => s.draft?.C.displayAeryLogo ?? true);
  const totalQuestions = useQuizDraftStore(s => s.draft?.Q.length ?? 1);
  // Only get image URL when type is 'image' to prevent interference with other types
  const assistantLogoImageUrl = useStorageUrl(
    assistantLogo?.type === 'image' ? assistantLogoStorageId : undefined
  );
  const businessLogoImageUrl = useStorageUrl(
    businessLogo?.enabled && businessLogo?.imageStorageId ? businessLogo.imageStorageId : null
  );
  const model = React.useMemo(
    () =>
      buildQuestionRenderModel({
        question,
        answer: null,
        allowSkip: isQuestionSkippable(question),
        disabled: false,
        preview: true,
      }),
    [question]
  );
  const [inputRaw, setInputRaw] = React.useState<string>('');

  const messages = React.useMemo<Array<QuizChatMessage>>(
    () => [
      {
        id: `assistant-${question.id}`,
        role: 'assistant',
        content: (
          <div className="space-y-4">
            {/* QuestionRelease text */}
            <div className="space-y-1">
              <p className="text-foreground text-[0.95rem] leading-relaxed font-semibold">
                {question.prompt}
              </p>
              {question.hintText ? (
                <p className="text-foreground/70 text-sm leading-relaxed">{question.hintText}</p>
              ) : null}
            </div>

            {/* QuestionRelease images */}
            <QuestionImages images={question.images} />
          </div>
        ),
      },
    ],
    [question]
  );

  return (
    <QuizRenderer
      theme={theme}
      logoUrl={assistantLogoImageUrl ?? undefined}
      assistantLogo={assistantLogo}
      businessLogoUrl={businessLogoImageUrl ?? undefined}
      businessLogoPlacement={businessLogo?.placement}
      businessLogoInContent={true}
      messages={messages}
      progress={{
        currentIndex: index ?? 0,
        total: total ?? totalQuestions,
        visible: showProgress,
      }}
      composer={{
        model,
        inputValue: inputRaw,
        onInputChange: setInputRaw,
      }}
      surfaceProps={{ className: 'h-full w-full' }}
      displayAeryLogo={displayAeryLogo}
    />
  );
}
