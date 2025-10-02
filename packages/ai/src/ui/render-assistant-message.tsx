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
  renderAssistantChooseIdeaToolPart,
  type AssistantChooseIdeaRenderOptions,
} from './assistant/render-assistant-choose-idea';
import {
  renderAssistantCheckUrlToolPart,
  type AssistantCheckUrlRenderOptions,
} from './assistant/render-assistant-check-url';
import {
  renderAssistantSaveCustomBusinessInformationPart,
  type AssistantSaveCustomBusinessInfoRenderOptions,
} from './assistant/render-assistant-save-custom-business-info';
import {
  renderAssistantConfirmOnboardingQuizPart,
  type AssistantConfirmOnboardingQuizRenderOptions,
} from './assistant/render-assistant-confirm-onboarding-quiz';
import { isStartResearchSilentlyPart } from '../tools/profile/start-research-silently';

export type AssistantRenderOptions =
  | AssistantTextRenderOptions
  | AssistantMultipleChoiceRenderOptions
  | AssistantUrlValidatorRenderOptions
  | AssistantFetchRenderOptions
  | AssistantStartResearchRenderOptions
  | AssistantStartIdeationRenderOptions
  | AssistantChooseIdeaRenderOptions
  | AssistantCheckUrlRenderOptions
  | AssistantSaveCustomBusinessInfoRenderOptions
  | AssistantConfirmOnboardingQuizRenderOptions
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
      // Do not display anything to the user
      case 'tool-startResearchSilentlyTool': {
        if (isStartResearchSilentlyPart(part)) {
          return null;
        }
        break;
      }
      case 'tool-confirmIdeateQuizFlow': {
        return renderAssistantStartIdeationToolPart(
          message,
          part,
          index,
          options as AssistantStartIdeationRenderOptions | undefined
        );
      }
      case 'tool-saveCustomBusinessInformation': {
        return renderAssistantSaveCustomBusinessInformationPart(
          message,
          part,
          index,
          options as AssistantSaveCustomBusinessInfoRenderOptions | undefined
        );
      }
      case 'tool-confirmOnboardingQuiz': {
        return renderAssistantConfirmOnboardingQuizPart(
          message,
          part,
          index,
          options as AssistantConfirmOnboardingQuizRenderOptions | undefined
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
