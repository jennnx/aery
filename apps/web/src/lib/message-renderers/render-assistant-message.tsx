import type { ReactNode } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';

import {
  renderAssistantChoices,
  type AssistantChoicesRenderOptions,
} from './assistant/render-assistant-choices';
import {
  renderAssistantText,
  type AssistantTextRenderOptions,
} from './assistant/render-assistant-text';

/**
 * Render an assistant-authored message.
 * Supports:
 * - Plain text
 * - Text with choices metadata (container renders interactive options)
 */
export type { AssistantChoicesRenderOptions } from './assistant/render-assistant-choices';
export type { AssistantTextRenderOptions } from './assistant/render-assistant-text';

export function renderAssistantMessage(
  message: AeryUIMessage,
  options?: AssistantTextRenderOptions | AssistantChoicesRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;

  if (message.ui?.type === 'choices') {
    return renderAssistantChoices(
      message,
      options as AssistantChoicesRenderOptions
    );
  }

  return renderAssistantText(message, options as AssistantTextRenderOptions);
}
