import {
  ChatContainerContent,
  ChatContainerRoot,
} from '@aery/ui/components/chat-container-with-anchor';
import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useMachine } from '@xstate/react';

import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { newQuizMachine } from '@/state/new-quiz-machine';
import { NewQuizInput } from './new-quiz-input';

type DebugPanelProps = {
  state: ReturnType<typeof useMachine<typeof newQuizMachine>>[0];
};

function DebugPanel({ state }: DebugPanelProps) {
  return (
    <div className="mx-2 mt-2 rounded border p-3 text-xs text-gray-700">
      <div className="font-medium">State</div>
      <div className="mt-1 break-words">{JSON.stringify(state.value)}</div>
      <div className="mt-3 font-medium">Context</div>
      <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap">
        {JSON.stringify(state.context, null, 2)}
      </pre>
    </div>
  );
}

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [state, send] = useMachine(newQuizMachine);
  const [inputValue, setInputValue] = useState('');
  const [showDebug, setShowDebug] = useState(false);
  // Reveal logic handled by machine: pending assistant messages have empty content

  useEffect(() => {
    promptInputRef.current?.focus();
  }, []);

  const handleSendMessage = useCallback(() => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue) {
      return;
    }

    // Route input to the appropriate deterministic event for the current state
    if (state.matches('welcome')) {
      const normalized = trimmedValue.toLowerCase();
      const hasIdea = /\b(yes|have|idea)\b/.test(normalized);
      send({
        type: hasIdea ? 'event.BRANCH_HAS_IDEA' : 'event.BRANCH_NO_IDEA',
      });
    } else if (state.matches('captureIdea')) {
      send({ type: 'event.SUBMIT_IDEA', ideaText: trimmedValue });
    } else if (state.matches('captureGoal')) {
      send({ type: 'event.CHOOSE_GOAL', goalText: trimmedValue });
    } else if (state.matches('extraDetails')) {
      send({ type: 'event.SUBMIT_EXTRA_DETAILS', extraDetails: trimmedValue });
    }

    setInputValue('');
    promptInputRef.current?.focus();
  }, [inputValue, send, state]);

  return (
    <div className="flex h-full flex-col pb-8">
      <ChatContainerRoot className="min-h-0 flex-1">
        <ChatContainerContent className="flex flex-col gap-8">
          {state?.context?.messages.map(message =>
            message.role === 'assistant' ? (
              <AssistantMessage
                key={message.id}
                message={
                  message.content ? (
                    message.content
                  ) : (
                    <Loader variant="text-shimmer" text="Thinking" />
                  )
                }
              />
            ) : (
              <UserMessage
                key={message.id}
                message={message.content}
                userName="You"
              />
            )
          )}
        </ChatContainerContent>
      </ChatContainerRoot>
      <div className="mt-3 flex items-center justify-end gap-2 px-2">
        <button
          type="button"
          className="rounded border px-2 py-1 text-xs text-gray-600 hover:bg-gray-50"
          onClick={() => setShowDebug(prev => !prev)}
        >
          {`Debug: ${showDebug ? 'On' : 'Off'}`}
        </button>
      </div>
      {showDebug ? <DebugPanel state={state} /> : null}
      <NewQuizInput
        ref={promptInputRef}
        value={inputValue}
        onValueChange={setInputValue}
        onSubmit={handleSendMessage}
      />
    </div>
  );
}
