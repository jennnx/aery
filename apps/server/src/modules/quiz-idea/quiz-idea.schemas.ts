// Import generated Zod schemas for Prisma models
import {
  QuizArchetype,
  QuizSubtype,
  QuizType,
} from '$/generated/prisma/client';
import {
  QuizIdeaGenerationSchema,
  QuizIdeaSchema,
  QuizIdeaUncheckedCreateWithoutUserInputSchema,
  QuizTypeSchema,
} from '$/generated/prisma/zod';
import { z } from 'zod';

export { QuizIdeaSchema, QuizIdeaGenerationSchema, QuizTypeSchema };
export const CreateQuizIdeaRequestSchema =
  QuizIdeaUncheckedCreateWithoutUserInputSchema;

export const UpdateQuizIdeaRequestSchema = QuizIdeaSchema.partial().omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
  generationId: true,
});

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

// AI-generated quiz idea schemas
export const AIGeneratedQuizIdeaSchema = z.object({
  title: z
    .string()
    .describe('Compelling, benefit-focused quiz title (40-60 characters)'),
  shortDescription: z
    .string()
    .describe(
      'Clear value proposition explaining what users will learn (1 sentence max)'
    ),
  whatIsThis: z
    .string()
    .describe(
      "Comprehensive description of what this quiz does and who it's for (3-5 sentences)"
    ),
  whyThisQuiz: z
    .string()
    .describe(
      'Detailed explanation of why this quiz aligns with campaign goals and business value (3-5 sentences)'
    ),
  archetype: z
    .nativeEnum(QuizArchetype)
    .describe('Quiz archetype from predefined options'),
  subtype: z
    .nativeEnum(QuizSubtype)
    .describe('Quiz subtype from predefined options'),
  quizType: z
    .nativeEnum(QuizType)
    .describe(
      'Whether this quiz uses static predefined results or dynamic AI-generated results'
    ),
  recommendedScore: z
    .number()
    .min(0)
    .max(1)
    .describe(
      'Quality score (0-1) based on relevance, uniqueness, and lead potential. 0 means this idea will be totally ineffective in lead generation and addressing the campaign goal. 1 means this idea will be highly optimal in lead generation and addressing the campaign goal.'
    ),
});

// Response schema for 6 quiz ideas
export const QuizIdeasResponseSchema = z.object({
  ideas: z
    .array(AIGeneratedQuizIdeaSchema)
    .length(6)
    .describe('Exactly 6 diverse quiz ideas'),
});

export type AIGeneratedQuizIdea = z.infer<typeof AIGeneratedQuizIdeaSchema>;
