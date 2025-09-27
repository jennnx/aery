import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useNewQuizIdeaChat } from '../hooks/use-create-new-quiz-idea-chat';
import { renderMessage } from '@aery/ai/ui';
import { createNewQuizInitialMessages } from '../utils/create-new-quiz-flow-initial-message';
import {
  shouldBlockInput,
  shouldAllowSubmit,
  getCurrentMultipleChoiceTool,
  ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
  ruleBlockInputWhenCreateQuizConfirmVisible,
} from '@aery/ai';

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');
  const [loadingDelayDone, setLoadingDelayDone] = useState(false);

  const initialMessages = useMemo(() => {
    return createNewQuizInitialMessages();
  }, []);

  const { messages, sendMessage, addToolResult, status, ready } =
    useNewQuizIdeaChat({
      initialMessages,
    });

  const resetInput = useCallback(() => setInputValue(''), []);
  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoadingDelayDone(true);
    }, 750);

    return () => {
      clearTimeout(timeout);
    };
  }, []);

  const currentMultipleChoiceTool = useMemo(() => {
    return getCurrentMultipleChoiceTool(messages);
  }, [messages]);

  const handleSubmit = useCallback(async () => {
    if (!shouldAllowSubmit({ messages, input: inputValue }, []).ok) return;

    if (currentMultipleChoiceTool != null) {
      if (!currentMultipleChoiceTool.input?.allowCustomInput) {
        return;
      }

      // If the active tool allows custom input, add the tool result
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

  /** Disable input via shared policies */
  const inputDisabled = useMemo(
    () =>
      !ready ||
      shouldBlockInput(
        {
          messages,
        },
        [
          ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
          ruleBlockInputWhenCreateQuizConfirmVisible,
        ]
      ),
    [messages, ready]
  );

  useEffect(() => {
    if (!inputDisabled && promptInputRef.current) {
      promptInputRef.current.focus();
    }
  }, [inputDisabled]);

  const onChoiceSelect = useCallback(
    ({
      toolCallId,
      optionLabel,
    }: {
      toolCallId: string;
      optionLabel: string;
    }) => {
      addToolResult({
        tool: 'createMultipleChoiceMessageTool',
        toolCallId,
        output: { chosenOption: optionLabel, customInput: null },
      });

      resetInput();
    },
    [addToolResult, resetInput]
  );

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
          <>
            {loadingDelayDone &&
              messages.map(message => (
                <div key={message.id}>
                  {renderMessage(message, {
                    messageContentClassName: 'mt-1',
                    assistantLogoSrc: '/aery_logo.webp',
                    onMultipleChoiceSelect: onChoiceSelect,
                  })}
                </div>
              ))}
            {(!loadingDelayDone || status === 'submitted') && (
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
