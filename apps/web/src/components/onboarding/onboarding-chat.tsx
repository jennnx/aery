import { useState, useCallback, useRef, useMemo } from 'react';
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
import { LightRays } from '@aery/ui/components/light-rays';
import { renderOnboardingMessage } from '@aery/ai/ui';
import { useOnboardingChat } from '@/feature/onboarding/hooks/use-onboarding-chat';
import { useAction } from 'convex/react';
import { api } from '@aery/backend/_generated/api';

export function OnboardingChat() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');

  // Convex actions
  const checkUrlExists = useAction(api.businessProfiles.actions.checkUrlExists);
  const verifyWebsiteIsCorrect = useAction(
    api.onboarding.actions.verifyWebsiteIsCorrect
  );

  const services = useMemo(
    () => ({
      checkUrl: async (url: string) => {
        const res = await checkUrlExists({ url });
        return {
          exists: res.exists,
          status: res.status,
          finalUrl: res.finalUrl,
        };
      },
      verifySite: async (url: string) => {
        const summary = await verifyWebsiteIsCorrect({ websiteUrl: url });
        if (!summary) return { ok: false as const };
        return { ok: true as const, confirmText: summary };
      },
      startBusinessResearch: async () => {
        await new Promise(resolve => setTimeout(resolve, 500));
      },
      startIdeation: async () => {
        await new Promise(resolve => setTimeout(resolve, 300));
      },
    }),
    [checkUrlExists, verifyWebsiteIsCorrect]
  );

  const { state, messages, ui, actions } = useOnboardingChat(services);

  const handleSubmit = useCallback(() => {
    if (!inputValue.trim()) return;
    const candidate = inputValue.trim();
    const isLikelyUrl = /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}([\/\?#].*)?$/i.test(
      candidate
    );
    const toSend =
      state.phase === 'askUrl' &&
      isLikelyUrl &&
      !/^https?:\/\//i.test(candidate)
        ? `https://${candidate}`
        : candidate;
    actions.sendInput(toSend);
    setInputValue('');
  }, [actions, inputValue, state.phase]);

  return (
    <div className="flex h-screen flex-col">
      <LightRays />

      {/* Header with Aery logo */}
      <div className="border-border/60 flex items-center border-b px-6 py-4">
        <img src="/aery_logo_text.svg" alt="Aery" className="h-24 w-auto" />
      </div>

      {/* Chat container */}
      <div className="flex flex-1 flex-col pb-8">
        <Conversation className="min-h-0 w-full flex-1">
          <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pb-16 sm:px-6 lg:px-8">
            {messages.map(message =>
              renderOnboardingMessage(message, {
                onConfirmSite: confirmed => actions.confirmSite(confirmed),
                onStartIdeation: () => actions.startIdeating(),
                onNoWebsite: () =>
                  actions.appendUserMessage("I don't have a business website"),
              })
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {/* Input component */}
        <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
          <PromptInput
            ref={promptInputRef}
            className="flex-shrink-0"
            onSubmit={handleSubmit}
            value={inputValue}
            onValueChange={setInputValue}
          >
            {ui.inputPrefix ? (
              <div className="flex items-center gap-2 px-2 pt-1">
                <span className="text-muted-foreground text-sm select-none">
                  {ui.inputPrefix}
                </span>
                <div className="flex-1">
                  <PromptInputTextarea
                    placeholder={ui.inputPlaceholder}
                    disabled={ui.inputDisabled}
                    className="min-h-[44px] w-full"
                  />
                </div>
              </div>
            ) : (
              <PromptInputTextarea
                placeholder={ui.inputPlaceholder}
                disabled={ui.inputDisabled}
              />
            )}
            <PromptInputActions className="justify-end pt-2">
              <PromptInputAction tooltip="Send Message" side="top">
                <Button
                  size="icon"
                  variant="default"
                  className="rounded-full"
                  type="button"
                  onClick={handleSubmit}
                  disabled={ui.inputDisabled}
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
