// Import generated Zod schemas for Prisma models
import {
  QuizIdeaGenerationSchema,
  QuizIdeaSchema,
  QuizIdeaUncheckedCreateWithoutUserInputSchema,
  QuizIdeaUncheckedUpdateWithoutUserInputSchema,
} from '$/generated/prisma/zod';
import { z } from 'zod';

export { QuizIdeaSchema, QuizIdeaGenerationSchema };
export const CreateQuizIdeaRequestSchema =
  QuizIdeaUncheckedCreateWithoutUserInputSchema;
export const UpdateQuizIdeaRequestSchema =
  QuizIdeaUncheckedUpdateWithoutUserInputSchema;

export const GenerateQuizIdeasRequestSchema = z.object({
  businessProfileId: z.string(),
  userGoal: z.string().optional(),
});

// Type exports - re-export generated types
export type QuizIdea = z.infer<typeof QuizIdeaSchema>;
export type QuizIdeaGeneration = z.infer<typeof QuizIdeaGenerationSchema>;
export type CreateQuizIdeaRequest = z.infer<typeof CreateQuizIdeaRequestSchema>;
export type UpdateQuizIdeaRequest = z.infer<typeof UpdateQuizIdeaRequestSchema>;
export type GenerateQuizIdeasRequest = z.infer<
  typeof GenerateQuizIdeasRequestSchema
>;
