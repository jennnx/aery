import type { LLMs } from '$/core/services/llms';
import { safe } from '$/core/infrastructure/safe';
import type { PrismaClient } from '$/generated/prisma/client';
import { generateObject } from 'ai';
import type { Logger } from 'pino';
import {
  createDefaultCampaignGoal,
  createQuizIdeationPrompt,
  formatBusinessContext,
} from './ai-quiz-idea.prompts';
import {
  type AIGeneratedQuizIdea,
  type GenerateQuizIdeasRequest,
  type QuizIdea,
  type QuizIdeaGenerationWithIdeas,
  QuizIdeasResponseSchema,
} from './quiz-idea.schemas';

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

    const generatedIdeas = await this.generateIdeasWithAI(userId, data);

    // Save everything in a transaction
    const result = await this.prisma.$transaction(async tx => {
      // Parent generation to hold all ideas
      const generation = await tx.quizIdeaGeneration.create({
        data: {
          campaignGoal: data.userGoal || null,
          businessProfileId: data.businessProfileId,
          userId,
        },
      });

      const savedIdeas = await Promise.all(
        generatedIdeas.map(idea =>
          tx.quizIdea.create({
            data: {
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
      : createDefaultCampaignGoal();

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
