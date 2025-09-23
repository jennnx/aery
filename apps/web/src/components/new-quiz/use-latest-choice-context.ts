import { useMemo } from 'react';
import type { AeryUIMessage, ChoiceOption } from '@aery/types/ai';

type ChoiceState = {
  options: ReadonlyArray<ChoiceOption>;
  selectedOptionId?: string;
  allowCustomInput?: boolean;
};

type GetChoiceState = (messageId: string) => ChoiceState | undefined;

export type LatestChoiceContext = {
  messageId: string;
  options: ReadonlyArray<ChoiceOption>;
  selectedOptionId?: string;
  allowCustomInput?: boolean;
};

/**
 * Finds the assistant's most recent message that exposes multiple-choice options.
 * We only surface it when that message is also the latest chat entry so callers can
 * confidently layer UI affordances (e.g. keyboard shortcuts) on top of it.
 */
export function useLatestChoiceContext({
  messages,
  getChoiceState,
}: {
  messages: ReadonlyArray<AeryUIMessage>;
  getChoiceState: GetChoiceState;
}): LatestChoiceContext | undefined {
  return useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (!message || message.role !== 'assistant') {
        continue;
      }

      const state = getChoiceState(message.id);
      if (!state || state.options.length === 0) {
        continue;
      }

      const latestMessage = messages.at(-1);
      if (!latestMessage || latestMessage.id !== message.id) {
        return undefined;
      }

      return {
        messageId: message.id,
        options: state.options,
        selectedOptionId: state.selectedOptionId,
        allowCustomInput: state.allowCustomInput,
      };
    }

    return undefined;
  }, [getChoiceState, messages]);
}
