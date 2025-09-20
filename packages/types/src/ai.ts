import type { UIMessage } from 'ai';

/** A single choice the UI can render. */
export type ChoiceOption = {
  id: string; // stable machine id (not globally unique)
  label: string; // what the user sees and what we send back
  letter: string; // required (A, B, C, ...)
};

/** Portable, future-proof UI actions that renderers may display. */
export type AeryUIActions =
  | {
      type: 'choices';
      options: ReadonlyArray<ChoiceOption>;
      selectedOptionId?: string;
    };
// (later: | { type: 'confirm'; ... } | { type: 'form'; ... } etc.)

export interface AeryUIMessage extends UIMessage {
  ui?: AeryUIActions;
}

/** Small factory so authors don't memorize the shape. */
export function createChoiceMessage(args: {
  id: string;
  text: string;
  options: ReadonlyArray<ChoiceOption>;
}): AeryUIMessage {
  return {
    id: args.id,
    role: 'assistant',
    parts: [{ type: 'text', text: args.text }],
    ui: { type: 'choices', options: args.options },
  };
}
