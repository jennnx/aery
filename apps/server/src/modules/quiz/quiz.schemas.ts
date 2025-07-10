// Import generated Zod schemas for Prisma models
import {
  QuizSchema,
  QuizUncheckedCreateWithoutUserInputSchema,
} from '$/generated/prisma/zod';
import { z } from 'zod';

export { QuizSchema };
export const CreateQuizRequestSchema =
  QuizUncheckedCreateWithoutUserInputSchema;

export const UpdateQuizRequestSchema = QuizSchema.partial().omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
  businessProfileId: true,
  quizIdeaId: true,
});

export const CreateQuizFromIdeaRequestSchema = z.object({
  quizIdeaId: z.string(),
});

export const QuizSettingsSchema = QuizSchema.pick({
  title: true,
  campaignObjective: true,
  quizObjective: true,
  targetAudience: true,
});

// Type exports - re-export generated types
export type Quiz = z.infer<typeof QuizSchema>;
export type QuizSettings = z.infer<typeof QuizSettingsSchema>;
export type CreateQuizRequest = z.infer<typeof CreateQuizRequestSchema>;
export type UpdateQuizRequest = z.infer<typeof UpdateQuizRequestSchema>;
export type CreateQuizFromIdeaRequest = z.infer<
  typeof CreateQuizFromIdeaRequestSchema
>;
