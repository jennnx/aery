import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '$/generated/prisma/client';
import type { Logger } from 'pino';
import type {
  GenerateQuizIdeasRequest,
  QuizIdea,
  QuizIdeaGeneration,
} from './quiz-idea.schemas';
import { QuizArchetype, QuizSubtype } from '$/generated/prisma/client';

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
    campaignGoal: 'Capture bottom-of-funnel leads for upcoming climbing gear sale',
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
      userGoal: 'Capture bottom-of-funnel leads for upcoming climbing gear sale',
      archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
      subtype: QuizSubtype.PRODUCT_RECOMMENDER,
      justification:
        'This quiz helps new climbers understand exactly what gear they need to start top-rope climbing, preventing common mistakes and ensuring safety while showcasing your gear selection.',
      targetAudience:
        'Beginning climbers who want to purchase their first climbing gear but feel overwhelmed by options',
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
      userGoal: 'Capture bottom-of-funnel leads for upcoming climbing gear sale',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.READINESS_ASSESSMENT,
      justification:
        'Assesses climbing skills, mental preparedness, and safety knowledge to determine if someone is ready to progress from top-rope to lead climbing, promoting your lead climbing courses.',
      targetAudience:
        'Intermediate climbers considering the transition from top-rope to lead climbing',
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
      userGoal: 'Capture bottom-of-funnel leads for upcoming climbing gear sale',
      archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
      subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
      justification:
        'A fun, shareable quiz that categorizes climbers by their preferred style (boulderer, sport climber, trad climber, etc.), building community engagement and helping match people to appropriate classes.',
      targetAudience:
        'All climbers who want to better understand their climbing identity and connect with like-minded community members',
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
      userGoal: 'Capture bottom-of-funnel leads for upcoming climbing gear sale',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.CALCULATOR_FORECASTER,
      justification:
        'Helps potential climbers budget for their first year of climbing by calculating gear, membership, and class costs based on their goals and climbing frequency.',
      targetAudience:
        'People considering taking up climbing who want to understand the financial commitment',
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
      userGoal: 'Capture bottom-of-funnel leads for upcoming climbing gear sale',
      archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
      subtype: QuizSubtype.PLAN_SERVICE_MATCHER,
      justification:
        'Matches climbers to the most appropriate class based on their experience level, goals, and schedule preferences, increasing class enrollment and student satisfaction.',
      targetAudience:
        'New and intermediate climbers looking to improve their skills through structured instruction',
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
      userGoal: 'Capture bottom-of-funnel leads for upcoming climbing gear sale',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.COMPETITIVE_BENCHMARK,
      justification:
        'Evaluates climbing safety practices against industry standards, highlighting areas for improvement and promoting your safety courses and gear.',
      targetAudience:
        'Experienced climbers who want to ensure they\'re following best safety practices',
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
    userGoal?: string
  ): QuizIdea[] {
    const baseIdeas = [
      {
        title: '5 Essential Purchases Before Starting Top-Roping',
        userGoal: userGoal ?? null,
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PRODUCT_RECOMMENDER,
        justification:
          'This quiz helps new climbers understand exactly what gear they need to start top-rope climbing, preventing common mistakes and ensuring safety while showcasing your gear selection.',
        targetAudience:
          'Beginning climbers who want to purchase their first climbing gear but feel overwhelmed by options',
        recommendedScore: 0.95,
      },
      {
        title: 'Are You Ready to Lead Climb?',
        userGoal: userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.READINESS_ASSESSMENT,
        justification:
          'Assesses climbing skills, mental preparedness, and safety knowledge to determine if someone is ready to progress from top-rope to lead climbing, promoting your lead climbing courses.',
        targetAudience:
          'Intermediate climbers considering the transition from top-rope to lead climbing',
        recommendedScore: 0.92,
      },
      {
        title: 'What Type of Climber Are You?',
        userGoal: userGoal ?? null,
        archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
        subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
        justification:
          'A fun, shareable quiz that categorizes climbers by their preferred style (boulderer, sport climber, trad climber, etc.), building community engagement and helping match people to appropriate classes.',
        targetAudience:
          'All climbers who want to better understand their climbing identity and connect with like-minded community members',
        recommendedScore: 0.88,
      },
      {
        title: 'Calculate Your First Year Climbing Costs',
        userGoal: userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.CALCULATOR_FORECASTER,
        justification:
          'Helps potential climbers budget for their first year of climbing by calculating gear, membership, and class costs based on their goals and climbing frequency.',
        targetAudience:
          'People considering taking up climbing who want to understand the financial commitment',
        recommendedScore: 0.85,
      },
      {
        title: 'Find Your Perfect Climbing Class',
        userGoal: userGoal ?? null,
        archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
        subtype: QuizSubtype.PLAN_SERVICE_MATCHER,
        justification:
          'Matches climbers to the most appropriate class based on their experience level, goals, and schedule preferences, increasing class enrollment and student satisfaction.',
        targetAudience:
          'New and intermediate climbers looking to improve their skills through structured instruction',
        recommendedScore: 0.83,
      },
      {
        title: 'How Safe is Your Climbing Practice?',
        userGoal: userGoal ?? null,
        archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
        subtype: QuizSubtype.COMPETITIVE_BENCHMARK,
        justification:
          'Evaluates climbing safety practices against industry standards, highlighting areas for improvement and promoting your safety courses and gear.',
        targetAudience:
          'Experienced climbers who want to ensure they\'re following best safety practices',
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
    return mockQuizIdeas.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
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
    return generations.sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime());
  }

  async findGenerationById(id: string): Promise<QuizIdeaGeneration | null> {
    this.logger.debug({ id }, 'Fetching quiz idea generation by id (mock)');
    initializeMockData();
    const generation = mockGenerations.find(g => g.id === id);
    return generation as QuizIdeaGeneration || null;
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
    mockGenerations.forEach(generation => {
      generation.quizIdeas = generation.quizIdeas.filter(idea => idea.id !== id);
    });
  }
}
