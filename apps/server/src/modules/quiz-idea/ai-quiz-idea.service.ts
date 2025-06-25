import { randomUUID } from 'node:crypto';
import type { LLMs } from '$/core/llms';
import { safe } from '$/core/safe';
import {
  QuizArchetype,
  QuizSubtype,
  QuizType,
} from '$/generated/prisma/client';
import type { PrismaClient } from '$/generated/prisma/client';
import { generateObject } from 'ai';
import type { Logger } from 'pino';
import { z } from 'zod';
import {
  createDefaultCampaignGoal,
  createQuizIdeationPrompt,
  formatBusinessContext,
} from './ai-quiz-idea.prompts';
import type {
  GenerateQuizIdeasRequest,
  QuizIdea,
  QuizIdeaGenerationWithIdeas,
} from './quiz-idea.schemas';

// Schema for AI-generated quiz idea
const AIGeneratedQuizIdeaSchema = z.object({
  title: z
    .string()
    .describe('Compelling, benefit-focused quiz title (40-60 characters)'),
  shortDescription: z
    .string()
    .describe(
      'Clear value proposition explaining what users will learn (100-150 characters)'
    ),
  whatIsThis: z
    .string()
    .describe(
      "Comprehensive description of what this quiz does and who it's for"
    ),
  whyThisQuiz: z
    .string()
    .describe(
      'Detailed explanation of why this quiz aligns with campaign goals and business value'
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
      'Quality score (0-1) based on relevance, uniqueness, and lead potential'
    ),
});

// Response schema for 6 quiz ideas
const QuizIdeasResponseSchema = z.object({
  ideas: z
    .array(AIGeneratedQuizIdeaSchema)
    .length(6)
    .describe('Exactly 6 diverse quiz ideas'),
});

type AIGeneratedQuizIdea = z.infer<typeof AIGeneratedQuizIdeaSchema>;

export class AIQuizIdeaService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger,
    private llms: LLMs
  ) {}

  async generateIdeas(
    userId: string,
    data: GenerateQuizIdeasRequest
  ): Promise<QuizIdeaGenerationWithIdeas> {
    this.logger.info(
      { userId, data },
      'AIQuizIdeaService.generateIdeas called'
    );

    // Generate ideas using AI (currently mocked)
    const generatedIdeas = await this.generateIdeasWithAI(userId, data);

    // Save everything in a transaction
    const result = await this.prisma.$transaction(async tx => {
      // Create generation record
      const generation = await tx.quizIdeaGeneration.create({
        data: {
          campaignGoal: data.userGoal || null,
          businessProfileId: data.businessProfileId,
          userId,
        },
      });

      // Save all ideas
      const savedIdeas = await Promise.all(
        generatedIdeas.map(idea =>
          tx.quizIdea.create({
            data: {
              id: randomUUID(),
              ...idea,
              generationId: generation.id,
            },
          })
        )
      );

      // Return generation with ideas - properly structured
      return {
        id: generation.id,
        campaignGoal: generation.campaignGoal,
        generatedAt: generation.generatedAt,
        businessProfileId: generation.businessProfileId,
        userId: generation.userId,
        quizIdeas: savedIdeas,
      };
    });

    this.logger.info(
      { generationId: result.id, ideaCount: result.quizIdeas.length },
      'Quiz ideas generated and saved successfully'
    );

    return result;
  }

  /**
   * Internal method that handles the actual AI generation logic.
   * Uses Claude AI with structured output to generate 6 diverse quiz ideas
   * based on business profile data and campaign goals.
   */
  private async generateIdeasWithAI(
    userId: string,
    data: GenerateQuizIdeasRequest
  ): Promise<
    Omit<QuizIdea, 'id' | 'createdAt' | 'updatedAt' | 'generationId'>[]
  > {
    this.logger.debug(
      { userId, businessProfileId: data.businessProfileId },
      'Generating quiz ideas with AI'
    );

    // Get business profile data to contextualize the AI generation
    const businessProfile = await this.prisma.businessProfile.findUnique({
      where: { id: data.businessProfileId },
      select: {
        name: true,
        category: true,
        businessOverview: true,
        idealCustomerProfile: true,
        productAndPricingSummary: true,
        brandVoiceTone: true,
        websiteUrl: true,
      },
    });

    if (!businessProfile) {
      throw new Error(`Business profile ${data.businessProfileId} not found`);
    }

    // Format business context using helper function
    const businessDetails = formatBusinessContext(businessProfile);

    // Create enhanced campaign goal using 2025 best practices
    const campaignGoal = data.userGoal
      ? data.userGoal
      : createDefaultCampaignGoal(businessDetails);

    // Create the prompt using our mega-prompt strategy
    const prompt = createQuizIdeationPrompt(campaignGoal, businessDetails);

    this.logger.debug(
      {
        businessProfileId: data.businessProfileId,
        promptLength: prompt.length,
        hasBusinessOverview: !!businessProfile.businessOverview,
        hasIdealCustomerProfile: !!businessProfile.idealCustomerProfile?.length,
      },
      'Generated quiz ideation prompt'
    );

    // Use AI SDK with structured output for guaranteed schema compliance
    const [ok, result] = await safe(
      generateObject({
        model: this.llms.claude['claude-4-sonnet'], // Use high-quality model for creative ideation
        schema: QuizIdeasResponseSchema,
        prompt,
        temperature: 0.8, // Higher temperature for creativity while maintaining structure
      })
    );

    if (!ok) {
      this.logger.error(
        {
          businessProfileId: data.businessProfileId,
          error: result.message,
        },
        'Failed to generate quiz ideas with AI'
      );
      throw result;
    }

    // Transform AI-generated ideas to match our database schema
    const transformedIdeas = result.object.ideas.map(
      (idea: AIGeneratedQuizIdea) => ({
        title: idea.title,
        shortDescription: idea.shortDescription,
        whatIsThis: idea.whatIsThis,
        whyThisQuiz: idea.whyThisQuiz,
        archetype: idea.archetype,
        subtype: idea.subtype,
        quizType: idea.quizType,
        recommendedScore: idea.recommendedScore,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      })
    );

    this.logger.debug(
      {
        businessProfileId: data.businessProfileId,
        generatedCount: transformedIdeas.length,
        averageScore:
          transformedIdeas.reduce(
            (sum, idea) => sum + (idea.recommendedScore || 0),
            0
          ) / transformedIdeas.length,
        archetypes: [...new Set(transformedIdeas.map(idea => idea.archetype))],
        subtypes: [...new Set(transformedIdeas.map(idea => idea.subtype))],
      },
      'Successfully generated quiz ideas with AI'
    );

    return transformedIdeas;
  }
}
