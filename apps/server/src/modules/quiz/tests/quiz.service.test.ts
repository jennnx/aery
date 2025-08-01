import {
  buildQuiz,
  buildQuizBundle,
  buildQuizzes,
} from '$/../test/factories/quiz.factory';
import { createTestUser } from '$/../test/factories/user.factory';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { NotFoundError } from '$/core/infrastructure/errors';
import type { User } from '$/generated/prisma/client';
import {
  CaptureWhen,
  DeliveryMethod,
  QuizStatus,
  ResultType,
} from '$/generated/prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatService } from '../chat.service';
import { QuizService } from '../quiz.service';

describe('QuizService', () => {
  let service: QuizService;
  let bindings: AppBindings;
  let user: User;
  let businessProfileId: string;
  let mockChatService: ChatService;

  beforeEach(() => {
    vi.clearAllMocks();
    bindings = createMockBindings({
      prisma: {
        quiz: {
          findMany: vi.fn(),
          findUnique: vi.fn(),
          create: vi.fn(),
          update: vi.fn(),
        },
        quizIdea: {
          findUnique: vi.fn(),
        },
        $transaction: vi.fn(),
      } as unknown as AppBindings['prisma'],
    });
    user = createTestUser();
    businessProfileId = 'business-profile-id';
    mockChatService = {
      addDeltaMessage: vi.fn().mockResolvedValue({}),
    } as unknown as ChatService;

    service = new QuizService(
      bindings.prisma,
      bindings.logger,
      user,
      businessProfileId,
      mockChatService
    );
  });

  describe('list', () => {
    it('should return empty array when no quizzes exist', async () => {
      vi.mocked(bindings.prisma.quiz.findMany).mockResolvedValue([]);

      const result = await service.list();

      expect(result).toEqual([]);
      expect(bindings.prisma.quiz.findMany).toHaveBeenCalledWith({
        where: {
          userId: user.id,
          businessProfileId: businessProfileId,
        },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return quizzes', async () => {
      const mockQuizzes = buildQuizzes(3, {
        user,
        businessProfile: { id: businessProfileId },
      });
      vi.mocked(bindings.prisma.quiz.findMany).mockResolvedValue(
        mockQuizzes.quizzes
      );

      const result = await service.list();

      expect(result).toEqual(mockQuizzes.quizzes);
      expect(bindings.prisma.quiz.findMany).toHaveBeenCalledWith({
        where: {
          userId: user.id,
          businessProfileId: businessProfileId,
        },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('findById', () => {
    it('should return quiz', async () => {
      const mockQuiz = buildQuiz({
        userId: user.id,
        businessProfileId: businessProfileId,
      });
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(mockQuiz);

      const result = await service.findById(mockQuiz.id);

      expect(result).toEqual(mockQuiz);
      expect(bindings.prisma.quiz.findUnique).toHaveBeenCalledWith({
        where: {
          id: mockQuiz.id,
          businessProfileId: businessProfileId,
          userId: user.id,
        },
      });
    });

    it('should throw NotFoundError if quiz does not exist', async () => {
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(null);

      await expect(service.findById('non-existent-id')).rejects.toThrow(
        NotFoundError
      );

      expect(bindings.prisma.quiz.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'non-existent-id',
          businessProfileId: businessProfileId,
          userId: user.id,
        },
      });
    });
  });

  describe('create', () => {
    it('should create a quiz from a quiz idea with smart defaults', async () => {
      const { quizIdea, businessProfile } = buildQuizBundle({
        includeQuizIdea: true,
        overrides: {
          businessProfile: {
            id: businessProfileId,
          },
        },
      });
      if (!quizIdea) {
        throw new Error('Test setup failed: quizIdea not generated');
      }

      vi.mocked(bindings.prisma.quizIdea.findUnique).mockResolvedValue(
        quizIdea
      );

      const createdQuiz = {
        ...buildQuiz(),
        id: 'new-quiz-id',
        title: quizIdea.title,
        quizIdeaId: quizIdea.id,
      };
      vi.mocked(bindings.prisma.quiz.create).mockResolvedValue(createdQuiz);

      const result = await service.create(quizIdea.id);

      expect(result).toEqual('new-quiz-id');
      expect(bindings.prisma.quizIdea.findUnique).toHaveBeenCalledWith({
        where: { id: quizIdea.id, businessProfileId, userId: user.id },
      });
      expect(bindings.prisma.quiz.create).toHaveBeenCalledWith({
        data: {
          title: quizIdea.title,
          slug: expect.any(String),
          status: QuizStatus.DRAFT,
          questions: [],
          resultType: ResultType.STATIC,
          deliveryMethod: DeliveryMethod.EMAIL_GATE,
          captureFields: ['EMAIL'],
          captureRequired: ['EMAIL'],
          captureWhen: CaptureWhen.BEFORE_RESULTS,
          userId: user.id,
          businessProfileId: businessProfile.id,
          quizIdeaId: quizIdea.id,
        },
      });
    });

    it('should throw NotFoundError if quiz idea does not exist', async () => {
      vi.mocked(bindings.prisma.quizIdea.findUnique).mockResolvedValue(null);

      await expect(service.create('non-existent-idea-id')).rejects.toThrow(
        NotFoundError
      );

      expect(bindings.prisma.quizIdea.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'non-existent-idea-id',
          businessProfileId: businessProfileId,
          userId: user.id,
        },
      });
    });
  });

  describe('isSettingsComplete', () => {
    it('should return true when all settings fields are filled', async () => {
      const quiz = buildQuiz({
        title: 'My Quiz',
        campaignObjective: 'Generate leads',
        quizObjective: 'Qualify prospects',
        targetAudience: 'B2B SaaS companies',
      });

      const result = await service.isSettingsComplete(quiz);

      expect(result).toBe(true);
    });

    it('should return false when campaignObjective is empty', async () => {
      const quiz = buildQuiz({
        title: 'My Quiz',
        campaignObjective: '',
        quizObjective: 'Qualify prospects',
        targetAudience: 'B2B SaaS companies',
      });

      const result = await service.isSettingsComplete(quiz);

      expect(result).toBe(false);
    });

    it('should return false when quizObjective is empty', async () => {
      const quiz = buildQuiz({
        title: 'My Quiz',
        campaignObjective: 'Generate leads',
        quizObjective: '',
        targetAudience: 'B2B SaaS companies',
      });

      const result = await service.isSettingsComplete(quiz);

      expect(result).toBe(false);
    });

    it('should return false when targetAudience is empty', async () => {
      const quiz = buildQuiz({
        title: 'My Quiz',
        campaignObjective: 'Generate leads',
        quizObjective: 'Qualify prospects',
        targetAudience: '',
      });

      const result = await service.isSettingsComplete(quiz);

      expect(result).toBe(false);
    });

    it('should return false when title is empty', async () => {
      const quiz = buildQuiz({
        title: '',
        campaignObjective: 'Generate leads',
        quizObjective: 'Qualify prospects',
        targetAudience: 'B2B SaaS companies',
      });

      const result = await service.isSettingsComplete(quiz);

      expect(result).toBe(false);
    });

    it('should return false when all settings fields are empty', async () => {
      const quiz = buildQuiz({
        title: '',
        campaignObjective: '',
        quizObjective: '',
        targetAudience: '',
      });

      const result = await service.isSettingsComplete(quiz);

      expect(result).toBe(false);
    });
  });

  describe('update', () => {
    it('should update quiz settings fields', async () => {
      const existingQuiz = buildQuiz({
        id: 'quiz-123',
        userId: user.id,
        businessProfileId: businessProfileId,
        campaignObjective: 'Old objective',
        quizObjective: 'Old quiz objective',
        targetAudience: 'Old audience',
      });

      const updateData = {
        campaignObjective: 'New campaign objective',
        quizObjective: 'New quiz objective',
        targetAudience: 'New target audience',
      };

      const updatedQuiz = {
        ...existingQuiz,
        ...updateData,
      };

      // Mock the transaction to execute the callback
      vi.mocked(bindings.prisma.$transaction).mockImplementation(
        async callback => {
          const mockTx = {
            quiz: {
              findUnique: vi.fn().mockResolvedValue(existingQuiz),
              update: vi.fn().mockResolvedValue(updatedQuiz),
            },
          };
          return callback(mockTx as unknown as Parameters<typeof callback>[0]);
        }
      );

      const result = await service.update(existingQuiz.id, updateData);

      expect(result).toEqual({ originalQuiz: existingQuiz, updatedQuiz });
      expect(bindings.prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });

    it('should update only provided settings fields', async () => {
      const existingQuiz = buildQuiz({
        id: 'quiz-123',
        userId: user.id,
        businessProfileId: businessProfileId,
        campaignObjective: 'Existing objective',
        quizObjective: 'Existing quiz objective',
        targetAudience: 'Existing audience',
      });

      const updateData = {
        campaignObjective: 'Updated campaign objective',
        // Only updating one field
      };

      const updatedQuiz = {
        ...existingQuiz,
        campaignObjective: 'Updated campaign objective',
      };

      // Mock the transaction to execute the callback
      vi.mocked(bindings.prisma.$transaction).mockImplementation(
        async callback => {
          const mockTx = {
            quiz: {
              findUnique: vi.fn().mockResolvedValue(existingQuiz),
              update: vi.fn().mockResolvedValue(updatedQuiz),
            },
          };
          return callback(mockTx as unknown as Parameters<typeof callback>[0]);
        }
      );

      const result = await service.update(existingQuiz.id, updateData);

      expect(result).toEqual({ originalQuiz: existingQuiz, updatedQuiz });
      expect(bindings.prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });

    it('should update quiz title along with settings', async () => {
      const existingQuiz = buildQuiz({
        id: 'quiz-123',
        userId: user.id,
        businessProfileId: businessProfileId,
        title: 'Old Title',
      });

      const updateData = {
        title: 'New Title',
        campaignObjective: 'New objective',
      };

      const updatedQuiz = {
        ...existingQuiz,
        ...updateData,
      };

      // Mock the transaction to execute the callback
      vi.mocked(bindings.prisma.$transaction).mockImplementation(
        async callback => {
          const mockTx = {
            quiz: {
              findUnique: vi.fn().mockResolvedValue(existingQuiz),
              update: vi.fn().mockResolvedValue(updatedQuiz),
            },
          };
          return callback(mockTx as unknown as Parameters<typeof callback>[0]);
        }
      );

      const result = await service.update(existingQuiz.id, updateData);

      expect(result).toEqual({ originalQuiz: existingQuiz, updatedQuiz });
      expect(bindings.prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });

    it('should throw NotFoundError if quiz does not exist', async () => {
      // Mock the transaction to execute the callback and throw NotFoundError
      vi.mocked(bindings.prisma.$transaction).mockImplementation(
        async callback => {
          const mockTx = {
            quiz: {
              findUnique: vi.fn().mockResolvedValue(null),
              update: vi.fn(),
            },
          };
          return callback(mockTx as unknown as Parameters<typeof callback>[0]);
        }
      );

      await expect(
        service.update('non-existent-id', { title: 'New Title' })
      ).rejects.toThrow(NotFoundError);

      expect(bindings.prisma.$transaction).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });
  });

  describe('computeAndPersistDeltas', () => {
    it('computes and persists deltas if chat started', async () => {
      const mockQuiz = buildQuiz({ title: 'Old' });
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(mockQuiz);
      const newData = { title: 'New' };

      await service.computeAndPersistChatDeltas(mockQuiz, newData);
      expect(mockChatService.addDeltaMessage).toHaveBeenCalledWith(
        mockQuiz.id,
        {
          title: 'New',
        }
      );
    });
  });
});
