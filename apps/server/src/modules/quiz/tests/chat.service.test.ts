import {
  buildChatMessage,
  buildQuizChat,
  buildQuizChatBundle,
  buildUIMessage,
} from '$/../test/factories/quiz-chat.factory';
import { createTestUser } from '$/../test/factories/user.factory';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { NotFoundError, ValidationError } from '$/core/infrastructure/errors';
import type { User } from '$/generated/prisma/client';
import {
  type GenerateObjectResult,
  type JSONValue,
  type StreamTextResult,
  type ToolSet,
  convertToModelMessages,
  generateObject,
  streamText,
} from 'ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialUserMessage } from '../chat.prompts';
import { ChatService } from '../chat.service';
import type {
  PersistMessageInput,
  ValidatedUIMessage,
} from '../message.schemas';
import type { QuizSettings } from '../quiz.schemas';

vi.mock('ai', () => ({
  generateObject: vi.fn(),
  streamText: vi.fn(),
  convertToModelMessages: vi.fn(),
}));

describe('ChatService', () => {
  let service: ChatService;
  let bindings: AppBindings;
  let user: User;
  let businessProfileId: string;

  beforeEach(() => {
    vi.clearAllMocks();
    bindings = createMockBindings({
      prisma: {
        quizChat: {
          findFirst: vi.fn(),
          create: vi.fn(),
          findUnique: vi.fn(),
          updateMany: vi.fn(),
        },
        quiz: {
          findUnique: vi.fn(),
        },
        chatMessage: {
          create: vi.fn(),
          findMany: vi.fn(),
        },
      } as unknown as AppBindings['prisma'],
      // llms: {} as any, // Placeholder, not used yet
      // model: {} as any, // Placeholder
    });
    user = createTestUser();
    businessProfileId = 'business-profile-id';
    service = new ChatService(
      bindings.prisma,
      bindings.logger,
      bindings.llms,
      user,
      businessProfileId
    );
  });

  describe('getActiveChat', () => {
    it('returns existing active chat', async () => {
      const mockBundle = buildQuizChatBundle({ chatCount: 1 });
      const mockChat = mockBundle.quizChats[0];
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(mockChat);

      const result = await service.getActiveChat(mockBundle.quiz.id);
      expect(result).toEqual(mockChat);
      expect(bindings.prisma.quizChat.findFirst).toHaveBeenCalledWith({
        where: {
          quizId: mockBundle.quiz.id,
          isActive: true,
          quiz: { userId: user.id, businessProfileId },
        },
      });
    });

    it('creates new chat if none exists', async () => {
      const mockBundle = buildQuizChatBundle({ chatCount: 0 });
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(null);
      vi.mocked(bindings.prisma.quizChat.updateMany).mockResolvedValue({
        count: 0,
      });
      const mockNewChat = buildQuizChat({
        quizId: mockBundle.quiz.id,
        isActive: true,
      });
      vi.mocked(bindings.prisma.quizChat.create).mockResolvedValue(mockNewChat);

      const result = await service.getActiveChat(mockBundle.quiz.id);
      expect(result).toEqual(mockNewChat);
      expect(bindings.prisma.quizChat.create).toHaveBeenCalledWith({
        data: { quizId: mockBundle.quiz.id, isActive: true },
      });
    });

    it('throws if quiz not found during create', async () => {
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(null);
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(null);

      await expect(service.getActiveChat('quiz123')).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('createNewChat', () => {
    it('creates new chat after verifying quiz', async () => {
      const mockBundle = buildQuizChatBundle();
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.updateMany).mockResolvedValue({
        count: 0,
      });
      const mockNewChat = buildQuizChat({
        quizId: mockBundle.quiz.id,
        isActive: true,
      });
      vi.mocked(bindings.prisma.quizChat.create).mockResolvedValue(mockNewChat);

      const result = await service.createNewChat(mockBundle.quiz.id);
      expect(result).toEqual(mockNewChat);
    });

    it('throws if quiz not found', async () => {
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(null);

      await expect(service.createNewChat('quiz123')).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('saveMessage', () => {
    it('throws not implemented error', async () => {
      const input: PersistMessageInput = {
        quizChatId: 'chat123',
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'Hello',
            providerMetadata: {},
          },
        ],
      };

      await expect(service.saveMessage(input)).rejects.toThrow(
        'saveMessage not implemented yet'
      );
    });
  });

  describe('validateUserMessage', () => {
    it('validates and guards UIMessage', async () => {
      const mockUIMessage = buildUIMessage();
      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: true },
      } as unknown as GenerateObjectResult<JSONValue>);

      const result = await service.validateUserMessage(mockUIMessage);
      expect(result).toEqual(mockUIMessage);
    });

    it('throws ValidationError on inappropriate content', async () => {
      const mockUIMessage = buildUIMessage();
      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: false, reason: 'Offensive' },
      } as unknown as GenerateObjectResult<JSONValue>);

      await expect(service.validateUserMessage(mockUIMessage)).rejects.toThrow(
        ValidationError
      );
    });
  });

  describe('buildSystemPrompt', () => {
    it('builds placeholder with settings', () => {
      const settings: QuizSettings = {
        title: 'Test',
        campaignObjective: 'Leads',
        quizObjective: 'Engage',
        targetAudience: 'Prospects',
      };
      const result = initialUserMessage(settings);
      expect(result).toContain('<title>Test</title>');
      // etc for others
    });

    it('handles missing with defaults', () => {
      const result = initialUserMessage({
        title: '',
        campaignObjective: '',
        quizObjective: '',
        targetAudience: '',
      });
      expect(result).toContain('<title>Untitled Quiz</title>');
    });
  });

  describe('loadHistory', () => {
    it('throws not implemented error', async () => {
      await expect(service.loadHistory('chat123')).rejects.toThrow(
        'loadHistory not implemented yet'
      );
    });
  });

  describe('prepareStreamingContext', () => {
    it('prepares context with quiz and chat', async () => {
      const mockBundle = buildQuizChatBundle();
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      service.loadHistory = vi.fn().mockResolvedValue([]);

      const result = await service.prepareStreamingContext(mockBundle.quiz.id);
      expect(result).toEqual({
        chatId: mockBundle.quizChats[0].id,
        quiz: mockBundle.quiz,
        history: [],
      });
    });
  });

  describe('addDeltaMessage', () => {
    it('adds/persists delta as prefixed user message', async () => {
      const mockBundle = buildQuizChatBundle();
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      service.loadHistory = vi.fn().mockResolvedValue([buildChatMessage()]);
      service.saveMessage = vi.fn().mockResolvedValue(buildChatMessage());

      const deltas = { title: 'New Title' };
      await service.addDeltaMessage(mockBundle.quiz.id, deltas);

      expect(service.saveMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          quizChatId: mockBundle.quizChats[0].id,
          role: 'user',
          parts: expect.arrayContaining([
            expect.objectContaining({
              type: 'text',
              text: expect.stringContaining("changed title to 'New Title'"),
            }),
          ]),
        })
      );
    });

    it('throws if no deltas', async () => {
      await expect(service.addDeltaMessage('quiz123', {})).rejects.toThrow(
        ValidationError
      );
    });

    it('creates new chat if none exists', async () => {
      const mockBundle = buildQuizChatBundle({ chatCount: 0 });
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(null);
      vi.mocked(bindings.prisma.quizChat.updateMany).mockResolvedValue({
        count: 0,
      });
      const mockNewChat = buildQuizChat({ quizId: mockBundle.quiz.id });
      vi.mocked(bindings.prisma.quizChat.create).mockResolvedValue(mockNewChat);
      service.loadHistory = vi.fn().mockResolvedValue([buildChatMessage()]);
      service.saveMessage = vi.fn().mockResolvedValue(buildChatMessage());

      await service.addDeltaMessage(mockBundle.quiz.id, { title: 'Delta' });
      expect(bindings.prisma.quizChat.create).toHaveBeenCalled();
      expect(service.saveMessage).toHaveBeenCalled();
    });

    it('skips if chat empty', async () => {
      const mockBundle = buildQuizChatBundle({ messagesPerChat: 0 });
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      service.loadHistory = vi.fn().mockResolvedValue([]);
      service.saveMessage = vi.fn();

      await service.addDeltaMessage(mockBundle.quiz.id, {
        title: 'Delta',
      });
      expect(service.saveMessage).not.toHaveBeenCalled();
    });

    it('handles multiple deltas in message', async () => {
      const mockBundle = buildQuizChatBundle({ messagesPerChat: 1 });
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      service.loadHistory = vi.fn().mockResolvedValue([buildChatMessage()]);
      service.saveMessage = vi.fn().mockResolvedValue(buildChatMessage());

      await service.addDeltaMessage(mockBundle.quiz.id, {
        title: 'New',
        campaignObjective: 'Y',
      });
      expect(service.saveMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          quizChatId: mockBundle.quizChats[0].id,
          role: 'user',
          parts: expect.arrayContaining([
            expect.objectContaining({
              type: 'text',
              text: expect.stringContaining("[changed title to 'New']"),
            }),
          ]),
        })
      );
    });
  });
  describe('getQuizForChat', () => {
    it('fetches quiz successfully', async () => {
      const mockBundle = buildQuizChatBundle();
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );

      const result = await service.getQuizForChat(mockBundle.quiz.id);
      expect(result).toEqual(mockBundle.quiz);
      expect(bindings.prisma.quiz.findUnique).toHaveBeenCalledWith({
        where: {
          id: mockBundle.quiz.id,
          userId: user.id,
          businessProfileId,
        },
      });
    });

    it('throws if quiz not found', async () => {
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(null);

      await expect(service.getQuizForChat('badId')).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('streamResponse', () => {
    it('streams response with UIMessage validation and persistence', async () => {
      const mockBundle = buildQuizChatBundle();
      // Use proper CUID2 for mock chat ID
      mockBundle.quizChats[0].id = 'nc6bzmkmd014706rfda898to';
      const mockUIMessage = buildUIMessage({
        id: 'test-msg-id',
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'Hello world',
            providerMetadata: {},
          },
        ],
      });

      // Mock all dependencies
      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: true },
      } as unknown as GenerateObjectResult<JSONValue>);
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      service.loadHistory = vi.fn().mockResolvedValue([]);
      service.saveMessage = vi.fn().mockResolvedValue({
        id: 'saved-msg-id',
        role: 'user',
        parts: mockUIMessage.parts,
        metadata: {},
      } as ValidatedUIMessage);

      const mockStreamResponse = {
        toUIMessageStreamResponse: vi.fn().mockReturnValue(
          new ReadableStream({
            start(controller) {
              controller.enqueue('Hello');
              controller.enqueue(' World');
              controller.close();
            },
          })
        ),
      };
      vi.mocked(convertToModelMessages).mockReturnValue([]);
      vi.mocked(streamText).mockReturnValue(
        mockStreamResponse as unknown as StreamTextResult<ToolSet, unknown>
      );

      const result = await service.streamResponse(
        mockBundle.quiz.id,
        mockUIMessage
      );
      expect(result).toBeInstanceOf(ReadableStream);
      expect(service.saveMessage).toHaveBeenCalled();
    });
  });
});
