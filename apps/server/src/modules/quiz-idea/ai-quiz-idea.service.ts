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

    // Return mock quiz ideas with realistic Portland Rock Gym data (NO database calls)
    const mockIdeas = [
      {
        title: '5 Essential Purchases Before Starting Top-Roping',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PRODUCT_RECOMMENDER,
        justification:
          'This quiz helps new climbers understand exactly what gear they need to start top-rope climbing, preventing common mistakes and ensuring safety while showcasing your gear selection.',
        targetAudience:
          'Beginning climbers who want to purchase their first climbing gear but feel overwhelmed by options',
        recommendedScore: 0.95,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Are You Ready to Lead Climb?',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.READINESS_ASSESSMENT,
        justification:
          'Assesses climbing skills, mental preparedness, and safety knowledge to determine if someone is ready to progress from top-rope to lead climbing, promoting your lead climbing courses.',
        targetAudience:
          'Intermediate climbers considering the transition from top-rope to lead climbing',
        recommendedScore: 0.92,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'What Type of Climber Are You?',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
        subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
        justification:
          'A fun, shareable quiz that categorizes climbers by their preferred style (boulderer, sport climber, trad climber, etc.), building community engagement and helping match people to appropriate classes.',
        targetAudience:
          'All climbers who want to better understand their climbing identity and connect with like-minded community members',
        recommendedScore: 0.88,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Calculate Your First Year Climbing Costs',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.CALCULATOR_FORECASTER,
        justification:
          'Helps potential climbers budget for their first year of climbing by calculating gear, membership, and class costs based on their goals and climbing frequency.',
        targetAudience:
          'People considering taking up climbing who want to understand the financial commitment',
        recommendedScore: 0.85,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Find Your Perfect Climbing Class',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PLAN_SERVICE_MATCHER,
        justification:
          'Matches climbers to the most appropriate class based on their experience level, goals, and schedule preferences, increasing class enrollment and student satisfaction.',
        targetAudience:
          'New and intermediate climbers looking to improve their skills through structured instruction',
        recommendedScore: 0.83,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'How Safe is Your Climbing Practice?',
        userGoal: data.userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.COMPETITIVE_BENCHMARK,
        justification:
          'Evaluates climbing safety practices against industry standards, highlighting areas for improvement and promoting your safety courses and gear.',
        targetAudience:
          'Experienced climbers who want to ensure they\'re following best safety practices',
        recommendedScore: 0.79,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
    ];

    return mockIdeas;
  }
}
