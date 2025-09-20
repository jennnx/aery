import type { AeryUIMessage } from '@aery/types/ai';

import { stripAssistantContext } from '@/hooks/chat-context';

type TextPart = { type: 'text'; text: string };

export function getMessageText(message: AeryUIMessage): string {
  const text = (message.parts ?? [])
    .filter(
      (part): part is TextPart =>
        part.type === 'text' && typeof part.text === 'string'
    )
    .map(part => part.text)
    .join('');

  return stripAssistantContext(text);
}
