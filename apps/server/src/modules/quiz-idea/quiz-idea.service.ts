import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '$/generated/prisma/client';
import {
  QuizArchetype,
  QuizSubtype,
  QuizType,
} from '$/generated/prisma/client';
import type { Logger } from 'pino';
import type {
  GenerateQuizIdeasRequest,
  QuizIdea,
  QuizIdeaGeneration,
  QuizIdeaGenerationWithIdeas,
} from './quiz-idea.schemas';

// In-memory mock data store
interface MockGeneration {
  id: string;
  campaignGoal: string | null;
  generatedAt: Date;
  businessProfileId: string;
  userId: string;
  quizIdeas: QuizIdea[];
  businessProfile?: { name: string };
}

const mockGenerations: MockGeneration[] = [];
const mockQuizIdeas: QuizIdea[] = [];

// Initialize with sample data
let isInitialized = false;

function initializeMockData() {
  if (isInitialized) return;
  isInitialized = true;

  const sampleGeneration: MockGeneration = {
    id: 'gen-1',
    campaignGoal:
      'Capture bottom-of-funnel leads for upcoming climbing gear sale',
    generatedAt: new Date(),
    businessProfileId: 'profile-1',
    userId: 'user-1',
    quizIdeas: [],
    businessProfile: { name: 'Portland Rock Gym' },
  };

  const sampleIdeas = [
    {
      id: '1',
      title: '5 Essential Purchases Before Starting Top-Roping',
      shortDescription:
        'Get personalized gear recommendations based on your climbing goals and budget',
      whatIsThis:
        'This quiz guides new climbers through selecting their first climbing gear with personalized recommendations based on their experience level, budget, and climbing goals. Quiz takers receive a customized shopping list with specific product recommendations from your inventory. Perfect for beginning climbers who want to purchase their first climbing gear but feel overwhelmed by options.',
      whyThisQuiz:
        'This quiz directly addresses the most common question from new climbers while showcasing your gear selection and expertise. With a 95% match score, it aligns perfectly with your campaign goal to capture bottom-of-funnel leads during your climbing gear sale. The product recommender format drives immediate purchasing decisions.',
      archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
      subtype: QuizSubtype.PRODUCT_RECOMMENDER,
      quizType: QuizType.DYNAMIC,
      recommendedScore: 0.95,
      businessProfileId: 'profile-1',
      userId: 'user-1',
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      generationId: 'gen-1',
    },
    {
      id: '2',
      title: 'Are You Ready to Lead Climb?',
      shortDescription:
        'Assess your skills and get a personalized training plan',
      whatIsThis:
        'A comprehensive assessment that evaluates climbing skills, mental preparedness, and safety knowledge to determine readiness for lead climbing. Quiz takers receive a detailed readiness report with specific areas to improve and a customized training plan. Designed for intermediate climbers considering the transition from top-rope to lead climbing.',
      whyThisQuiz:
        'Lead climbing gear represents a significant purchase opportunity, and this quiz identifies climbers ready to make that investment. The 92% match score reflects strong alignment with your sales goals while providing genuine value through safety assessment. This positions your gym as the trusted authority for climbing progression.',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.READINESS_ASSESSMENT,
      quizType: QuizType.DYNAMIC,
      recommendedScore: 0.92,
      businessProfileId: 'profile-1',
      userId: 'user-1',
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      generationId: 'gen-1',
    },
    {
      id: '3',
      title: 'What Type of Climber Are You?',
      shortDescription:
        'Discover your climbing personality and get matched with the perfect gear',
      whatIsThis:
        'A fun personality quiz that categorizes climbers into distinct types (boulderer, sport climber, trad climber, alpine enthusiast) based on their preferences and climbing philosophy. Results include a detailed personality profile, gear recommendations specific to their climbing style, and suggested classes or workshops. Appeals to all climbers wanting to understand their climbing identity.',
      whyThisQuiz:
        'Personality quizzes have exceptional viral potential, expanding your reach beyond immediate buyers. The 88% match score balances broad appeal with sales effectiveness - each climbing type links to specific gear categories in your sale. This creates a fun entry point that still drives purchasing decisions.',
      archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
      subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
      quizType: QuizType.STATIC,
      recommendedScore: 0.88,
      businessProfileId: 'profile-1',
      userId: 'user-1',
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      generationId: 'gen-1',
    },
    {
      id: '4',
      title: 'Calculate Your First Year Climbing Costs',
      shortDescription:
        'Get a personalized budget breakdown for your climbing journey',
      whatIsThis:
        'An interactive calculator that creates a personalized first-year climbing budget based on climbing frequency, preferred styles, and goals. Users receive a detailed cost breakdown covering gear purchases, gym memberships, classes, and optional expenses like outdoor trips. Ideal for people considering taking up climbing who want to understand the financial commitment.',
      whyThisQuiz:
        'Price transparency builds trust and helps qualify leads by budget. The 85% match score reflects strong conversion potential - users who complete this calculator are seriously considering climbing and can afford your gear. It positions your gym as helpful and honest while identifying price-conscious vs. premium buyers.',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.CALCULATOR_FORECASTER,
      quizType: QuizType.STATIC,
      recommendedScore: 0.85,
      businessProfileId: 'profile-1',
      userId: 'user-1',
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      generationId: 'gen-1',
    },
    {
      id: '5',
      title: 'Find Your Perfect Climbing Class',
      shortDescription:
        'Match with classes that fit your schedule, skill level, and goals',
      whatIsThis:
        'A smart matching tool that recommends the ideal climbing classes based on current skill level, specific goals, schedule availability, and learning preferences. Users receive a personalized class schedule with direct enrollment links and gear requirements for each recommended class. Designed for new and intermediate climbers seeking structured skill improvement.',
      whyThisQuiz:
        'Class enrollments often lead to gear purchases, making this an indirect path to sales. The 83% match score acknowledges this is a softer sales approach but valuable for long-term customer development. Students who find the right class become loyal customers who trust your gear recommendations.',
      archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
      subtype: QuizSubtype.PLAN_SERVICE_MATCHER,
      quizType: QuizType.DYNAMIC,
      recommendedScore: 0.83,
      businessProfileId: 'profile-1',
      userId: 'user-1',
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      generationId: 'gen-1',
    },
    {
      id: '6',
      title: 'How Safe is Your Climbing Practice?',
      shortDescription:
        'Benchmark your safety habits against industry best practices',
      whatIsThis:
        'A comprehensive safety audit that evaluates climbing practices against industry standards and accident data. Users receive a detailed safety score with specific recommendations for improvement, including gear upgrades and technique refinements. Targets experienced climbers who want validation or improvement of their safety practices.',
      whyThisQuiz:
        'Safety concerns drive many gear upgrades and replacements. The 79% match score reflects moderate sales alignment - while not directly sales-focused, identifying safety gaps naturally leads to gear purchases. This positions your gym as the safety authority while creating urgency around equipment updates.',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.COMPETITIVE_BENCHMARK,
      quizType: QuizType.STATIC,
      recommendedScore: 0.79,
      businessProfileId: 'profile-1',
      userId: 'user-1',
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      generationId: 'gen-1',
    },
  ];

  sampleGeneration.quizIdeas = sampleIdeas;
  mockGenerations.push(sampleGeneration);
  mockQuizIdeas.push(...sampleIdeas);
}

