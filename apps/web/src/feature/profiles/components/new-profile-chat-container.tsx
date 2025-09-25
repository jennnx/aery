import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from '@/feature/new-quiz/components/new-quiz-input';
import { useProfileChat } from '../hooks/use-profile-chat';
import { renderMessage } from '@aery/ai/ui';
import {
  shouldBlockInput,
  shouldAllowSubmit,
  getCurrentMultipleChoiceTool,
  ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
} from '@aery/ai';

export function NewProfileChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');

  const initialMessages = useMemo(() => {
    return [
      {
        id: 'profile-initial-message',
        role: 'assistant' as const,
        parts: [
          {
            type: 'text' as const,
            text: "Let's get your new business profiled.",
          },
        ],
      },
      {
        id: 'profile-url-request',
        role: 'assistant' as const,
        parts: [
          {
            type: 'tool-createMultipleChoiceMessageTool' as const,
            toolCallId: 'profile-url-tool',
            state: 'input-available' as const,
            input: {
              message:
                'Please enter your business website URL, or choose an option below.',
              options: [{ label: "I don't have one", letter: 'A' }],
              allowCustomInput: true,
            },
          },
        ],
      },
    ];
  }, []);

  const { messages, sendMessage, addToolResult, status, ready } =
    useProfileChat({
      initialMessages,
    });

  const resetInput = useCallback(() => setInputValue(''), []);

  const currentMultipleChoiceTool = useMemo(() => {
    return getCurrentMultipleChoiceTool(messages);
  }, [messages]);

  const handleSubmit = useCallback(async () => {
    const submitDecision = shouldAllowSubmit(
      { messages, input: inputValue },
      []
    );
    if (!submitDecision.ok) return;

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
      if (ready) promptInputRef.current?.focus();
      return;
    }

    await sendMessage({ text: inputValue });
    resetInput();
    if (ready) promptInputRef.current?.focus();
  }, [
    messages,
    inputValue,
    sendMessage,
    addToolResult,
    resetInput,
    ready,
    currentMultipleChoiceTool,
  ]);

  const inputBlocked = useMemo(
    () =>
      !ready ||
      shouldBlockInput(
        {
          messages,
        },
        [ruleBlockInputWhenMultiChoiceDisallowsCustomInput]
      ),
    [messages, ready]
  );

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
          <>
            {messages.map(message => (
              <div key={message.id}>
                {renderMessage(message, {
                  messageContentClassName: 'mt-1',
                  assistantLogoSrc: '/aery_logo.webp',
                  onMultipleChoiceSelect: ({
                    toolCallId,
                    optionLabel,
                  }: {
                    toolCallId: string;
                    optionLabel: string;
                  }) =>
                    addToolResult({
                      tool: 'createMultipleChoiceMessageTool',
                      toolCallId,
                      output: { chosenOption: optionLabel, customInput: null },
                    }),
                })}
              </div>
            ))}
            {status === 'submitted' && (
              <AssistantMessage
                messageContentClassName="mt-1"
                message={<Loader variant="text-shimmer" text="Thinking" />}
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
          disabled={inputBlocked}
          onValueChange={setInputValue}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
