import {
  buildQuizIdea,
  buildQuizIdeaBundle,
  buildQuizIdeaGeneration,
} from '$/../test/factories/quiz-idea.factory';
import { createTestUser } from '$/../test/factories/user.factory';
import { createAuthenticatedTestApp } from '$/../test/helpers';
import type { User } from '$/generated/prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AIQuizIdeaService } from '../ai-quiz-idea.service';
import quizIdeaRouter from '../quiz-idea.routes';
import { QuizIdeaService } from '../quiz-idea.service';

// Mock services using Vitest's recommended class mocking pattern
vi.mock('../quiz-idea.service', () => {
  const Service = vi.fn();
  Service.prototype.findAll = vi.fn();
  Service.prototype.findGenerations = vi.fn();
  Service.prototype.findById = vi.fn();
  Service.prototype.findGenerationById = vi.fn();
  Service.prototype.delete = vi.fn();
  return { QuizIdeaService: Service };
});
vi.mock('../ai-quiz-idea.service', () => {
  const Service = vi.fn();
  Service.prototype.generateIdeas = vi.fn();
  return { AIQuizIdeaService: Service };
});

describe('Quiz Idea Routes', () => {
  let app: ReturnType<typeof createAuthenticatedTestApp>['app'];
  let mockUser: User;

  beforeEach(() => {
    vi.clearAllMocks();

    // Create test user
    mockUser = createTestUser();

    // Create authenticated app
    const testApp = createAuthenticatedTestApp(mockUser, 'test-profile-123');
    app = testApp.app;

    // Mount the quiz idea routes
    app.route('/api/quiz-idea', quizIdeaRouter);
  });

  describe('GET /api/quiz-idea', () => {
    it('should return all quiz ideas', async () => {
      const mockQuizIdeas = [
        buildQuizIdea({ id: 'idea-1', title: 'Quiz 1' }),
        buildQuizIdea({ id: 'idea-2', title: 'Quiz 2' }),
      ];
      vi.mocked(QuizIdeaService.prototype.findAll).mockResolvedValue(
        mockQuizIdeas
      );

      const res = await app.request('/api/quiz-idea', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: mockQuizIdeas.map(idea => ({
          ...idea,
          createdAt: idea.createdAt.toISOString(),
          updatedAt: idea.updatedAt.toISOString(),
        })),
      });

      expect(QuizIdeaService.prototype.findAll).toHaveBeenCalled();
    });
  });

  describe('GET /api/quiz-idea/generations', () => {
    it('should return all generations for the user', async () => {
      const mockGenerations = [
        {
          ...buildQuizIdeaGeneration({
            id: 'gen-1',
            userId: mockUser.id,
            businessProfileId: 'test-profile-123',
          }),
          quizIdeas: [buildQuizIdea()],
        },
        {
          ...buildQuizIdeaGeneration({
            id: 'gen-2',
            userId: mockUser.id,
            businessProfileId: 'test-profile-123',
          }),
          quizIdeas: [buildQuizIdea()],
        },
      ];
      vi.mocked(QuizIdeaService.prototype.findGenerations).mockResolvedValue(
        mockGenerations
      );

      const res = await app.request('/api/quiz-idea/generations', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();

      // Compare the structure without worrying about exact date serialization
      expect(body.ok).toBe(true);
      expect(body.data).toHaveLength(2);
      expect(body.data[0].id).toBe('gen-1');
      expect(body.data[1].id).toBe('gen-2');
      expect(body.data[0].userId).toBe(mockUser.id);
      expect(body.data[1].userId).toBe(mockUser.id);

      expect(QuizIdeaService.prototype.findGenerations).toHaveBeenCalledWith(
        mockUser.id
      );
    });
  });

  describe('GET /api/quiz-idea/:id', () => {
    it('should return a single quiz idea', async () => {
      const mockQuizIdea = buildQuizIdea({
        id: 'idea-1',
        title: 'Quiz 1',
      });
      vi.mocked(QuizIdeaService.prototype.findById).mockResolvedValue(
        mockQuizIdea
      );

      const res = await app.request('/api/quiz-idea/idea-1', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: {
          ...mockQuizIdea,
          createdAt: mockQuizIdea.createdAt.toISOString(),
          updatedAt: mockQuizIdea.updatedAt.toISOString(),
        },
      });

      expect(QuizIdeaService.prototype.findById).toHaveBeenCalledWith('idea-1');
    });

    it('should return 404 when quiz idea not found', async () => {
      vi.mocked(QuizIdeaService.prototype.findById).mockResolvedValue(null);

      const res = await app.request('/api/quiz-idea/non-existent', {
        method: 'GET',
      });

      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: 'QuizIdea not found',
        },
      });
    });
  });

  describe('POST /api/quiz-idea/generate', () => {
    it('should generate quiz ideas', async () => {
      const mockBundle = buildQuizIdeaBundle({
        quizIdeaCount: 3,
        overrides: {
          user: { id: mockUser.id },
          businessProfile: { id: 'test-profile-123' },
        },
      });

      const mockGenerationWithIdeas = {
        ...mockBundle.generation,
        quizIdeas: mockBundle.quizIdeas,
      };

      vi.mocked(AIQuizIdeaService.prototype.generateIdeas).mockResolvedValue(
        mockGenerationWithIdeas
      );

      const res = await app.request('/api/quiz-idea/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          businessProfileId: 'test-profile-123',
          userGoal: 'Generate ideas for a marketing quiz',
        }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.data).toHaveProperty('id');
      expect(body.data.quizIdeas).toHaveLength(3);

      expect(AIQuizIdeaService.prototype.generateIdeas).toHaveBeenCalledWith(
        mockUser.id,
        {
          businessProfileId: 'test-profile-123',
          userGoal: 'Generate ideas for a marketing quiz',
        }
      );
    });

    it('should handle validation errors', async () => {
      const res = await app.request('/api/quiz-idea/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          // Missing required businessProfileId
          userGoal: 'Generate ideas',
        }),
      });

      expect(res.status).toBe(400);
    });
  });
});
