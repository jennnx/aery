import { QuizArchetype, QuizSubtype } from '$/generated/prisma/client';
import type { Logger } from 'pino';
import type { GenerateQuizIdeasRequest, QuizIdea } from './quiz-idea.schemas';

export class AIQuizIdeaService {
  constructor(private logger: Logger) {}

  async generateIdeas(
    userId: string,
    data: GenerateQuizIdeasRequest
  ): Promise<
    Omit<QuizIdea, 'id' | 'createdAt' | 'updatedAt' | 'generationId'>[]
  > {
    this.logger.info(
      { userId, data },
      'AIQuizIdeaService.generateIdeas called'
    );

    // Return mock quiz ideas with realistic data (NO database calls)
    const mockIdeas = [
      {
        title: 'Which Marketing Strategy Best Fits Your Business?',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PLAN_SERVICE_MATCHER,
        justification:
          'This quiz helps potential customers understand which of your marketing services would work best for their specific business needs and budget.',
        targetAudience:
          'Small to medium business owners looking to improve their marketing but unsure where to start',
        recommendedScore: 0.95,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Is Your Business Ready for Digital Transformation?',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.READINESS_ASSESSMENT,
        justification:
          'Qualifies leads by assessing their digital maturity level, helping you identify who needs your services most urgently.',
        targetAudience:
          'Traditional businesses considering modernization of their operations',
        recommendedScore: 0.88,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'What Type of Entrepreneur Are You?',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
        subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
        justification:
          'A viral-friendly quiz that builds brand awareness while segmenting your audience by entrepreneurial style.',
        targetAudience:
          'Aspiring and current entrepreneurs in your target market',
        recommendedScore: 0.82,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Calculate Your Marketing ROI Potential',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.CALCULATOR_FORECASTER,
        justification:
          'Provides immediate value by showing prospects the potential return on investment from improving their marketing.',
        targetAudience:
          'Data-driven business owners who make decisions based on numbers',
        recommendedScore: 0.79,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Find Your Perfect Service Package',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PRODUCT_RECOMMENDER,
        justification:
          'Guides visitors through your service offerings to find the perfect match for their needs and budget.',
        targetAudience:
          'Prospects who are interested but overwhelmed by your service options',
        recommendedScore: 0.75,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'How Does Your Marketing Stack Up Against Competitors?',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.COMPETITIVE_BENCHMARK,
        justification:
          'Creates urgency by showing prospects how they compare to industry standards and competitors.',
        targetAudience:
          'Competitive business owners who want to outperform their peers',
        recommendedScore: 0.72,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
    ];

    return mockIdeas;
  }
}
