import type { UIMessage } from 'ai';

export function isChoicesPart(part: unknown): part is {
  type: 'data-ui.choices';
  data: {
    options: ReadonlyArray<{ id: string; label: string; letter: string }>;
    selectedOptionId?: string;
    allowCustomInput?: boolean;
  };
} {
  return (
    !!part &&
    (part as { type?: unknown }).type === 'data-ui.choices' &&
    typeof (part as { data?: unknown }).data === 'object' &&
    Array.isArray((part as { data: { options?: unknown } }).data.options)
  );
}

function formatChoice(letter: string, label: string): string {
  return `[${letter}. ${label}]`;
}

function buildChoicesNote(
  options: ReadonlyArray<{ label: string; letter: string }>
): string {
  const count = options.length;
  const formatted = options
    .map(o => formatChoice(o.letter.trim(), o.label.trim()))
    .join(', ');
  const plural = count === 1 ? 'option' : 'options';
  return `<SYSTEM_NOTE: On screen, the user was presented ${count} ${plural}: ${formatted}.>`;
}

export function includeContext(
  messages: ReadonlyArray<UIMessage>
): Array<UIMessage> {
  return messages.map(message => {
    if (message.role !== 'assistant') return message;
    const parts = Array.isArray(message.parts) ? message.parts : [];
    const choices = parts.find(isChoicesPart);
    if (!choices) return message;
    const options = (choices.data.options ?? []).map(o => ({
      label: o.label,
      letter: o.letter,
    }));
    if (options.length === 0) return message;
    const notePart = { type: 'text', text: buildChoicesNote(options) } as const;
    return { ...message, parts: [...parts, notePart] };
  });
}
