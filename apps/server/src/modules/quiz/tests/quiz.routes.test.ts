import { buildQuiz, buildQuizBundle } from '$/../test/factories/quiz.factory';
import { createTestUser } from '$/../test/factories/user.factory';
import { createAuthenticatedTestApp } from '$/../test/helpers';
import { NotFoundError } from '$/core/infrastructure/errors';
import type { User } from '$/generated/prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import quizRouter from '../quiz.routes';
import { QuizService } from '../quiz.service';

// Mock services using Vitest's recommended class mocking pattern
vi.mock('../quiz.service', () => {
  const Service = vi.fn();
  Service.prototype.list = vi.fn();
  Service.prototype.findById = vi.fn();
  Service.prototype.create = vi.fn();
  Service.prototype.update = vi.fn();
  Service.prototype.computeAndPersistChatDeltas = vi.fn();
  return { QuizService: Service };
});

describe('Quiz Routes', () => {
  let app: ReturnType<typeof createAuthenticatedTestApp>['app'];
  let mockUser: User;

  beforeEach(() => {
    vi.clearAllMocks();

    // Create test user
    mockUser = createTestUser();

    // Create authenticated app
    const testApp = createAuthenticatedTestApp(mockUser, 'test-profile-123');
    app = testApp.app;
    // Mount the quiz routes
    app.route('/api/quiz', quizRouter);
  });

  describe('GET /api/quiz', () => {
    it('should return all quizzes', async () => {
      const mockQuizzes = [
        buildQuiz({ id: 'quiz-1', title: 'Quiz 1' }),
        buildQuiz({ id: 'quiz-2', title: 'Quiz 2' }),
      ];
      vi.mocked(QuizService.prototype.list).mockResolvedValue(mockQuizzes);

      const res = await app.request('/api/quiz', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: mockQuizzes.map(quiz => ({
          ...quiz,
          createdAt: quiz.createdAt.toISOString(),
          updatedAt: quiz.updatedAt.toISOString(),
        })),
      });

      expect(QuizService.prototype.list).toHaveBeenCalled();
    });
  });

  describe('GET /api/quiz/:id', () => {
    it('should return a single quiz', async () => {
      const mockQuiz = buildQuiz({
        id: 'quiz-1',
        title: 'Quiz 1',
      });
      vi.mocked(QuizService.prototype.findById).mockResolvedValue(mockQuiz);

      const res = await app.request('/api/quiz/quiz-1', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: {
          ...mockQuiz,
          createdAt: mockQuiz.createdAt.toISOString(),
          updatedAt: mockQuiz.updatedAt.toISOString(),
        },
      });

      expect(QuizService.prototype.findById).toHaveBeenCalledWith('quiz-1');
    });

    it('should return 404 when quiz not found', async () => {
      // Rather than mocking the service, we can use the bindings to set the error handler to return a 404
      const notFoundError = new NotFoundError('Quiz');
      vi.mocked(QuizService.prototype.findById).mockRejectedValue(
        notFoundError
      );

      const res = await app.request('/api/quiz/non-existent', {
        method: 'GET',
      });

      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found',
        },
      });
    });
  });

  describe('POST /api/quiz', () => {
    it('should create a quiz from a quiz idea', async () => {
      const mockBundle = buildQuizBundle({
        includeQuizIdea: true,
        overrides: {
          user: { id: mockUser.id },
          businessProfile: { id: 'test-profile-123' },
        },
      });

      const mockCreatedQuizId = mockBundle.quiz.id;

      vi.mocked(QuizService.prototype.create).mockResolvedValue(
        mockCreatedQuizId
      );

      const res = await app.request('/api/quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quizIdeaId: 'quiz-idea-123',
        }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: mockCreatedQuizId,
      });

      expect(QuizService.prototype.create).toHaveBeenCalledWith(
        'quiz-idea-123'
      );
    });
    it('should return 400 when quizIdeaId is missing', async () => {
      const res = await app.request('/api/quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body).toMatchObject({
        success: false,
        error: {
          issues: expect.arrayContaining([
            expect.objectContaining({
              code: 'invalid_type',
              expected: 'string',
              message: 'Required',
              path: ['quizIdeaId'],
              received: 'undefined',
            }),
          ]),
        },
      });
    });
  });

  describe('PUT /api/quiz/:id', () => {
    it('should update quiz settings', async () => {
      const existingQuiz = buildQuiz({
        id: 'quiz-123',
        title: 'Old Title',
        campaignObjective: 'Old objective',
        quizObjective: 'Old quiz objective',
        targetAudience: 'Old audience',
      });

      const updateData = {
        title: 'New Title',
        campaignObjective: 'New campaign objective',
        quizObjective: 'New quiz objective',
        targetAudience: 'New target audience',
      };

      const updatedQuiz = {
        ...existingQuiz,
        ...updateData,
      };

      vi.mocked(QuizService.prototype.update).mockResolvedValue(updatedQuiz);
      vi.mocked(
        QuizService.prototype.computeAndPersistChatDeltas
      ).mockResolvedValue(undefined);

      const res = await app.request('/api/quiz/quiz-123', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: {
          ...updatedQuiz,
          createdAt: updatedQuiz.createdAt.toISOString(),
          updatedAt: updatedQuiz.updatedAt.toISOString(),
        },
      });

      expect(QuizService.prototype.update).toHaveBeenCalledWith(
        'quiz-123',
        updateData
      );

      expect(
        QuizService.prototype.computeAndPersistChatDeltas
      ).toHaveBeenCalledWith('quiz-123', updateData);
    });

    it('should update only provided fields', async () => {
      const existingQuiz = buildQuiz({
        id: 'quiz-123',
        title: 'Original Title',
        campaignObjective: 'Original objective',
      });

      const updateData = {
        campaignObjective: 'Updated objective only',
      };

      const updatedQuiz = {
        ...existingQuiz,
        campaignObjective: 'Updated objective only',
      };

      vi.mocked(QuizService.prototype.update).mockResolvedValue(updatedQuiz);

      const res = await app.request('/api/quiz/quiz-123', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);

      expect(QuizService.prototype.update).toHaveBeenCalledWith(
        'quiz-123',
        updateData
      );
    });

    it('should return 400 for invalid data', async () => {
      const res = await app.request('/api/quiz/quiz-123', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 123, // Invalid type
        }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error.issues).toContainEqual(
        expect.objectContaining({
          code: 'invalid_type',
          expected: 'string',
          path: ['title'],
        })
      );
    });

    it('should return 404 when quiz not found', async () => {
      const notFoundError = new NotFoundError('Quiz');
      vi.mocked(QuizService.prototype.update).mockRejectedValue(notFoundError);

      const res = await app.request('/api/quiz/non-existent', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'New Title',
        }),
      });

      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Quiz not found',
        },
      });
    });
  });
});
