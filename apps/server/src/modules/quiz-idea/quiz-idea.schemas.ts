// Import generated Zod schemas for Prisma models
import {
  QuizIdeaGenerationSchema,
  QuizIdeaSchema,
  QuizIdeaUncheckedCreateWithoutUserInputSchema,
  QuizIdeaUncheckedUpdateWithoutUserInputSchema,
  QuizTypeSchema,
} from '$/generated/prisma/zod';
import { z } from 'zod';

export { QuizIdeaSchema, QuizIdeaGenerationSchema, QuizTypeSchema };
export const CreateQuizIdeaRequestSchema =
  QuizIdeaUncheckedCreateWithoutUserInputSchema;
export const UpdateQuizIdeaRequestSchema =
  QuizIdeaUncheckedUpdateWithoutUserInputSchema;

export const GenerateQuizIdeasRequestSchema = z.object({
  businessProfileId: z.string(),
  userGoal: z.string().optional(),
});

// Schema for QuizIdeaGeneration with included quiz ideas
export const QuizIdeaGenerationWithIdeasSchema =
  QuizIdeaGenerationSchema.extend({
    quizIdeas: z.array(QuizIdeaSchema),
  });

// Type exports - re-export generated types
export type QuizIdea = z.infer<typeof QuizIdeaSchema>;
export type QuizIdeaGeneration = z.infer<typeof QuizIdeaGenerationSchema>;
export type QuizIdeaGenerationWithIdeas = z.infer<
  typeof QuizIdeaGenerationWithIdeasSchema
>;
export type CreateQuizIdeaRequest = z.infer<typeof CreateQuizIdeaRequestSchema>;
export type UpdateQuizIdeaRequest = z.infer<typeof UpdateQuizIdeaRequestSchema>;
export type GenerateQuizIdeasRequest = z.infer<
  typeof GenerateQuizIdeasRequestSchema
>;
