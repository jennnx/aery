import { useState, useCallback, useRef } from 'react';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import {
  PromptInput,
  PromptInputActions,
  PromptInputAction,
  PromptInputTextarea,
  type PromptInputHandle,
} from '@aery/ui/components/prompt-input';
import { Button } from '@aery/ui/components/button';
import { ArrowUp } from 'lucide-react';
import { motion } from 'motion/react';

export function OnboardingChat() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');

  const handleSubmit = useCallback(() => {
    if (!inputValue.trim()) return;

    // TODO: Implement onboarding message handler
    console.log('User submitted:', inputValue);

    setInputValue('');
  }, [inputValue]);

  return (
    <div className="flex h-screen flex-col">
      {/* Header with Aery logo */}
      <div className="border-border/60 flex items-center border-b px-6 py-4">
        <img src="/aery_logo_text.svg" alt="Aery" className="h-24 w-auto" />
      </div>

      {/* Chat container */}
      <div className="flex flex-1 flex-col pb-8">
        <Conversation className="min-h-0 w-full flex-1">
          <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pb-16 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: 1,
                delay: 0.5,
                ease: [0, 0.71, 0.2, 1.01],
              }}
            >
              <AssistantMessage
                messageContentClassName="mt-1"
                message="To start off, what is your business URL?"
                assistantLogoSrc="/aery_logo.webp"
              />
            </motion.div>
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
