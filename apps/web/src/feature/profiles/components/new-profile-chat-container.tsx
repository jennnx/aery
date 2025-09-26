import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';
import { useAction } from 'convex/react';
import { api } from '@aery/backend/_generated/api';

import { NewQuizInput } from '@/feature/new-quiz/components/new-quiz-input';
import { useProfileChat } from '../hooks/use-profile-chat';
import { renderMessage } from '@aery/ai/ui';
import {
  shouldBlockInput,
  shouldAllowSubmit,
  getCurrentMultipleChoiceTool,
  ruleBlockInputWhenUrlValidatorOpen,
  ruleBlockSubmitWhenUrlValidatorOpen,
  createUrlCheckHandler,
} from '@aery/ai';

export function NewProfileChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');

  const { messages, sendMessage, addToolResult, status, ready, onStart } =
    useProfileChat({});

  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current && ready && messages.length === 0) {
      initialized.current = true;
      onStart();
    }
  }, [ready, messages.length, onStart]);

  // Convex action: server URL existence check
  const checkUrlExists = useAction(api.businessProfiles.actions.checkUrlExists);

  const onUrlCheck = useMemo(
    () =>
      createUrlCheckHandler({
        addToolResult,
        checkUrlExists,
        onAfter: () => setInputValue(''),
      }),
    [addToolResult, checkUrlExists]
  );

  const resetInput = useCallback(() => setInputValue(''), []);

  const currentMultipleChoiceTool = useMemo(() => {
    return getCurrentMultipleChoiceTool(messages);
  }, [messages]);

  const handleSubmit = useCallback(async () => {
    if (
      !shouldAllowSubmit({ messages, input: inputValue }, [
        ruleBlockSubmitWhenUrlValidatorOpen,
      ]).ok
    )
      return;

    // We are currently on a multiple choice message
    if (currentMultipleChoiceTool != null) {
      if (!currentMultipleChoiceTool.input?.allowCustomInput) {
        // If the active tool does not allow custom input, return
        return;
      }

      // If the active tool allows custom input, return as its output
      // We do not send a message to the LLM, as the tool call automatically sends for us
      addToolResult({
        tool: 'createMultipleChoiceMessageTool',
        toolCallId: currentMultipleChoiceTool.toolCallId,
        output: { chosenOption: null, customInput: inputValue.trim() },
      });
      resetInput();
      return;
    }

    await sendMessage({ text: inputValue });
    resetInput();
  }, [
    messages,
    inputValue,
    sendMessage,
    addToolResult,
    resetInput,
    currentMultipleChoiceTool,
  ]);

  const inputDisabled = useMemo(
    () =>
      !ready ||
      shouldBlockInput(
        {
          messages,
        },
        [ruleBlockInputWhenUrlValidatorOpen]
      ),
    [messages, ready]
  );

  useEffect(() => {
    if (!inputDisabled && promptInputRef.current) {
      promptInputRef.current.focus();
    }
  }, [inputDisabled]);

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
          <>
            {messages.map(message => (
              <div key={message.id}>
                {renderMessage(message, {
                  assistantLogoSrc: '/aery_logo.webp',
                  onUrlCheck,
                  onNoUrl: (toolCallId: string) => {
                    addToolResult({
                      tool: 'urlValidatorTool',
                      toolCallId,
                      output: {
                        hasUrl: false,
                        normalizedUrl: null,
                        reason: 'no_url',
                      },
                    });
                    resetInput();
                  },
                  onStartResearch: (toolCallId: string) => {
                    addToolResult({
                      tool: 'startResearchTool',
                      toolCallId,
                      output: { success: true },
                    });
                  },
                })}
              </div>
            ))}
            {status === 'submitted' && (
              <AssistantMessage
                messageContentClassName="mt-1"
                message={<Loader variant="loading-dots" text="Thinking" />}
                assistantLogoSrc="/aery_logo.webp"
              />
            )}
          </>
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <NewQuizInput
          ref={promptInputRef}
          value={inputValue}
          disabled={inputDisabled}
          onValueChange={setInputValue}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
