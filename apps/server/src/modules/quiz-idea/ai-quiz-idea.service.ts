import { QuizArchetype, QuizSubtype } from '$/generated/prisma/client';
import type { PrismaClient } from '$/generated/prisma/client';
import type { Logger } from 'pino';
import type { GenerateQuizIdeasRequest, QuizIdea, QuizIdeaGeneration } from './quiz-idea.schemas';
import { randomUUID } from 'node:crypto';

export class AIQuizIdeaService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {}

  async generateIdeas(
    userId: string,
    data: GenerateQuizIdeasRequest
  ): Promise<QuizIdeaGeneration> {
    this.logger.info(
      { userId, data },
      'AIQuizIdeaService.generateIdeas called'
    );

    // Generate ideas using AI (currently mocked)
    const generatedIdeas = await this.generateIdeasWithAI(userId, data);

    // Save everything in a transaction
    const result = await this.prisma.$transaction(async (tx) => {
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
        generatedIdeas.map((idea) =>
          tx.quizIdea.create({
            data: {
              id: randomUUID(),
              ...idea,
              generationId: generation.id,
            },
          })
        )
      );

      // Return generation with ideas
      return {
        ...generation,
        quizIdeas: savedIdeas,
      } as QuizIdeaGeneration;
    });

    this.logger.info(
      { generationId: result.id, ideaCount: result.quizIdeas.length },
      'Quiz ideas generated and saved successfully'
    );

    return result;
  }

  /**
   * Internal method that handles the actual AI generation logic.
   * Currently mocked but will be replaced with real AI API calls.
   */
  private async generateIdeasWithAI(
    userId: string,
    data: GenerateQuizIdeasRequest
  ): Promise<
    Omit<QuizIdea, 'id' | 'createdAt' | 'updatedAt' | 'generationId'>[]
  > {
    this.logger.debug(
      { userId, data },
      'Generating ideas with AI (mocked)'
    );

    // TODO: Replace with actual AI API call
    // For now, return mock quiz ideas with realistic Portland Rock Gym data
    const mockIdeas = [
      {
        title: '5 Essential Purchases Before Starting Top-Roping',
        shortDescription: 'Get personalized gear recommendations based on your climbing goals and budget',
        whatIsThis: 'This quiz guides new climbers through selecting their first climbing gear with personalized recommendations based on their experience level, budget, and climbing goals. Quiz takers receive a customized shopping list with specific product recommendations from your inventory. Perfect for beginning climbers who want to purchase their first climbing gear but feel overwhelmed by options.',
        whyThisQuiz: 'This quiz directly addresses the most common question from new climbers while showcasing your gear selection and expertise. With a 95% match score, it aligns perfectly with your campaign goal to capture bottom-of-funnel leads during your climbing gear sale. The product recommender format drives immediate purchasing decisions.',
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PRODUCT_RECOMMENDER,
        recommendedScore: 0.95,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Are You Ready to Lead Climb?',
        shortDescription: 'Assess your skills and get a personalized training plan',
        whatIsThis: 'A comprehensive assessment that evaluates climbing skills, mental preparedness, and safety knowledge to determine readiness for lead climbing. Quiz takers receive a detailed readiness report with specific areas to improve and a customized training plan. Designed for intermediate climbers considering the transition from top-rope to lead climbing.',
        whyThisQuiz: 'Lead climbing gear represents a significant purchase opportunity, and this quiz identifies climbers ready to make that investment. The 92% match score reflects strong alignment with your sales goals while providing genuine value through safety assessment. This positions your gym as the trusted authority for climbing progression.',
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.READINESS_ASSESSMENT,
        recommendedScore: 0.92,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'What Type of Climber Are You?',
        shortDescription: 'Discover your climbing personality and get matched with the perfect gear',
        whatIsThis: 'A fun personality quiz that categorizes climbers into distinct types (boulderer, sport climber, trad climber, alpine enthusiast) based on their preferences and climbing philosophy. Results include a detailed personality profile, gear recommendations specific to their climbing style, and suggested classes or workshops. Appeals to all climbers wanting to understand their climbing identity.',
        whyThisQuiz: 'Personality quizzes have exceptional viral potential, expanding your reach beyond immediate buyers. The 88% match score balances broad appeal with sales effectiveness - each climbing type links to specific gear categories in your sale. This creates a fun entry point that still drives purchasing decisions.',
        archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
        subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
        recommendedScore: 0.88,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Calculate Your First Year Climbing Costs',
        shortDescription: 'Get a personalized budget breakdown for your climbing journey',
        whatIsThis: 'An interactive calculator that creates a personalized first-year climbing budget based on climbing frequency, preferred styles, and goals. Users receive a detailed cost breakdown covering gear purchases, gym memberships, classes, and optional expenses like outdoor trips. Ideal for people considering taking up climbing who want to understand the financial commitment.',
        whyThisQuiz: 'Price transparency builds trust and helps qualify leads by budget. The 85% match score reflects strong conversion potential - users who complete this calculator are seriously considering climbing and can afford your gear. It positions your gym as helpful and honest while identifying price-conscious vs. premium buyers.',
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.CALCULATOR_FORECASTER,
        recommendedScore: 0.85,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'Find Your Perfect Climbing Class',
        shortDescription: 'Match with classes that fit your schedule, skill level, and goals',
        whatIsThis: 'A smart matching tool that recommends the ideal climbing classes based on current skill level, specific goals, schedule availability, and learning preferences. Users receive a personalized class schedule with direct enrollment links and gear requirements for each recommended class. Designed for new and intermediate climbers seeking structured skill improvement.',
        whyThisQuiz: 'Class enrollments often lead to gear purchases, making this an indirect path to sales. The 83% match score acknowledges this is a softer sales approach but valuable for long-term customer development. Students who find the right class become loyal customers who trust your gear recommendations.',
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PLAN_SERVICE_MATCHER,
        recommendedScore: 0.83,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
      {
        title: 'How Safe is Your Climbing Practice?',
        shortDescription: 'Benchmark your safety habits against industry best practices',
        whatIsThis: 'A comprehensive safety audit that evaluates climbing practices against industry standards and accident data. Users receive a detailed safety score with specific recommendations for improvement, including gear upgrades and technique refinements. Targets experienced climbers who want validation or improvement of their safety practices.',
        whyThisQuiz: 'Safety concerns drive many gear upgrades and replacements. The 79% match score reflects moderate sales alignment - while not directly sales-focused, identifying safety gaps naturally leads to gear purchases. This positions your gym as the safety authority while creating urgency around equipment updates.',
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.COMPETITIVE_BENCHMARK,
        recommendedScore: 0.79,
        businessProfileId: data.businessProfileId,
        userId,
        isArchived: false,
      },
    ];

    return mockIdeas;
  }
}