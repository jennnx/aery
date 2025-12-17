import { Button } from '@aery/ui/components/button';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { AnimatePresence, motion } from 'motion/react';
import type { QuestionRenderModel } from '../models/question-render-model';
import { LikertInput } from './inputs/likert-input';
import { MultiChoiceInput } from './inputs/multi-choice-input';
import { SingleChoiceInput } from './inputs/single-choice-input';
import { TextInput } from './inputs/text-input';
import { QuestionImages } from './question-images';
import { QuizAeryBadge } from './quiz-layout';

type Props = {
  model: QuestionRenderModel;
  onPick?: (opt: ChatOption) => void;
  onToggle?: (opt: ChatOption) => void;
  onInputChange?: (value: string) => void;
  inputValue?: string;
  error?: string;
  onSubmit?: (value?: string) => void;
  onSkip?: () => void;
  onBack?: () => void;
  currentAnswer?: unknown;
  isLastQuestion?: boolean;
  canBack?: boolean;
  showAeryBadge?: boolean;
};

const noop = () => {};

export function QuestionCard({
  model,
  onPick = noop,
  onToggle = noop,
  onInputChange = noop,
  inputValue,
  error,
  onSubmit = noop,
  onSkip = noop,
  onBack,
  isLastQuestion,
  canBack,
  showAeryBadge,
}: Props) {
  const INPUT_COMPONENTS = {
    single: SingleChoiceInput,
    multi: MultiChoiceInput,
    text: TextInput,
    number: TextInput,
    likert: LikertInput,
  } as const;

  // Check if we show the "1/N" index. We can derive this if we passed index/total props.
  // For now, disabling it or keeping it simple.
  const showQuestionIndex = false;

  return (
    <div className="flex min-h-full w-full flex-col justify-start px-4 pt-20 pb-16 sm:px-8 sm:pt-32">
      {/* Navigation Header (Back Button) */}
      <div className="fixed left-0 top-16 z-10 w-full px-4 sm:px-8 pointer-events-none">
        <div className="mx-auto flex w-full max-w-3xl justify-between pointer-events-auto">
          {canBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="h-10 w-10 rounded-full border border-transparent bg-background/50 text-muted-foreground backdrop-blur-sm hover:border-border hover:bg-background hover:text-foreground"
              aria-label="Previous question"
            >
              <svg
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Button>
          )}
          <div /> {/* Spacer */}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
        <motion.div
          key={model.prompt} // Re-animate on new question
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-12 sm:gap-16 md:gap-20"
        >
          {/* Header Content */}
          <div className="flex flex-col gap-8 md:gap-10">
            {showQuestionIndex && (
              <span className="text-sm font-medium text-primary">Question {1}</span>
            )}
            {/* ID: 2 - Increase font size and use em to respect scale */}
            <h1 className="font-medium leading-tight text-foreground text-[1.8em] sm:text-[2.2em] md:text-[2.5em] text-balance">
              {model.prompt}
            </h1>
            {model.hint && (
              <p className="text-muted-foreground leading-relaxed text-balance text-[1.1em] sm:text-[1.2em]">
                {model.hint}
              </p>
            )}
            <QuestionImages images={model.images} />
          </div>

          {/* Input Area */}
          <div className="w-full max-w-3xl mx-auto space-y-4">
            {(() => {
              const Component = INPUT_COMPONENTS[model.kind as keyof typeof INPUT_COMPONENTS];
              if (!Component) return null;
              return (
                <Component
                  model={model}
                  onPick={onPick}
                  onToggle={onToggle}
                  onInputChange={onInputChange}
                  inputValue={inputValue}
                  onSubmit={onSubmit}
                  onSkip={onSkip}
                  isLastQuestion={isLastQuestion}
                />
              );
            })()}

            {/* Validation Info/Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900 flex items-center gap-3">
                    <svg
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="w-5 h-5 flex-shrink-0 text-red-600"
                    >
                      <path
                        fillRule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* Footer Branding */}
      {showAeryBadge && (
        <div className="mt-auto pt-10 text-center animate-in fade-in duration-700 delay-500">
          <QuizAeryBadge className="border-t-0 p-0 pb-4 transition-opacity" />
        </div>
      )}
    </div>
  );
}
