import {
  buildChatMessage,
  buildPersistMessageInput,
  buildQuizChat,
  buildQuizChatBundle,
} from '$/../test/factories/quiz-chat.factory';
import { createTestUser } from '$/../test/factories/user.factory';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { NotFoundError, ValidationError } from '$/core/infrastructure/errors';
import type { User } from '$/generated/prisma/client';
import { createId } from '@paralleldrive/cuid2';
import { type GenerateObjectResult, type JSONValue, generateObject } from 'ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatService } from '../chat.service';
import type {
  PersistMessageInput,
  ValidatedUIMessage,
} from '../message.schemas';
import { StreamService, type StreamingContext } from '../stream.service';

vi.mock('ai', () => ({
  generateObject: vi.fn(),
}));

vi.mock('../stream.service', () => ({
  StreamService: vi.fn().mockImplementation(() => ({
    prepareMessages: vi.fn(),
    streamFromLLM: vi.fn(),
    createStreamingContext: vi.fn(),
  })),
}));

describe('ChatService', () => {
  let service: ChatService;
  let bindings: AppBindings;
  let user: User;
  let businessProfileId: string;
  let mockStreamService: {
    prepareMessages: ReturnType<typeof vi.fn>;
    streamFromLLM: ReturnType<typeof vi.fn>;
    createStreamingContext: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Create mock StreamService instance
    mockStreamService = {
      prepareMessages: vi.fn(),
      streamFromLLM: vi.fn(),
      createStreamingContext: vi.fn(),
    };

    // Mock the StreamService constructor to return our mock
    vi.mocked(StreamService).mockImplementation(
      () => mockStreamService as unknown as StreamService
    );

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
    it('saves a valid message and returns ValidatedUIMessage', async () => {
      const mockChatId = createId();
      const input: PersistMessageInput = {
        id: createId(),
        quizChatId: mockChatId,
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'Hello world',
            providerMetadata: {},
          },
        ],
      };

      const mockSavedMessage = buildChatMessage({
        role: 'user',
        parts: input.parts,
        quizChatId: mockChatId,
        isSystemMessage: false,
        partialMessage: false,
      });

      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockSavedMessage
      );

      const result = await service.saveMessage(input);

      expect(result).toEqual({
        id: mockSavedMessage.id,
        role: 'user',
        metadata: {
          createdAt: mockSavedMessage.createdAt,
          quizChatId: mockSavedMessage.quizChatId,
          isSystemMessage: false,
          partialMessage: false,
        },
        parts: input.parts,
      });

      expect(bindings.prisma.chatMessage.create).toHaveBeenCalledWith({
        data: {
          ...input,
          id: input.id,
          isSystemMessage: false,
          partialMessage: false,
        },
      });
    });

    it('generates a new ID when not provided', async () => {
      const mockChatId = createId();
      // Use a type that omits the id to test the optional behavior
      const input = {
        // No id provided
        quizChatId: mockChatId,
        role: 'user' as const,
        parts: [
          {
            type: 'text' as const,
            text: 'Hello world',
          },
        ],
      };

      const mockSavedMessage = {
        id: createId(), // This would be the generated ID
        role: 'user',
        parts: input.parts,
        createdAt: new Date(),
        quizChatId: mockChatId,
        isSystemMessage: false,
        partialMessage: false,
      };

      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockSavedMessage
      );

      const result = await service.saveMessage(input);

      expect(result.id).toBeDefined();
      expect(bindings.prisma.chatMessage.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          id: expect.any(String), // Should have generated an ID
          quizChatId: mockChatId,
          role: 'user',
          parts: input.parts,
        }),
      });
    });

    it('validates input and throws ValidationError for invalid data', async () => {
      const input: PersistMessageInput = {
        id: 'invalid-cuid', // Invalid CUID2
        quizChatId: 'invalid-cuid', // Invalid CUID2
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'Hello',
          },
        ],
      };

      await expect(service.saveMessage(input)).rejects.toThrow(ValidationError);
      expect(bindings.prisma.chatMessage.create).not.toHaveBeenCalled();
    });

    it('throws AppError when database save fails', async () => {
      const mockChatId = createId();
      const input: PersistMessageInput = {
        id: createId(),
        quizChatId: mockChatId,
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'Hello',
          },
        ],
      };

      vi.mocked(bindings.prisma.chatMessage.create).mockRejectedValue(
        new Error('Database error')
      );

      await expect(service.saveMessage(input)).rejects.toThrow(
        'Failed to save message'
      );
    });

    it('handles multiple message parts correctly', async () => {
      const mockChatId = createId();
      const input: PersistMessageInput = {
        id: createId(),
        quizChatId: mockChatId,
        role: 'assistant',
        parts: [
          {
            type: 'text',
            text: 'Here is some information:',
          },
          {
            type: 'source-url',
            sourceId: 'src-1',
            url: 'https://example.com',
            title: 'Example Source',
          },
          {
            type: 'text',
            text: 'Based on this source.',
          },
        ],
      };

      const mockSavedMessage = {
        id: createId(),
        role: 'assistant',
        parts: input.parts,
        createdAt: new Date(),
        quizChatId: mockChatId,
        isSystemMessage: false,
        partialMessage: false,
      };

      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockSavedMessage
      );

      const result = await service.saveMessage(input);

      expect(result.parts).toHaveLength(3);
      expect(result.parts[1]).toMatchObject({
        type: 'source-url',
        sourceId: 'src-1',
        url: 'https://example.com',
      });
    });

    it('handles system role messages', async () => {
      const mockChatId = createId();
      const input: PersistMessageInput = {
        id: createId(),
        quizChatId: mockChatId,
        role: 'system',
        parts: [
          {
            type: 'text',
            text: 'System message content',
          },
        ],
      };

      const mockSavedMessage = {
        id: createId(),
        role: 'system',
        parts: input.parts,
        createdAt: new Date(),
        quizChatId: mockChatId,
        isSystemMessage: true,
        partialMessage: false,
      };

      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockSavedMessage
      );

      const result = await service.saveMessage(input);

      expect(result.role).toBe('system');
      expect(result.metadata.quizChatId).toBe(mockChatId);
    });
  });

  describe('validateUserMessage', () => {
    it('validates and guards PersistMessageInput', async () => {
      const mockInput = buildPersistMessageInput();
      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: true },
      } as unknown as GenerateObjectResult<JSONValue>);

      await expect(
        service.validateUserMessage(mockInput)
      ).resolves.not.toThrow();
    });

    it('throws ValidationError on inappropriate content', async () => {
      const mockInput = buildPersistMessageInput();
      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: false, reason: 'Offensive' },
      } as unknown as GenerateObjectResult<JSONValue>);

      await expect(service.validateUserMessage(mockInput)).rejects.toThrow(
        ValidationError
      );
    });
  });

  describe('loadHistory', () => {
    it('loads and transforms chat messages to ValidatedUIMessage array', async () => {
      const mockChatId = createId();
      const mockMessages = [
        buildChatMessage({
          role: 'user',
          parts: [
            {
              type: 'text',
              text: 'First message',
            },
          ],
          createdAt: new Date('2025-01-01T10:00:00Z'),
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        }),
        buildChatMessage({
          role: 'assistant',
          parts: [
            {
              type: 'text',
              text: 'Response message',
            },
          ],
          createdAt: new Date('2025-01-01T10:01:00Z'),
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        }),
      ];

      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue(
        mockMessages
      );

      const result = await service.loadHistory(mockChatId);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        id: mockMessages[0].id,
        role: 'user',
        metadata: {
          createdAt: mockMessages[0].createdAt,
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        },
        parts: mockMessages[0].parts,
      });
      expect(result[1]).toEqual({
        id: mockMessages[1].id,
        role: 'assistant',
        metadata: {
          createdAt: mockMessages[1].createdAt,
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        },
        parts: mockMessages[1].parts,
      });

      expect(bindings.prisma.chatMessage.findMany).toHaveBeenCalledWith({
        where: {
          quizChatId: mockChatId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      });
    });

    it('returns empty array when no messages exist', async () => {
      const mockChatId = createId();

      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue([]);

      const result = await service.loadHistory(mockChatId);

      expect(result).toEqual([]);
      expect(bindings.prisma.chatMessage.findMany).toHaveBeenCalledWith({
        where: {
          quizChatId: mockChatId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      });
    });

    it('throws AppError when database query fails', async () => {
      const mockChatId = createId();

      vi.mocked(bindings.prisma.chatMessage.findMany).mockRejectedValue(
        new Error('Database connection error')
      );

      await expect(service.loadHistory(mockChatId)).rejects.toThrow(
        'Failed to load history'
      );
    });

    it('preserves message order by createdAt', async () => {
      const mockChatId = createId();
      const mockMessages = [
        buildChatMessage({
          role: 'user',
          parts: [{ type: 'text', text: 'First' }],
          createdAt: new Date('2025-01-01T10:00:00Z'),
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        }),
        buildChatMessage({
          role: 'assistant',
          parts: [{ type: 'text', text: 'Second' }],
          createdAt: new Date('2025-01-01T10:01:00Z'),
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        }),
        buildChatMessage({
          role: 'user',
          parts: [{ type: 'text', text: 'Third' }],
          createdAt: new Date('2025-01-01T10:02:00Z'),
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        }),
      ];

      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue(
        mockMessages
      );

      const result = await service.loadHistory(mockChatId);

      expect(result).toHaveLength(3);
      expect(result[0].parts[0]).toMatchObject({
        type: 'text',
        text: 'First',
      });
      expect(result[1].parts[0]).toMatchObject({
        type: 'text',
        text: 'Second',
      });
      expect(result[2].parts[0]).toMatchObject({
        type: 'text',
        text: 'Third',
      });
    });

    it('handles complex message parts correctly', async () => {
      const mockChatId = createId();
      const mockMessages = [
        buildChatMessage({
          role: 'assistant',
          parts: [
            {
              type: 'text',
              text: 'Here is information from:',
            },
            {
              type: 'source-document',
              sourceId: 'doc-1',
              mediaType: 'application/pdf',
              title: 'Research Paper',
              filename: 'paper.pdf',
            },
            {
              type: 'file',
              mediaType: 'image/png',
              filename: 'chart.png',
              url: 'https://example.com/chart.png',
            },
          ],
          createdAt: new Date(),
          quizChatId: mockChatId,
          isSystemMessage: false,
          partialMessage: false,
        }),
      ];

      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue(
        mockMessages
      );

      const result = await service.loadHistory(mockChatId);

      expect(result[0].parts).toHaveLength(3);
      expect(result[0].parts[1]).toMatchObject({
        type: 'source-document',
        sourceId: 'doc-1',
        mediaType: 'application/pdf',
      });
      expect(result[0].parts[2]).toMatchObject({
        type: 'file',
        mediaType: 'image/png',
        url: 'https://example.com/chart.png',
      });
    });
  });

  describe('prepareStreamingContext', () => {
    it('prepares context with quiz and chat using StreamService', async () => {
      const mockBundle = buildQuizChatBundle();
      const mockHistory: ValidatedUIMessage[] = [];
      const mockContext: StreamingContext = {
        chatId: mockBundle.quizChats[0].id,
        quiz: mockBundle.quiz,
        history: mockHistory,
      };

      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue([]);
      mockStreamService.createStreamingContext.mockReturnValue(mockContext);

      const result = await service.prepareStreamingContext(mockBundle.quiz.id);

      expect(mockStreamService.createStreamingContext).toHaveBeenCalledWith(
        mockBundle.quizChats[0].id,
        mockBundle.quiz,
        mockHistory
      );
      expect(result).toBe(mockContext);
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
              text: expect.stringContaining("Changed title to 'New Title'"),
            }),
          ]),
          isSystemMessage: true,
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
              text: expect.stringContaining("Changed title to 'New'"),
            }),
          ]),
          isSystemMessage: true,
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
      const mockInput = buildPersistMessageInput();
      const mockStream = new ReadableStream();
      const mockContext: StreamingContext = {
        chatId: mockBundle.quizChats[0].id,
        quiz: mockBundle.quiz,
        history: [],
      };
      const mockPersistedMessages: ValidatedUIMessage[] = [
        {
          id: 'saved-msg-id',
          role: 'user',
          parts: mockInput.parts,
          metadata: {
            createdAt: new Date(),
            quizChatId: mockBundle.quizChats[0].id,
            isSystemMessage: false,
            partialMessage: false,
          },
        },
      ];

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
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue([]);
      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue({
        id: 'saved-msg-id',
        role: 'user',
        parts: mockInput.parts,
        createdAt: new Date(),
        quizChatId: mockBundle.quizChats[0].id,
        isSystemMessage: false,
        partialMessage: false,
      });

      mockStreamService.createStreamingContext.mockReturnValue(mockContext);
      mockStreamService.prepareMessages.mockResolvedValue([mockInput]);
      mockStreamService.streamFromLLM.mockResolvedValue(mockStream);

      const result = await service.streamResponse(
        mockBundle.quiz.id,
        mockInput
      );

      expect(result).toBe(mockStream);
      expect(mockStreamService.prepareMessages).toHaveBeenCalledWith(
        mockContext,
        mockInput
      );
      expect(mockStreamService.streamFromLLM).toHaveBeenCalledWith(
        mockContext,
        mockPersistedMessages,
        undefined
      );
    });

    it('handles streaming errors', async () => {
      const mockBundle = buildQuizChatBundle();
      const mockInput = buildPersistMessageInput();
      const mockError = new Error('Stream failed');

      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: true },
      } as unknown as GenerateObjectResult<JSONValue>);
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue([]);

      mockStreamService.createStreamingContext.mockImplementation(() => {
        throw mockError;
      });

      await expect(
        service.streamResponse(mockBundle.quiz.id, mockInput)
      ).rejects.toThrow(mockError);

      expect(bindings.logger.error).toHaveBeenCalledWith(
        { error: mockError, quizId: mockBundle.quiz.id },
        'Stream response error'
      );
    });
  });
});
