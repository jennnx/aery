// Root exports intentionally exclude UI/JSX modules so backend packages can
// depend on this entry without enabling JSX in their tsconfig. UI renderers
// live under the subpath export `@aery/ai/ui`.
export { AIClient } from './lib/ai-client';
export { EmbeddingClient } from './lib/embed';
export { createExaClient } from './providers/exa';
export { createToolSet } from './tools/toolset';
export { createFetchTool, fetchToolName } from './tools/fetch';
export { createSearchTool } from './tools/search';
export {
  createCheckUrlTool,
  checkUrlToolName,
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
  saveCustomBusinessInformationTool,
  saveCustomBusinessInformationToolName,
  getCurrentSaveCustomBusinessInformationPart,
  isSaveCustomBusinessInformationPart,
} from './tools/onboarding/save-custom-business-info';
export {
  createMultipleChoiceMessageTool,
  createMultipleChoiceMessageToolName,
  getCurrentMultipleChoiceToolPart as getCurrentMultipleChoiceTool,
  ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
} from './tools/multiple-choice';
export {
  confirmIdeateQuizTool,
  confirmIdeateQuizFlowName,
  ideationOutputSchema,
  ideationOutputSchemaV3,
} from './tools/new-quiz/start-ideation';
export {
  confirmCreateQuizTool,
  confirmCreateQuizToolName,
  ruleBlockInputWhenConfirmCreateVisible,
} from './tools/new-quiz/confirm-create-chat';
export {
  chooseIdeaTool,
  chooseIdeaToolName,
  getCurrentChooseIdeaToolPart,
  isChooseIdeaToolPart,
  type ChooseIdeaItem,
} from './tools/new-quiz/choose-idea';
export {
  urlValidatorTool,
  urlValidatorToolName,
  getCurrentUrlValidatorToolPart as getCurrentUrlValidatorTool,
  ruleBlockInputWhenUrlValidatorOpen,
  ruleBlockSubmitWhenUrlValidatorOpen,
  createUrlCheckHandler,
} from './tools/profile/url-validator';
export {
  startResearchTool,
  startResearchToolName,
} from './tools/profile/start-research';
export {
  startResearchSilentlyTool,
  startResearchSilentlyToolName,
} from './tools/profile/start-research-silently';
export { businessCategories } from './tools/profile/start-research';
export type { OpenRouterProviderOptions } from '@openrouter/ai-sdk-provider';
export { createAuthedChatTransport } from './client/create-authed-chat-transport';
export * from './utils';
export * from './policies/types';
export * from './policies/input-policy';
export * from './policies/submit-policy';
