import {
  createMultipleChoiceMessageTool,
  createMultipleChoiceMessageToolName,
  createQuizFromDetailsToolName,
  createQuizFromDetailsTool,
} from '@aery/ai';
import { type InferUITools } from 'ai';

export const createQuizIdeasToolSet = {
  // Common tool from ai package
  [createMultipleChoiceMessageToolName]: createMultipleChoiceMessageTool,
  // Custom tool for this flow
  [createQuizFromDetailsToolName]: createQuizFromDetailsTool,
};

export type QuizIdeasToolSet = InferUITools<typeof createQuizIdeasToolSet>;
