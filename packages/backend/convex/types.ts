import { type InferUITools } from 'ai';
import { createQuizFlowToolSet } from './quizIdeas/http';

export type CreateQuizFlowToolSet = InferUITools<typeof createQuizFlowToolSet>;
