// Root exports intentionally exclude UI/JSX modules so backend packages can
// depend on this entry without enabling JSX in their tsconfig. UI renderers
// live under the subpath export `@aery/ai/ui`.

export type { OpenRouterProviderOptions } from '@openrouter/ai-sdk-provider';
export { createAuthedChatTransport } from './client/create-authed-chat-transport';
export { AIClient } from './lib/ai-client';
export { EmbeddingClient } from './lib/embed';
export * from './policies/input-policy';
export * from './policies/submit-policy';
export * from './policies/types';
export { createExaClient } from './providers/exa';
export { createFetchTool, fetchToolName } from './tools/fetch';
export {
  createMultipleChoiceMessageTool,
  createMultipleChoiceMessageToolName,
  getCurrentMultipleChoiceToolPart as getCurrentMultipleChoiceTool,
  ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
} from './tools/multiple-choice';
export {
  type ChooseIdeaItem,
  chooseIdeaTool,
  chooseIdeaToolName,
  getCurrentChooseIdeaToolPart,
  isChooseIdeaToolPart,
} from './tools/new-quiz/choose-idea';
export {
  confirmCreateQuizTool,
  confirmCreateQuizToolName,
  ruleBlockInputWhenConfirmCreateVisible,
} from './tools/new-quiz/confirm-create-chat';
export {
  confirmIdeateQuizFlowName,
  confirmIdeateQuizTool,
  ideationOutputSchema,
} from './tools/new-quiz/start-ideation';
export {
  checkUrlToolName,
  createCheckUrlTool,
  getCurrentCheckUrlToolPart,
  isCheckUrlToolPart,
} from './tools/onboarding/check-url-tool';
export {
  confirmOnboardingQuizTool,
  confirmOnboardingQuizToolName,
  getCurrentConfirmOnboardingQuizPart,
  isConfirmOnboardingQuizPart,
} from './tools/onboarding/confirm-onboarding-quiz';
export {
  getCurrentSaveCustomBusinessInformationPart,
  isSaveCustomBusinessInformationPart,
  saveCustomBusinessInformationTool,
  saveCustomBusinessInformationToolName,
} from './tools/onboarding/save-custom-business-info';
export {
  completeManualProfilingTool,
  completeManualProfilingToolName,
  getCurrentCompleteManualProfilingToolPart,
  isCompleteManualProfilingPart,
} from './tools/profile/complete-manual-profiling';
export {
  businessCategories,
  startResearchTool,
  startResearchToolName,
} from './tools/profile/start-research';
export {
  startResearchSilentlyTool,
  startResearchSilentlyToolName,
} from './tools/profile/start-research-silently';
export {
  createUrlCheckHandler,
  getCurrentUrlValidatorToolPart as getCurrentUrlValidatorTool,
  ruleBlockInputWhenUrlValidatorOpen,
  ruleBlockSubmitWhenUrlValidatorOpen,
  urlValidatorTool,
  urlValidatorToolName,
} from './tools/profile/url-validator';
export { createSearchTool } from './tools/search';
export { createToolSet } from './tools/toolset';
export * from './utils';
