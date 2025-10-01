import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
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
import { renderMessage } from '@aery/ai/ui';
import { useOnboardingChat } from '@/feature/onboarding/hooks/use-onboarding-chat';

export function OnboardingChat() {
  const [inputValue, setInputValue] = useState('');
  const promptInputRef = useRef<PromptInputHandle>(null);

  const { messages, sendMessage, ready } = useOnboardingChat();

  const handleSubmit = useCallback(async () => {
    const msg = inputValue.trim();
    if (msg.length === 0) return;

    setInputValue('');
    await sendMessage({ text: msg });
    promptInputRef.current?.focus();
  }, [sendMessage, inputValue]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <LightRays />

      {/* Header with Aery logo */}
      <div className="border-border/60 flex flex-shrink-0 items-center border-b px-6 py-4">
        <img src="/aery_logo_text.svg" alt="Aery" className="h-24 w-auto" />
      </div>

      {/* Chat container */}
      <div className="flex min-h-0 flex-1 flex-col pb-8">
        <Conversation className="min-h-0 w-full flex-1 overflow-y-auto">
          <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
            {messages.map(message => renderMessage(message))}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {/* Input component */}
        <div className="mx-auto w-full max-w-4xl flex-shrink-0 px-4 sm:px-6 lg:px-8">
          <PromptInput
            ref={promptInputRef}
            className="flex-shrink-0"
            onSubmit={handleSubmit}
            value={inputValue}
            onValueChange={setInputValue}
          >
            <PromptInputTextarea disabled={!ready} />
            <PromptInputActions className="justify-end pt-2">
              <PromptInputAction tooltip="Send Message" side="top">
                <Button
                  size="icon"
                  variant="default"
                  className="rounded-full"
                  type="button"
                  onClick={handleSubmit}
                  disabled={!ready}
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
