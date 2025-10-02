import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import {
  PromptInput,
  PromptInputActions,
  PromptInputAction,
  PromptInputTextarea,
  type PromptInputHandle,
} from '@aery/ui/components/prompt-input';
import { Button } from '@aery/ui/components/button';
import { ArrowUp } from 'lucide-react';
import { Loader } from '@aery/ui/components/loader';
import { LightRays } from '@aery/ui/components/light-rays';
import { renderMessage } from '@aery/ai/ui';
import { useOnboardingChat } from '@/feature/onboarding/hooks/use-onboarding-chat';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useAuthState } from '@/hooks/use-auth-state';
import { useNavigate } from 'react-router';
import type { InferUITool } from 'ai';
import { confirmOnboardingQuizTool } from '@aery/ai';
import type { Id } from '@aery/backend/_generated/dataModel';

export type OnboardingLoadingStatePayload = {
  confirmToolCallId: string;
  confirmInput: InferUITool<typeof confirmOnboardingQuizTool>['input'];
  researchJobId: Id<'_scheduled_functions'> | null;
  specialRequestRecap: string | null;
};

export const ONBOARDING_LOADING_STATE_KEY = 'aery:onboarding-loading-state';

export function OnboardingChat() {
  const [inputValue, setInputValue] = useState('');
  const promptInputRef = useRef<PromptInputHandle>(null);
  const navigate = useNavigate();

  const { activeBusinessProfileId } = useAuthState();

  const {
    messages,
    sendMessage,
    ready,
    status,
    latestResearchJobId,
    specialRequestRecap,
  } = useOnboardingChat({
    activeBusinessProfileId,
  });

  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (ready) {
      promptInputRef.current?.focus();
    }
  }, [ready]);

  const handleSubmit = useCallback(async () => {
    const msg = inputValue.trim();
    if (!msg || !ready || confirming) return;
    setInputValue('');
    await sendMessage({ text: msg });
    promptInputRef.current?.focus();
  }, [confirming, inputValue, ready, sendMessage]);

  const handleConfirm = useCallback(
    (
      toolCallId: string,
      input: InferUITool<typeof confirmOnboardingQuizTool>['input']
    ) => {
      if (confirming) return;
      setConfirming(true);

      const payload: OnboardingLoadingStatePayload = {
        confirmToolCallId: toolCallId,
        confirmInput: input,
        researchJobId: latestResearchJobId ?? null,
        specialRequestRecap: input.recap ?? specialRequestRecap ?? null,
      };

      try {
        sessionStorage.setItem(
          ONBOARDING_LOADING_STATE_KEY,
          JSON.stringify(payload)
        );
      } catch {
        // best-effort persistence
      }

      navigate('/onboarding/loading', {
        state: payload,
      });
    },
    [confirming, latestResearchJobId, navigate, specialRequestRecap]
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <LightRays />

      <div className="border-border/60 flex flex-shrink-0 items-center border-b px-6 py-4">
        <img src="/aery_logo_text.svg" alt="Aery" className="h-24 w-auto" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col pb-8">
        <Conversation className="min-h-0 w-full flex-1 overflow-y-auto">
          <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
            {messages.map(message =>
              renderMessage(message, {
                assistantLogoSrc: '/aery_logo.webp',
                messageContentClassName: 'mt-1',
                variant: 'hidden',
                onConfirm: handleConfirm,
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

        <div className="mx-auto w-full max-w-4xl flex-shrink-0 px-4 sm:px-6 lg:px-8">
          <PromptInput
            ref={promptInputRef}
            className="flex-shrink-0"
            onSubmit={handleSubmit}
            value={inputValue}
            onValueChange={setInputValue}
          >
            <PromptInputTextarea disabled={!ready || confirming} />
            <PromptInputActions className="justify-end pt-2">
              <PromptInputAction tooltip="Send Message" side="top">
                <Button
                  size="icon"
                  variant="default"
                  className="rounded-full"
                  type="button"
                  onClick={handleSubmit}
                  disabled={!ready || confirming}
                >
                  <ArrowUp />
                </Button>
              </PromptInputAction>
            </PromptInputActions>
          </PromptInput>
        </div>
      </div>
    </div>
  );
}