export class QuizIdeaService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {}

  // Helper to create Portland Rock Gym mock ideas
  private createPortlandRockGymIdeas(
    businessProfileId: string,
    userId: string,
    generationId: string,
    _userGoal?: string
  ): QuizIdea[] {
    const baseIdeas = [
      {
        title: '5 Essential Purchases Before Starting Top-Roping',
        shortDescription:
          'Get personalized gear recommendations based on your climbing goals and budget',
        whatIsThis:
          'This quiz guides new climbers through selecting their first climbing gear with personalized recommendations based on their experience level, budget, and climbing goals. Quiz takers receive a customized shopping list with specific product recommendations from your inventory. Perfect for beginning climbers who want to purchase their first climbing gear but feel overwhelmed by options.',
        whyThisQuiz:
          'This quiz directly addresses the most common question from new climbers while showcasing your gear selection and expertise. With a 95% match score, it aligns perfectly with your campaign goal to capture bottom-of-funnel leads during your climbing gear sale. The product recommender format drives immediate purchasing decisions.',
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PRODUCT_RECOMMENDER,
        quizType: QuizType.DYNAMIC,
        recommendedScore: 0.95,
      },
      {
        title: 'Are You Ready to Lead Climb?',
        shortDescription:
          'Assess your skills and get a personalized training plan',
        whatIsThis:
          'A comprehensive assessment that evaluates climbing skills, mental preparedness, and safety knowledge to determine readiness for lead climbing. Quiz takers receive a detailed readiness report with specific areas to improve and a customized training plan. Designed for intermediate climbers considering the transition from top-rope to lead climbing.',
        whyThisQuiz:
          'Lead climbing gear represents a significant purchase opportunity, and this quiz identifies climbers ready to make that investment. The 92% match score reflects strong alignment with your sales goals while providing genuine value through safety assessment. This positions your gym as the trusted authority for climbing progression.',
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.READINESS_ASSESSMENT,
        quizType: QuizType.DYNAMIC,
        recommendedScore: 0.92,
      },
      {
        title: 'What Type of Climber Are You?',
        shortDescription:
          'Discover your climbing personality and get matched with the perfect gear',
        whatIsThis:
          'A fun personality quiz that categorizes climbers into distinct types (boulderer, sport climber, trad climber, alpine enthusiast) based on their preferences and climbing philosophy. Results include a detailed personality profile, gear recommendations specific to their climbing style, and suggested classes or workshops. Appeals to all climbers wanting to understand their climbing identity.',
        whyThisQuiz:
          'Personality quizzes have exceptional viral potential, expanding your reach beyond immediate buyers. The 88% match score balances broad appeal with sales effectiveness - each climbing type links to specific gear categories in your sale. This creates a fun entry point that still drives purchasing decisions.',
        archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
        subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
        quizType: QuizType.STATIC,
        recommendedScore: 0.88,
      },
      {
        title: 'Calculate Your First Year Climbing Costs',
        shortDescription:
          'Get a personalized budget breakdown for your climbing journey',
        whatIsThis:
          'An interactive calculator that creates a personalized first-year climbing budget based on climbing frequency, preferred styles, and goals. Users receive a detailed cost breakdown covering gear purchases, gym memberships, classes, and optional expenses like outdoor trips. Ideal for people considering taking up climbing who want to understand the financial commitment.',
        whyThisQuiz:
          'Price transparency builds trust and helps qualify leads by budget. The 85% match score reflects strong conversion potential - users who complete this calculator are seriously considering climbing and can afford your gear. It positions your gym as helpful and honest while identifying price-conscious vs. premium buyers.',
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.CALCULATOR_FORECASTER,
        quizType: QuizType.STATIC,
        recommendedScore: 0.85,
      },
      {
        title: 'Find Your Perfect Climbing Class',
        shortDescription:
          'Match with classes that fit your schedule, skill level, and goals',
        whatIsThis:
          'A smart matching tool that recommends the ideal climbing classes based on current skill level, specific goals, schedule availability, and learning preferences. Users receive a personalized class schedule with direct enrollment links and gear requirements for each recommended class. Designed for new and intermediate climbers seeking structured skill improvement.',
        whyThisQuiz:
          'Class enrollments often lead to gear purchases, making this an indirect path to sales. The 83% match score acknowledges this is a softer sales approach but valuable for long-term customer development. Students who find the right class become loyal customers who trust your gear recommendations.',
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PLAN_SERVICE_MATCHER,
        quizType: QuizType.DYNAMIC,
        recommendedScore: 0.83,
      },
      {
        title: 'How Safe is Your Climbing Practice?',
        shortDescription:
          'Benchmark your safety habits against industry best practices',
        whatIsThis:
          'A comprehensive safety audit that evaluates climbing practices against industry standards and accident data. Users receive a detailed safety score with specific recommendations for improvement, including gear upgrades and technique refinements. Targets experienced climbers who want validation or improvement of their safety practices.',
        whyThisQuiz:
          'Safety concerns drive many gear upgrades and replacements. The 79% match score reflects moderate sales alignment - while not directly sales-focused, identifying safety gaps naturally leads to gear purchases. This positions your gym as the safety authority while creating urgency around equipment updates.',
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.COMPETITIVE_BENCHMARK,
        quizType: QuizType.STATIC,
        recommendedScore: 0.79,
      },
    ];

    return baseIdeas.map(idea => ({
      id: randomUUID(),
      ...idea,
      businessProfileId,
      userId,
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      generationId,
    }));
  }

  async findAll(): Promise<QuizIdea[]> {
    this.logger.debug('Fetching all quiz-ideas (mock)');
    initializeMockData();
    // Return all quiz ideas from all generations
    return mockQuizIdeas.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async findById(id: string): Promise<QuizIdea | null> {
    this.logger.debug({ id }, 'Fetching quiz-idea by id (mock)');
    initializeMockData();
    return mockQuizIdeas.find(idea => idea.id === id) || null;
  }

  async createGeneration(
    userId: string,
    data: GenerateQuizIdeasRequest
  ): Promise<QuizIdeaGeneration> {
    this.logger.debug({ userId, data }, 'Creating quiz idea generation (mock)');

    const generation: MockGeneration = {
      id: randomUUID(),
      campaignGoal: data.userGoal || null,
      generatedAt: new Date(),
      businessProfileId: data.businessProfileId,
      userId,
      quizIdeas: [],
      businessProfile: { name: 'Portland Rock Gym' },
    };

    mockGenerations.push(generation);
    return generation as QuizIdeaGeneration;
  }

  async saveIdeas(
    generationId: string,
    ideas: Omit<QuizIdea, 'id' | 'createdAt' | 'updatedAt' | 'generationId'>[]
  ): Promise<QuizIdea[]> {
    this.logger.debug(
      { generationId, count: ideas.length },
      'Saving quiz ideas (mock)'
    );

    const savedIdeas: QuizIdea[] = ideas.map(idea => ({
      id: randomUUID(),
      ...idea,
      generationId,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    // Add to mock stores
    mockQuizIdeas.push(...savedIdeas);

    // Update the generation to include these ideas
    const generation = mockGenerations.find(g => g.id === generationId);
    if (generation) {
      generation.quizIdeas = savedIdeas;
    }

    this.logger.info(
      { generationId, count: savedIdeas.length },
      'Quiz ideas saved (mock)'
    );
    return savedIdeas;
  }

  async findGenerations(userId: string) {
    this.logger.debug({ userId }, 'Fetching quiz idea generations (mock)');
    initializeMockData();

    // For demo purposes, return sample generation for any user
    // In production, this would filter by actual userId
    const generations = mockGenerations.map(g => ({ ...g, userId }));
    return generations.sort(
      (a, b) => b.generatedAt.getTime() - a.generatedAt.getTime()
    );
  }

  async findGenerationById(
    id: string
  ): Promise<QuizIdeaGenerationWithIdeas | null> {
    this.logger.debug({ id }, 'Fetching quiz idea generation by id (mock)');
    initializeMockData();
    const generation = mockGenerations.find(g => g.id === id);
    if (!generation) return null;

    // Validate the structure matches our schema
    return {
      id: generation.id,
      campaignGoal: generation.campaignGoal,
      generatedAt: generation.generatedAt,
      businessProfileId: generation.businessProfileId,
      userId: generation.userId,
      quizIdeas: generation.quizIdeas,
    };
  }

  async update(
    id: string,
    data: Partial<Omit<QuizIdea, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<QuizIdea | null> {
    this.logger.debug({ id, data }, 'Updating quiz-idea (mock)');
    const ideaIndex = mockQuizIdeas.findIndex(idea => idea.id === id);
    if (ideaIndex === -1) return null;

    mockQuizIdeas[ideaIndex] = {
      ...mockQuizIdeas[ideaIndex],
      ...data,
      updatedAt: new Date(),
    };

    return mockQuizIdeas[ideaIndex];
  }

  async delete(id: string): Promise<void> {
    this.logger.debug({ id }, 'Deleting quiz-idea (mock)');
    const ideaIndex = mockQuizIdeas.findIndex(idea => idea.id === id);
    if (ideaIndex !== -1) {
      mockQuizIdeas.splice(ideaIndex, 1);
    }

    // Also remove from generations
    for (const generation of mockGenerations) {
      generation.quizIdeas = generation.quizIdeas.filter(
        idea => idea.id !== id
      );
    }
  }
}
