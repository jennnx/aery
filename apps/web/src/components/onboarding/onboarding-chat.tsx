import { useState, useCallback, useRef } from 'react';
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
import type { OnboardingMessage } from '@aery/ai/ui';

const INITIAL_TEXT = 'To start off, what is your business URL?';

const INITIAL_MESSAGE = {
  id: 'onboarding-message-first',
  role: 'assistant',
  parts: [
    {
      type: 'text',
      text: INITIAL_TEXT,
    },
  ],
  metadata: {
    isFirstMessage: true,
  },
} satisfies OnboardingMessage;

export function OnboardingChat() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');

  const [messages, setMessages] = useState<OnboardingMessage[]>([
    INITIAL_MESSAGE,
  ]);

  const handleSubmit = useCallback(() => {
    if (!inputValue.trim()) return;

    // TODO: Implement onboarding message handler
    console.log('User submitted:', inputValue);

    setInputValue('');
  }, [inputValue]);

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
            {messages.map(message => renderOnboardingMessage(message))}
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
            <PromptInputTextarea />
            <PromptInputActions className="justify-end pt-2">
              <PromptInputAction tooltip="Send Message" side="top">
                <Button
                  size="icon"
                  variant="default"
                  className="rounded-full"
                  type="button"
                  onClick={handleSubmit}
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
