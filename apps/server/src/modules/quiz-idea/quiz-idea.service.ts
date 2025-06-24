import type { PrismaClient } from '$/generated/prisma/client';
import type { Logger } from 'pino';
import { safe } from '$/core/safe';
import type {
  QuizIdea,
  QuizIdeaGeneration,
  GenerateQuizIdeasRequest,
} from './quiz-idea.schemas';

export class QuizIdeaService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {}

  async findAll(): Promise<QuizIdea[]> {
    this.logger.debug('Fetching all quiz-ideas');
    const [ok, result] = await safe(
      this.prisma.quizIdea.findMany({
        orderBy: { createdAt: 'desc' },
      })
    );
    if (!ok) {
      throw result;
    }
    return result;
  }

  async findById(id: string): Promise<QuizIdea | null> {
    this.logger.debug({ id }, 'Fetching quiz-idea by id');
    const [ok, result] = await safe(
      this.prisma.quizIdea.findUnique({
        where: { id },
      })
    );
    if (!ok) {
      throw result;
    }
    return result;
  }

  async createGeneration(
    userId: string,
    data: GenerateQuizIdeasRequest
  ): Promise<QuizIdeaGeneration> {
    this.logger.debug({ userId, data }, 'Creating quiz idea generation');
    const [ok, result] = await safe(
      this.prisma.quizIdeaGeneration.create({
        data: {
          campaignGoal: data.userGoal,
          businessProfileId: data.businessProfileId,
          userId,
        },
      })
    );
    if (!ok) {
      throw result;
    }
    return result;
  }

  async saveIdeas(
    generationId: string,
    ideas: Omit<QuizIdea, 'id' | 'createdAt' | 'updatedAt' | 'generationId'>[]
  ): Promise<QuizIdea[]> {
    this.logger.debug(
      { generationId, count: ideas.length },
      'Saving quiz ideas to database'
    );

    const savedIdeas: QuizIdea[] = [];
    for (const idea of ideas) {
      const [ok, result] = await safe(
        this.prisma.quizIdea.create({
          data: {
            ...idea,
            generationId,
          },
        })
      );
      if (!ok) {
        throw result;
      }
      savedIdeas.push(result);
    }

    this.logger.info(
      { generationId, count: savedIdeas.length },
      'Quiz ideas saved'
    );
    return savedIdeas;
  }

  async findGenerations(userId: string) {
    this.logger.debug({ userId }, 'Fetching quiz idea generations');
    const [ok, result] = await safe(
      this.prisma.quizIdeaGeneration.findMany({
        where: { userId },
        include: {
          quizIdeas: true,
          businessProfile: {
            select: { name: true },
          },
        },
        orderBy: { generatedAt: 'desc' },
      })
    );
    if (!ok) {
      throw result;
    }
    return result;
  }

  async findGenerationById(id: string): Promise<QuizIdeaGeneration | null> {
    this.logger.debug({ id }, 'Fetching quiz idea generation by id');
    const [ok, result] = await safe(
      this.prisma.quizIdeaGeneration.findUnique({
        where: { id },
        include: {
          quizIdeas: true,
          businessProfile: {
            select: { name: true },
          },
        },
      })
    );
    if (!ok) {
      throw result;
    }
    return result;
  }

  async update(
    id: string,
    data: Partial<Omit<QuizIdea, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<QuizIdea | null> {
    this.logger.debug({ id, data }, 'Updating quiz-idea');
    const [ok, result] = await safe(
      this.prisma.quizIdea.update({
        where: { id },
        data,
      })
    );
    if (!ok) {
      throw result;
    }
    return result;
  }

  async delete(id: string): Promise<void> {
    this.logger.debug({ id }, 'Deleting quiz-idea');
    const [ok, result] = await safe(
      this.prisma.quizIdea.delete({
        where: { id },
      })
    );
    if (!ok) {
      throw result;
    }
  }
}
