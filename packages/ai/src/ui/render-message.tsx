import type { ReactNode } from 'react';
import type { UIMessage, UITools } from 'ai';
import {
  renderUserMessage,
  type UserMessageRenderOptions,
} from './render-user-message';
import {
  renderAssistantMessage,
  type AssistantTextRenderOptions,
} from './render-assistant-message';
import type { AssistantMultipleChoiceRenderOptions } from './assistant/render-assistant-multiple-choice';
import type { AssistantUrlValidatorRenderOptions } from './assistant/render-assistant-url-validator';
import type { AssistantStartResearchRenderOptions } from './assistant/render-assistant-start-research';
import type { AssistantStartIdeationRenderOptions } from './assistant/render-assistant-start-ideation';
import type { AssistantChooseIdeaRenderOptions } from './assistant/render-assistant-choose-idea';
import type { AssistantSaveCustomBusinessInfoRenderOptions } from './assistant/render-assistant-save-custom-business-info';
import type { AssistantConfirmOnboardingQuizRenderOptions } from './assistant/render-assistant-confirm-onboarding-quiz';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const isHidden = (message: UIMessage<unknown, any, any>): boolean => {
  if (!message?.metadata) return false;
  return (
    Object.hasOwn(message.metadata, 'hidden') &&
    (message.metadata as { hidden?: boolean }).hidden === true
  );
};

export function renderMessage<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  options?: UserMessageRenderOptions &
    AssistantTextRenderOptions &
    AssistantMultipleChoiceRenderOptions &
    AssistantUrlValidatorRenderOptions &
    AssistantStartResearchRenderOptions &
    AssistantStartIdeationRenderOptions &
    AssistantChooseIdeaRenderOptions &
    AssistantSaveCustomBusinessInfoRenderOptions &
    AssistantConfirmOnboardingQuizRenderOptions
): ReactNode {
  if (isHidden(message)) return null;

  if (message.role === 'user') return renderUserMessage(message, options);
  if (message.role === 'assistant')
    return renderAssistantMessage(message, options);
  return null;
}
