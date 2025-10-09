import type { UIDataTypes, UIMessage, UITools } from 'ai';
import type { ReactNode } from 'react';
import type { AssistantChooseIdeaRenderOptions } from './assistant/render-assistant-choose-idea.tsx';
import type { AssistantConfirmOnboardingQuizRenderOptions } from './assistant/render-assistant-confirm-onboarding-quiz.tsx';
import type { AssistantMultipleChoiceRenderOptions } from './assistant/render-assistant-multiple-choice.tsx';
import type { AssistantSaveCustomBusinessInfoRenderOptions } from './assistant/render-assistant-save-custom-business-info.tsx';
import type { AssistantStartIdeationRenderOptions } from './assistant/render-assistant-start-ideation.tsx';
import type { AssistantStartResearchRenderOptions } from './assistant/render-assistant-start-research.tsx';
import type { AssistantUrlValidatorRenderOptions } from './assistant/render-assistant-url-validator.tsx';
import {
  type AssistantTextRenderOptions,
  renderAssistantMessage,
} from './render-assistant-message.tsx';
import { renderUserMessage, type UserMessageRenderOptions } from './render-user-message.tsx';

const isHidden = (message: UIMessage<unknown, UIDataTypes, UITools>): boolean => {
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
  if (message.role === 'assistant') return renderAssistantMessage(message, options);
  return null;
}
