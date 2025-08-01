import {
  buildPersistMessageInput,
  buildQuizChatBundle,
  buildUIMessage,
} from '$/../test/factories/quiz-chat.factory';
import { buildQuiz, buildQuizBundle } from '$/../test/factories/quiz.factory';
import { createTestUser } from '$/../test/factories/user.factory';
import { createAuthenticatedTestApp } from '$/../test/helpers';
import { NotFoundError, ValidationError } from '$/core/infrastructure/errors';
import type { User } from '$/generated/prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatService } from '../chat.service';
import type { ValidatedUIMessage } from '../message.schemas';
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

vi.mock('../chat.service', () => {
  const Service = vi.fn();
  Service.prototype.streamResponse = vi.fn();
  Service.prototype.getActiveChat = vi.fn();
  Service.prototype.loadHistory = vi.fn();
  return { ChatService: Service };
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
      expect(body.success).toBe(false);
      expect(body.error).toBeDefined();
      expect(body.error.message).toContain('quizIdeaId');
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

      const mockDeltaMessage = buildUIMessage({
        id: 'delta-msg-123',
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'Settings updated: title, campaignObjective, quizObjective, targetAudience',
          },
        ],
        metadata: {
          createdAt: new Date(),
          quizChatId: 'chat-123',
          isSystemMessage: true,
        },
      });

      // Mock findById for getting original quiz
      vi.mocked(QuizService.prototype.findById).mockResolvedValue(existingQuiz);
      vi.mocked(QuizService.prototype.update).mockResolvedValue(updatedQuiz);
      vi.mocked(
        QuizService.prototype.computeAndPersistChatDeltas
      ).mockResolvedValue(mockDeltaMessage);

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
          quiz: {
            ...updatedQuiz,
            createdAt: updatedQuiz.createdAt.toISOString(),
            updatedAt: updatedQuiz.updatedAt.toISOString(),
          },
          deltaMessage: {
            ...mockDeltaMessage,
            metadata: {
              ...mockDeltaMessage.metadata,
              createdAt: mockDeltaMessage.metadata.createdAt.toISOString(),
            },
          },
        },
      });

      expect(QuizService.prototype.findById).toHaveBeenCalledWith('quiz-123');
      expect(QuizService.prototype.update).toHaveBeenCalledWith(
        'quiz-123',
        updateData
      );

      expect(
        QuizService.prototype.computeAndPersistChatDeltas
      ).toHaveBeenCalledWith(existingQuiz, updateData);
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

      const mockDeltaMessage = buildUIMessage({
        id: 'delta-msg-456',
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'Settings updated: campaignObjective',
          },
        ],
        metadata: {
          createdAt: new Date(),
          quizChatId: 'chat-456',
          isSystemMessage: true,
        },
      });

      // Mock findById for getting original quiz
      vi.mocked(QuizService.prototype.findById).mockResolvedValue(existingQuiz);
      vi.mocked(QuizService.prototype.update).mockResolvedValue(updatedQuiz);
      vi.mocked(
        QuizService.prototype.computeAndPersistChatDeltas
      ).mockResolvedValue(mockDeltaMessage);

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
      expect(body.data).toHaveProperty('quiz');
      expect(body.data).toHaveProperty('deltaMessage');
      expect(body.data.deltaMessage).toEqual({
        ...mockDeltaMessage,
        metadata: {
          ...mockDeltaMessage.metadata,
          createdAt: mockDeltaMessage.metadata.createdAt.toISOString(),
        },
      });

      expect(QuizService.prototype.findById).toHaveBeenCalledWith('quiz-123');
      expect(QuizService.prototype.update).toHaveBeenCalledWith(
        'quiz-123',
        updateData
      );
      expect(
        QuizService.prototype.computeAndPersistChatDeltas
      ).toHaveBeenCalledWith(existingQuiz, updateData);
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
      expect(body.error).toBeDefined();
      expect(body.error.message).toContain('title');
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

  describe('GET /api/quiz/:id/chat', () => {
    it('should return active chat with message history', async () => {
      const mockBundle = buildQuizChatBundle({
        chatCount: 1,
        messagesPerChat: 2,
        overrides: {
          quiz: { userId: mockUser.id },
        },
      });
      const mockChat = mockBundle.quizChats[0];

      // Create proper ValidatedUIMessage objects
      const mockValidatedMessages: ValidatedUIMessage[] = Array.from({
        length: 2,
      }).map(() =>
        buildUIMessage({
          metadata: {
            createdAt: new Date(),
            quizChatId: mockChat.id,
          },
        })
      );

      vi.mocked(ChatService.prototype.getActiveChat).mockResolvedValue(
        mockChat
      );
      vi.mocked(ChatService.prototype.loadHistory).mockResolvedValue(
        mockValidatedMessages
      );

      const res = await app.request('/api/quiz/quiz-123/chat', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: {
          chat: {
            ...mockChat,
            createdAt: mockChat.createdAt.toISOString(),
            updatedAt: mockChat.updatedAt.toISOString(),
          },
          messages: mockValidatedMessages.map(msg => ({
            ...msg,
            metadata: {
              ...msg.metadata,
              createdAt: msg.metadata.createdAt.toISOString(),
            },
          })),
        },
      });

      expect(ChatService.prototype.getActiveChat).toHaveBeenCalledWith(
        'quiz-123'
      );
      expect(ChatService.prototype.loadHistory).toHaveBeenCalledWith(
        mockChat.id
      );
    });

    it('should handle quiz with no existing chat', async () => {
      const mockChat = buildQuizChatBundle({
        chatCount: 1,
        messagesPerChat: 0,
        overrides: {
          quiz: { userId: mockUser.id },
        },
      }).quizChats[0];

      vi.mocked(ChatService.prototype.getActiveChat).mockResolvedValue(
        mockChat
      );
      vi.mocked(ChatService.prototype.loadHistory).mockResolvedValue([]);

      const res = await app.request('/api/quiz/quiz-456/chat', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({
        ok: true,
        data: {
          chat: {
            ...mockChat,
            createdAt: mockChat.createdAt.toISOString(),
            updatedAt: mockChat.updatedAt.toISOString(),
          },
          messages: [],
        },
      });
    });

    it('should return 404 when quiz not found', async () => {
      const notFoundError = new NotFoundError('Quiz');
      vi.mocked(ChatService.prototype.getActiveChat).mockRejectedValue(
        notFoundError
      );

      const res = await app.request('/api/quiz/non-existent/chat', {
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

  describe('POST /api/quiz/:id/chat', () => {
    it('should stream chat response', async () => {
      // Create a mock ReadableStream that matches what AI SDK returns
      const encoder = new TextEncoder();
      const mockTextStream = new ReadableStream({
        async start(controller) {
          controller.enqueue(encoder.encode('Hello '));
          controller.enqueue(encoder.encode('from '));
          controller.enqueue(encoder.encode('AI!'));
          controller.close();
        },
      });

      vi.mocked(ChatService.prototype.streamResponse).mockResolvedValue(
        new Response(mockTextStream)
      );

      const messageInput = buildPersistMessageInput({
        parts: [
          {
            type: 'text',
            text: 'Hello AI assistant!',
          },
        ],
      });

      const res = await app.request('/api/quiz/quiz-123/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageInput),
      });

      expect(res.status).toBe(200);

      // Read the streamed response
      const reader = res.body?.getReader();
      const chunks: string[] = [];

      if (reader) {
        const decoder = new TextDecoder();
        let done = false;

        while (!done) {
          const { value, done: streamDone } = await reader.read();
          done = streamDone;
          if (value) {
            chunks.push(decoder.decode(value, { stream: !done }));
          }
        }
      }

      const fullResponse = chunks.join('');
      expect(fullResponse).toBe('Hello from AI!');

      expect(ChatService.prototype.streamResponse).toHaveBeenCalledWith(
        'quiz-123',
        expect.objectContaining({
          id: expect.any(String),
          quizChatId: expect.any(String),
          role: 'user',
          parts: [
            {
              type: 'text',
              text: 'Hello AI assistant!',
            },
          ],
          isSystemMessage: false,
          partialMessage: false,
        }),
        expect.any(Object) // AbortSignal
      );
    });

    it('should return 400 when message is missing', async () => {
      const res = await app.request('/api/quiz/quiz-123/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toBeDefined();
      expect(body.error.message).toContain('role');
    });

    it('should handle empty message text', async () => {
      // Create a mock stream for empty message
      const encoder = new TextEncoder();
      const mockTextStream = new ReadableStream({
        async start(controller) {
          controller.enqueue(encoder.encode('I received an empty message.'));
          controller.close();
        },
      });

      vi.mocked(ChatService.prototype.streamResponse).mockResolvedValue(
        new Response(mockTextStream)
      );

      const messageWithEmptyText = buildPersistMessageInput({
        parts: [
          {
            type: 'text',
            text: '',
          },
        ],
      });

      const res = await app.request('/api/quiz/quiz-123/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageWithEmptyText),
      });

      // Empty text is currently allowed by the schema
      expect(res.status).toBe(200);
    });

    it('should return 404 when quiz not found', async () => {
      const notFoundError = new NotFoundError('Quiz');
      vi.mocked(ChatService.prototype.streamResponse).mockRejectedValue(
        notFoundError
      );

      const messageInput = buildPersistMessageInput({
        parts: [
          {
            type: 'text',
            text: 'Hello AI!',
          },
        ],
      });

      const res = await app.request('/api/quiz/non-existent/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageInput),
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

    it('should return 400 when content is inappropriate', async () => {
      const validationError = new ValidationError(
        'Input rejected: Inappropriate content'
      );
      vi.mocked(ChatService.prototype.streamResponse).mockRejectedValue(
        validationError
      );

      const messageInput = buildPersistMessageInput({
        parts: [
          {
            type: 'text',
            text: 'Some inappropriate content',
          },
        ],
      });

      const res = await app.request('/api/quiz/quiz-123/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageInput),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Input rejected: Inappropriate content',
        },
      });
    });
  });
});
