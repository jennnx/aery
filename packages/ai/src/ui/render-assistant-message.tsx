import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';
import { isStartResearchSilentlyPart } from '../tools/profile/start-research-silently';
import {
  type AssistantCheckUrlRenderOptions,
  renderAssistantCheckUrlToolPart,
} from './assistant/render-assistant-check-url.tsx';
import {
  type AssistantChooseIdeaRenderOptions,
  renderAssistantChooseIdeaToolPart,
} from './assistant/render-assistant-choose-idea.tsx';
import {
  type AssistantConfirmOnboardingQuizRenderOptions,
  renderAssistantConfirmOnboardingQuizPart,
} from './assistant/render-assistant-confirm-onboarding-quiz.tsx';
import {
  type AssistantFetchRenderOptions,
  renderAssistantFetchToolPart,
} from './assistant/render-assistant-fetch.tsx';
import {
  type AssistantMultipleChoiceRenderOptions,
  renderAssistantMultipleChoiceToolPart,
} from './assistant/render-assistant-multiple-choice.tsx';
import {
  type AssistantSaveCustomBusinessInfoRenderOptions,
  renderAssistantSaveCustomBusinessInformationPart,
} from './assistant/render-assistant-save-custom-business-info.tsx';
import {
  type AssistantStartIdeationRenderOptions,
  renderAssistantStartIdeationToolPart,
} from './assistant/render-assistant-start-ideation.tsx';
import {
  type AssistantStartResearchRenderOptions,
  renderAssistantStartResearchToolPart,
} from './assistant/render-assistant-start-research.tsx';
import {
  type AssistantTextRenderOptions,
  renderAssistantTextPart,
} from './assistant/render-assistant-text.tsx';
import {
  type AssistantUrlValidatorRenderOptions,
  renderAssistantUrlValidatorToolPart,
} from './assistant/render-assistant-url-validator.tsx';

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

export type { AssistantTextRenderOptions } from './assistant/render-assistant-text.tsx';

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
