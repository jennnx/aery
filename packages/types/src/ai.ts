import type { UIMessage } from 'ai';

/** A single choice the UI can render. */
export type ChoiceOption = {
  id: string; // stable machine id (not globally unique)
  label: string; // what the user sees and what we send back
  letter: string; // required (A, B, C, ...)
};

/** Data parts carried in UI messages. */
export type AeryUIDataTypes = {
  'ui.choices': {
    options: ReadonlyArray<ChoiceOption>;
    selectedOptionId?: string;
    /**
     * When true, the free-text input should remain enabled alongside choices.
     * Defaults to false (input disabled; must pick an option).
     */
    allowCustomInput?: boolean;
  };
};

/** Generic-typed UI message for Aery. */
export type AeryUIMessage = UIMessage<unknown, AeryUIDataTypes>;

/** Small factory to create an assistant message with text + choices data part. */
export function createChoiceMessage(args: {
  id: string;
  text: string;
  options: ReadonlyArray<ChoiceOption>;
  allowCustomInput?: boolean;
}): AeryUIMessage {
  return {
    id: args.id,
    role: 'assistant',
    parts: [
      { type: 'text', text: args.text },
      {
        type: 'data-ui.choices',
        data: {
          options: args.options,
          allowCustomInput: args.allowCustomInput ?? false,
        },
      },
    ],
  };
}
