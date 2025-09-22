import {
  type Dispatch,
  type KeyboardEventHandler,
  type SetStateAction,
  useCallback,
  useEffect,
  useState,
} from 'react';

import type { LatestChoiceContext } from './use-latest-choice-context';

type LetterSelection = {
  messageId: string;
  optionId: string;
};

type SubmitChoice = (args: {
  messageId: string;
  optionId: string;
}) => Promise<void>;

/**
 * Wires up the "type a letter to pick a choice" UX for assistant prompts.
 * Caller passes the latest choice-context alongside input state + a focus ref,
 * and the hook handles:
 *   - tracking the currently matched option (if any)
 *   - submitting the option when the user presses Enter
 *   - resetting local state after the submission clears
 */
export function useKeyboardChoiceSelection({
  latestChoiceContext,
  inputValue,
  setInputValue,
  answerChoice,
}: {
  latestChoiceContext: LatestChoiceContext | undefined;
  inputValue: string;
  setInputValue: Dispatch<SetStateAction<string>>;
  answerChoice: SubmitChoice;
}) {
  const [letterSelection, setLetterSelection] =
    useState<LetterSelection | null>(null);

  useEffect(() => {
    if (!latestChoiceContext) {
      setLetterSelection(null);
      return;
    }

    const trimmed = inputValue.trim();
    if (trimmed.length !== 1) {
      setLetterSelection(null);
      return;
    }

    const matchingOption = latestChoiceContext.options.find(option => {
      if (!option.letter) return false;
      return option.letter.toLowerCase() === trimmed.toLowerCase();
    });

    if (!matchingOption) {
      setLetterSelection(null);
      return;
    }

    setLetterSelection(prev => {
      if (
        prev?.messageId === latestChoiceContext.messageId &&
        prev.optionId === matchingOption.id
      ) {
        return prev;
      }
      return {
        messageId: latestChoiceContext.messageId,
        optionId: matchingOption.id,
      };
    });
  }, [inputValue, latestChoiceContext]);

  const resetInput = useCallback(() => {
    setInputValue('');
    setLetterSelection(null);
    // input focus should be handled by the chat container
  }, [setInputValue]);

  const handleLetterSelectionSubmit = useCallback(async () => {
    if (!letterSelection) {
      return false;
    }

    const { messageId, optionId } = letterSelection;
    await answerChoice({ messageId, optionId });
    resetInput();

    return true;
  }, [answerChoice, letterSelection, resetInput]);

  const handleInputKeyDown = useCallback<
    KeyboardEventHandler<HTMLTextAreaElement>
  >(
    event => {
      if (event.key !== 'Enter' || event.shiftKey) {
        return;
      }
      if (event.nativeEvent.isComposing) {
        return;
      }
      if (!letterSelection) {
        return;
      }
      event.preventDefault();
      void handleLetterSelectionSubmit();
    },
    [handleLetterSelectionSubmit, letterSelection]
  );

  return {
    letterSelection,
    handleLetterSelectionSubmit,
    handleInputKeyDown,
    resetInput,
  };
}
