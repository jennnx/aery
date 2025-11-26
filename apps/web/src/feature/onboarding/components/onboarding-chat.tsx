import type { confirmOnboardingQuizTool } from '@aery/ai';
import { renderMessage } from '@aery/ai/ui';
import type { Id } from '@aery/backend/_generated/dataModel';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { Button } from '@aery/ui/components/button';
import { Loader } from '@aery/ui/components/loader';
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  type PromptInputHandle,
  PromptInputTextarea,
} from '@aery/ui/components/prompt-input';
import { cn } from '@aery/ui/lib/utils';
import type { InferUITool } from 'ai';
import { ArrowUp } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { TestModeBadge } from '@/feature/onboarding/components/test-mode-badge';
import { useOnboardingChat } from '@/feature/onboarding/hooks/use-onboarding-chat';
import { useAppAuth } from '@/hooks/use-app-auth';

export type OnboardingLoadingStatePayload = {
  researchJobId: Id<'_scheduled_functions'> | null;
  specialRequests: string;
};

type OnboardingChatProps = {
  testMode?: boolean;
};

export function OnboardingChat({ testMode = false }: OnboardingChatProps) {
  const [inputValue, setInputValue] = useState('');
  const promptInputRef = useRef<PromptInputHandle>(null);
  const navigate = useNavigate();

  const { activeBusinessProfileId } = useAppAuth();

  const { messages, sendMessage, ready, status, businessProfilingJobId, specialRequests } =
    useOnboardingChat({
      activeBusinessProfileId,
      testMode,
    });

  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (ready) {
      promptInputRef.current?.focus();
    }
  }, [ready]);

  const handleSubmit = useCallback(async () => {
    const msg = inputValue.trim();
    if (!(msg && ready) || confirming) return;
    setInputValue('');
    await sendMessage({ text: msg });
    promptInputRef.current?.focus();
  }, [confirming, inputValue, ready, sendMessage]);

  // Starts the quiz generation async job and redirects to the loading screen.
  const handleConfirm = useCallback(
    (input: InferUITool<typeof confirmOnboardingQuizTool>['input']) => {
      if (confirming) return;
      setConfirming(true);

      const payload: OnboardingLoadingStatePayload = {
        researchJobId: businessProfilingJobId ?? null,
        specialRequests: input.specialRequests ?? specialRequests,
      };

      const loadingPath = testMode ? '/onboarding/loading?testMode=true' : '/onboarding/loading';
      navigate(loadingPath, {
        state: payload,
      });
    },
    [confirming, businessProfilingJobId, navigate, specialRequests, testMode]
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      {/* Subtle background treatment */}
      <ChatBackground />

      {/* Header */}
      <ChatHeader testMode={testMode} />

      {/* Conversation Area */}
      <div className="relative flex min-h-0 flex-1 flex-col pb-6">
        <Conversation className="min-h-0 w-full flex-1 overflow-y-auto">
          <ConversationContent className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-6 sm:px-6 lg:px-8">
            {messages.map(message =>
              renderMessage(message, {
                assistantLogoSrc: '/aery_logo.webp',
                messageContentClassName: 'mt-1',
                onConfirmOnboardingGenerateQuiz: handleConfirm,
                disabled: confirming,
              })
            )}
            {status === 'submitted' && (
              <AssistantMessage
                messageContentClassName="mt-1"
                message={<Loader variant="loading-dots" text="Thinking" />}
                assistantLogoSrc="/aery_logo.webp"
              />
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {/* Input Area */}
        <ChatInput
          ref={promptInputRef}
          value={inputValue}
          onValueChange={setInputValue}
          onSubmit={handleSubmit}
          disabled={!ready || confirming}
        />
      </div>
    </div>
  );
}

// Background Component
function ChatBackground() {
  return (
    <>
      {/* Base gradient - subtle warmth at top */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-muted/40 via-background to-background" />

      {/* Soft ambient glow */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/[0.02] blur-3xl"
        animate={{
          scale: [1, 1.03, 1],
          opacity: [0.4, 0.6, 0.4],
        }}
        transition={{
          duration: 10,
          repeat: Number.POSITIVE_INFINITY,
          ease: 'easeInOut',
        }}
      />

      {/* Subtle grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.012]"
        style={{
          backgroundImage: `
            linear-gradient(to right, var(--foreground) 1px, transparent 1px),
            linear-gradient(to bottom, var(--foreground) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }}
      />
    </>
  );
}

// Header Component
function ChatHeader({ testMode }: { testMode: boolean }) {
  return (
    <motion.header
      className="relative z-10 flex flex-shrink-0 items-center justify-between border-b border-border/40 bg-background/80 px-4 py-4 backdrop-blur-sm sm:px-6"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center gap-3">
        <img src="/aery_logo.webp" alt="Aery" className="h-8 w-8 drop-shadow-sm" />
        <span className="text-lg font-medium tracking-tight text-foreground">Aery</span>
      </div>

      <div className="flex items-center gap-3">
        {testMode && <TestModeBadge variant="inline" />}
        <OnboardingProgress />
      </div>
    </motion.header>
  );
}

// Progress Indicator for Header
function OnboardingProgress() {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="hidden sm:inline">Step 1 of 3</span>
      <div className="flex items-center gap-1">
        <div className="h-1.5 w-6 rounded-full bg-primary/80" />
        <div className="h-1.5 w-6 rounded-full bg-muted-foreground/20" />
        <div className="h-1.5 w-6 rounded-full bg-muted-foreground/20" />
      </div>
    </div>
  );
}

// Input Component
type ChatInputProps = {
  ref?: React.Ref<PromptInputHandle>;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
};

function ChatInput({ ref, value, onValueChange, onSubmit, disabled }: ChatInputProps) {
  return (
    <motion.div
      className="relative z-10 mx-auto w-full max-w-3xl flex-shrink-0 px-4 sm:px-6 lg:px-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="rounded-2xl border border-border/60 bg-background/90 p-1 shadow-lg shadow-foreground/[0.02] backdrop-blur-sm transition-all duration-200 focus-within:border-primary/30 focus-within:shadow-xl focus-within:shadow-primary/[0.04]">
        <PromptInput
          ref={ref}
          className="flex-shrink-0"
          onSubmit={onSubmit}
          value={value}
          onValueChange={onValueChange}
        >
          <PromptInputTextarea
            disabled={disabled}
            placeholder="Type your message..."
            className="min-h-[52px] border-0 bg-transparent px-4 py-3 text-[15px] placeholder:text-muted-foreground/60 focus:ring-0"
          />
          <PromptInputActions className="justify-end px-2 pb-2">
            <PromptInputAction tooltip="Send Message" side="top">
              <Button
                size="icon"
                variant="default"
                className={cn(
                  'h-9 w-9 rounded-xl shadow-sm',
                  'transition-all duration-200',
                  'hover:scale-105 active:scale-95',
                  'disabled:opacity-40'
                )}
                type="button"
                onClick={onSubmit}
                disabled={disabled || !value.trim()}
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            </PromptInputAction>
          </PromptInputActions>
        </PromptInput>
      </div>

      {/* Helper text */}
      <p className="mt-2 text-center text-xs text-muted-foreground/60">
        Press Enter to send • Shift+Enter for new line
      </p>
    </motion.div>
  );
}
