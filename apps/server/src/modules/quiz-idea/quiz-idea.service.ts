import type { PrismaClient, User } from '$/generated/prisma/client';
import type { Logger } from 'pino';
import type {
  QuizIdea,
  QuizIdeaGenerationWithIdeas,
} from './quiz-idea.schemas';

export class QuizIdeaService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger,
    private user: User,
    private activeBusinessProfileId: string
  ) {}

  async findAll(): Promise<QuizIdea[]> {
    this.logger.debug(
      { activeBusinessProfileId: this.activeBusinessProfileId },
      'Fetching all quiz-ideas'
    );
    return this.prisma.quizIdea.findMany({
      where: {
        generation: {
          businessProfileId: this.activeBusinessProfileId,
        },
      },
    });
  }

  async findById(id: string): Promise<QuizIdea | null> {
    this.logger.debug({ id }, 'Fetching quiz-idea by id');
    return this.prisma.quizIdea.findUnique({
      where: {
        id,
        businessProfileId: this.activeBusinessProfileId,
      },
    });
  }

  async findGenerations(userId: string) {
    this.logger.debug({ userId }, 'Fetching quiz idea generations');
    return this.prisma.quizIdeaGeneration.findMany({
      where: {
        businessProfileId: this.activeBusinessProfileId,
        userId,
      },
      include: {
        quizIdeas: true,
      },
    });
  }

  async findGenerationById(
    id: string
  ): Promise<QuizIdeaGenerationWithIdeas | null> {
    this.logger.debug({ id }, 'Fetching quiz idea generation by id');
    const generation = await this.prisma.quizIdeaGeneration.findUnique({
      where: {
        id,
        businessProfileId: this.activeBusinessProfileId,
        userId: this.user.id,
      },
      include: {
        quizIdeas: {
          orderBy: {
            recommendedScore: 'desc',
          },
        },
      },
    });
    if (!generation) return null;

    return {
      id: generation.id,
      campaignGoal: generation.campaignGoal,
      generatedAt: generation.generatedAt,
      businessProfileId: generation.businessProfileId,
      userId: generation.userId,
      quizIdeas: generation.quizIdeas,
    };
  }

  async delete(id: string): Promise<boolean> {
    this.logger.debug({ id }, 'Deleting quiz-idea');
    await this.prisma.quizIdea.delete({
      where: {
        id,
        businessProfileId: this.activeBusinessProfileId,
        userId: this.user.id,
      },
    });
    return true;
  }
}
