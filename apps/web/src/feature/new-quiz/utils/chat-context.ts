import type { AeryUIMessage, ChoiceOption } from '@aery/types/ai';

const SYSTEM_NOTE_PREFIX = '<SYSTEM_NOTE:';
const SYSTEM_NOTE_SUFFIX = '>';
const SYSTEM_NOTE_PATTERN = /(?:\s*\n*)<SYSTEM_NOTE:[\s\S]*?>\s*$/; // remove trailing system note blocks

type AssistantChoicesContext = {
  messageId: string;
  options: ReadonlyArray<ChoiceOption>;
};

function findLatestAssistantChoices(
  messages: ReadonlyArray<AeryUIMessage>
): AssistantChoicesContext | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!message) {
      continue;
    }

    if (message.role !== 'assistant') {
      continue;
    }

    const choices = message.parts.find(p => p.type === 'data-ui.choices');
    if (!choices || choices.type !== 'data-ui.choices') {
      return undefined;
    }

    const options = choices.data.options ?? [];
    if (options.length === 0) {
      return undefined;
    }

    return { messageId: message.id, options };
  }

  return undefined;
}

function formatChoice(option: ChoiceOption): string {
  const letter = option.letter.trim();
  const label = option.label.trim();
  return `[${letter}. ${label}]`;
}

function buildSystemNote(options: ReadonlyArray<ChoiceOption>): string {
  const count = options.length;
  const formatted = options.map(formatChoice).join(', ');
  const plural = count === 1 ? 'option' : 'options';
  return `${SYSTEM_NOTE_PREFIX} On the screen, the user was presented ${count} ${plural}: ${formatted}.${SYSTEM_NOTE_SUFFIX}`;
}

export function includeAssistantContext(args: {
  messages: ReadonlyArray<AeryUIMessage>;
  userText: string;
}): { userText: string } {
  const { messages, userText } = args;
  if (!userText) {
    return { userText };
  }

  if (userText.includes(SYSTEM_NOTE_PREFIX)) {
    // Already contains a system note; skip rewriting to avoid duplicates.
    return { userText };
  }

  const context = findLatestAssistantChoices(messages);
  if (!context) {
    return { userText };
  }

  const note = buildSystemNote(context.options);
  const rewritten = `${userText.trimEnd()}\n\n${note}`;
  return { userText: rewritten };
}

export function stripAssistantContext(text: string): string {
  if (!text || !text.includes(SYSTEM_NOTE_PREFIX)) {
    return text;
  }

  return text.replace(SYSTEM_NOTE_PATTERN, '').trimEnd();
}
