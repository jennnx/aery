import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import {
  renderAssistantTextPart,
  type AssistantTextRenderOptions,
} from './assistant/render-assistant-text';
import {
  renderAssistantMultipleChoiceToolPart,
  type AssistantMultipleChoiceRenderOptions,
} from './assistant/render-assistant-multiple-choice';
import {
  renderAssistantUrlValidatorToolPart,
  type AssistantUrlValidatorRenderOptions,
} from './assistant/render-assistant-url-validator';
import {
  renderAssistantFetchToolPart,
  type AssistantFetchRenderOptions,
} from './assistant/render-assistant-fetch';
import {
  renderAssistantStartResearchToolPart,
  type AssistantStartResearchRenderOptions,
} from './assistant/render-assistant-start-research';
import {
  renderAssistantStartIdeationToolPart,
  type AssistantStartIdeationRenderOptions,
} from './assistant/render-assistant-start-ideation';
import {
  renderAssistantStartOnboardingIdeationToolPart,
  type AssistantStartOnboardingIdeationRenderOptions,
} from './assistant/render-assistant-start-onboarding-ideation';
import {
  renderAssistantChooseIdeaToolPart,
  type AssistantChooseIdeaRenderOptions,
} from './assistant/render-assistant-choose-idea';
import {
  renderAssistantCheckUrlToolPart,
  type AssistantCheckUrlRenderOptions,
} from './assistant/render-assistant-check-url';

export type AssistantRenderOptions =
  | AssistantTextRenderOptions
  | AssistantMultipleChoiceRenderOptions
  | AssistantUrlValidatorRenderOptions
  | AssistantFetchRenderOptions
  | AssistantStartResearchRenderOptions
  | AssistantStartIdeationRenderOptions
  | AssistantStartOnboardingIdeationRenderOptions
  | AssistantChooseIdeaRenderOptions
  | AssistantCheckUrlRenderOptions
  | undefined;

export type { AssistantTextRenderOptions } from './assistant/render-assistant-text';

export function renderAssistantMessage<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  options?: AssistantRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;

  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const nodes = parts.map((part: UIMessagePart<never, TOOLS>, index) => {
    switch (part.type) {
      case 'text': {
        return renderAssistantTextPart(
          message,
          part,
          index,
          options as AssistantTextRenderOptions | undefined
        );
      }
      case 'tool-createMultipleChoiceMessageTool': {
        return renderAssistantMultipleChoiceToolPart(
          message,
          part,
          index,
          options as AssistantMultipleChoiceRenderOptions | undefined
        );
      }
      case 'tool-urlValidatorTool': {
        return renderAssistantUrlValidatorToolPart(
          message,
          part,
          index,
          options as AssistantUrlValidatorRenderOptions | undefined
        );
      }
      case 'tool-fetchTool': {
        return renderAssistantFetchToolPart(
          message,
          part,
          index,
          options as AssistantFetchRenderOptions | undefined
        );
      }
      case 'tool-startResearchTool': {
        return renderAssistantStartResearchToolPart(
          message,
          part,
          index,
          options as AssistantStartResearchRenderOptions | undefined
        );
      }
      case 'tool-confirmIdeateQuizFlow': {
        return renderAssistantStartIdeationToolPart(
          message,
          part,
          index,
          options as AssistantStartIdeationRenderOptions | undefined
        );
      }
      case 'tool-startOnboardingIdeation': {
        return renderAssistantStartOnboardingIdeationToolPart(
          message,
          part,
          index,
          options as AssistantStartOnboardingIdeationRenderOptions | undefined
        );
      }
      case 'tool-chooseIdea': {
        return renderAssistantChooseIdeaToolPart(
          message,
          part,
          index,
          options as AssistantChooseIdeaRenderOptions | undefined
        );
      }
      case 'tool-checkUrlTool': {
        return renderAssistantCheckUrlToolPart(
          message,
          part,
          index,
          options as AssistantCheckUrlRenderOptions | undefined
        );
      }
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
