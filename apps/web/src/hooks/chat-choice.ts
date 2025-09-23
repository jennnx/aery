import type { AeryUIMessage, ChoiceOption } from '@aery/types/ai';

/** Build an index of assistant messageId -> choice options */
export function buildChoiceIndex(messages: ReadonlyArray<AeryUIMessage>) {
  const map = new Map<
    string,
    {
      options: ReadonlyArray<ChoiceOption>;
      selectedOptionId?: string;
      allowCustomInput?: boolean;
    }
  >();
  for (const m of messages) {
    if (m.role === 'assistant' && m.ui?.type === 'choices') {
      map.set(m.id, {
        options: m.ui.options ?? [],
        selectedOptionId: m.ui.selectedOptionId,
        allowCustomInput: m.ui.allowCustomInput ?? false,
      });
    }
  }
  return map;
}

/** Reply format is always the label (your requirement). */
export function formatChoiceReply(opt: ChoiceOption): string {
  return opt.label;
}
