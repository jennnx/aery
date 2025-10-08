import {
  chooseIdeaTool,
  chooseIdeaToolName,
  confirmCreateQuizTool,
  confirmCreateQuizToolName,
  confirmIdeateQuizFlowName,
  confirmIdeateQuizTool,
  createMultipleChoiceMessageTool,
  createMultipleChoiceMessageToolName,
} from '@aery/ai';
import { type InferUITools } from 'ai';

export const createQuizIdeasToolSet = {
  // Common tool from ai package
  [createMultipleChoiceMessageToolName]: createMultipleChoiceMessageTool,
  // Custom tool for this flow
  [confirmCreateQuizToolName]: confirmCreateQuizTool,
  [confirmIdeateQuizFlowName]: confirmIdeateQuizTool,
  [chooseIdeaToolName]: chooseIdeaTool,
};

export type QuizIdeasToolSet = InferUITools<typeof createQuizIdeasToolSet>;
