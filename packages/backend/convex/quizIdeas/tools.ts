import {
  createMultipleChoiceMessageTool,
  createMultipleChoiceMessageToolName,
  createQuizFromDetailsTool,
  createQuizFromDetailsToolName,
  confirmIdeateQuizTool,
  confirmIdeateQuizFlowName,
  chooseIdeaTool,
  chooseIdeaToolName,
} from '@aery/ai';
import { type InferUITools } from 'ai';

export const createQuizIdeasToolSet = {
  // Common tool from ai package
  [createMultipleChoiceMessageToolName]: createMultipleChoiceMessageTool,
  // Custom tool for this flow
  [createQuizFromDetailsToolName]: createQuizFromDetailsTool,
  [confirmIdeateQuizFlowName]: confirmIdeateQuizTool,
  [chooseIdeaToolName]: chooseIdeaTool,
};

export type QuizIdeasToolSet = InferUITools<typeof createQuizIdeasToolSet>;
