import { NotFoundError } from '$/core/infrastructure/errors';
import type { Logger } from '$/core/infrastructure/logger';
import {
  CaptureWhen,
  DeliveryMethod,
  type PrismaClient,
  QuizStatus,
  type User,
} from '$/generated/prisma/client';
import type { QuizSettings, UpdateQuizRequest } from './quiz.schemas';

export class QuizService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger,
    private user: User,
    private activeBusinessProfileId: string
  ) {}

  async list() {
    this.logger.debug(
      { activeBusinessProfileId: this.activeBusinessProfileId },
      'Fetching all quizzes'
    );
    const quizzes = await this.prisma.quiz.findMany({
      where: {
        businessProfileId: this.activeBusinessProfileId,
        userId: this.user.id,
      },
      orderBy: { createdAt: 'desc' },
    });

    return quizzes;
  }

  async findById(id: string) {
    this.logger.debug(
      { activeBusinessProfileId: this.activeBusinessProfileId },
      'Fetching quiz by id'
    );
    const quiz = await this.prisma.quiz.findUnique({
      where: {
        id,
        userId: this.user.id,
        businessProfileId: this.activeBusinessProfileId,
      },
    });

    if (!quiz) {
      throw new NotFoundError('Quiz');
    }

    return quiz;
  }

  async create(quizIdeaId: string) {
    this.logger.debug(
      { quizIdeaId, activeBusinessProfileId: this.activeBusinessProfileId },
      'Creating quiz from quiz idea'
    );

    const quizIdea = await this.prisma.quizIdea.findUnique({
      where: {
        id: quizIdeaId,
        businessProfileId: this.activeBusinessProfileId,
        userId: this.user.id,
      },
    });

    if (!quizIdea) {
      throw new NotFoundError('Quiz Idea not found');
    }

    // TODO: move this to a helper function and make more robust/add customizability
    const baseSlug = quizIdea.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const slug = `${baseSlug}-${randomSuffix}`;

    const result = await this.prisma.quiz.create({
      data: {
        title: quizIdea.title,
        slug,
        status: QuizStatus.DRAFT,
        questions: [],
        resultType: quizIdea.quizType,
        deliveryMethod: DeliveryMethod.EMAIL_GATE,
        captureFields: ['EMAIL'],
        captureRequired: ['EMAIL'],
        captureWhen: CaptureWhen.BEFORE_RESULTS,
        userId: this.user.id,
        businessProfileId: this.activeBusinessProfileId,
        quizIdeaId,
      },
    });

    return result.id;
  }

  async update(id: string, data: UpdateQuizRequest) {
    const quiz = await this.findById(id);
    if (!quiz) {
      throw new NotFoundError('Quiz');
    }

    return this.prisma.quiz.update({
      where: {
        id,
        userId: this.user.id,
        businessProfileId: this.activeBusinessProfileId,
      },
      data: {
        ...data,
        questions: data.questions ?? [],
      },
    });
  }

  async isSettingsComplete(quiz: QuizSettings) {
    return Boolean(
      quiz.title?.trim() &&
        quiz.campaignObjective?.trim() &&
        quiz.targetAudience?.trim() &&
        quiz.quizObjective?.trim()
    );
  }
}
