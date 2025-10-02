import {
  createMultipleChoiceMessageTool,
  createMultipleChoiceMessageToolName,
  confirmCreateQuizTool,
  confirmCreateQuizToolName,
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
  [confirmCreateQuizToolName]: confirmCreateQuizTool,
  [confirmIdeateQuizFlowName]: confirmIdeateQuizTool,
  [chooseIdeaToolName]: chooseIdeaTool,
};

export type QuizIdeasToolSet = InferUITools<typeof createQuizIdeasToolSet>;
