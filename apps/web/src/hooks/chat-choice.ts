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
    if (m.role !== 'assistant') continue;
    const part = m.parts.find(p => p.type === 'data-ui.choices');
    if (!part || part.type !== 'data-ui.choices') continue;
    map.set(m.id, {
      options: part.data.options ?? [],
      selectedOptionId: part.data.selectedOptionId,
      allowCustomInput: part.data.allowCustomInput ?? false,
    });
  }
  return map;
}

/** Reply format is always the label (your requirement). */
export function formatChoiceReply(opt: ChoiceOption): string {
  return opt.label;
}
