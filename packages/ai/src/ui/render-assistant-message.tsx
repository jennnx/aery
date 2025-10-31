import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';
import { isStartResearchSilentlyPart } from '../tools/profile/start-research-silently';
import {
  type AssistantCheckUrlRenderOptions,
  renderAssistantCheckUrlToolPart,
} from './assistant/render-assistant-check-url';
import {
  type AssistantChooseIdeaRenderOptions,
  renderAssistantChooseIdeaToolPart,
} from './assistant/render-assistant-choose-idea';
import {
  type AssistantCompleteManualProfilingRenderOptions,
  renderAssistantCompleteManualProfilingToolPart,
} from './assistant/render-assistant-complete-manual-profiling';
import {
  type AssistantConfirmOnboardingQuizRenderOptions,
  renderAssistantConfirmOnboardingQuizPart,
} from './assistant/render-assistant-confirm-onboarding-quiz';
import {
  type AssistantFetchRenderOptions,
  renderAssistantFetchToolPart,
} from './assistant/render-assistant-fetch';
import {
  type AssistantMultipleChoiceRenderOptions,
  renderAssistantMultipleChoiceToolPart,
} from './assistant/render-assistant-multiple-choice';
import {
  type AssistantReadEntireQuizRenderOptions,
  renderAssistantReadEntireQuizToolPart,
} from './assistant/render-assistant-read-entire-quiz';
import {
  type AssistantRequestConfirmChangesRenderOptions,
  renderAssistantRequestConfirmChangesPart,
} from './assistant/render-assistant-request-confirm-changes';
import {
  type AssistantSaveCustomBusinessInfoRenderOptions,
  renderAssistantSaveCustomBusinessInformationPart,
} from './assistant/render-assistant-save-custom-business-info';
import {
  type AssistantStartIdeationRenderOptions,
  renderAssistantStartIdeationToolPart,
} from './assistant/render-assistant-start-ideation';
import {
  type AssistantStartResearchRenderOptions,
  renderAssistantStartResearchToolPart,
} from './assistant/render-assistant-start-research';
import {
  type AssistantTextRenderOptions,
  renderAssistantTextPart,
} from './assistant/render-assistant-text';
import {
  type AssistantUrlValidatorRenderOptions,
  renderAssistantUrlValidatorToolPart,
} from './assistant/render-assistant-url-validator';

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
  | AssistantCompleteManualProfilingRenderOptions
  | AssistantReadEntireQuizRenderOptions
  | AssistantRequestConfirmChangesRenderOptions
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
        return null;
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
      case 'tool-completeManualProfiling': {
        return renderAssistantCompleteManualProfilingToolPart(
          message,
          part,
          index,
          options as AssistantCompleteManualProfilingRenderOptions | undefined
        );
      }
      case 'tool-readEntireQuiz': {
        return renderAssistantReadEntireQuizToolPart(
          message,
          part,
          index,
          options as AssistantReadEntireQuizRenderOptions | undefined
        );
      }
      case 'tool-requestConfirmChangesFromUser': {
        return renderAssistantRequestConfirmChangesPart(
          message,
          part,
          index,
          options as AssistantRequestConfirmChangesRenderOptions | undefined
        );
      }
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
