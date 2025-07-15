import {
  buildChatMessage,
  buildQuizChat,
  buildQuizChatBundle,
} from '$/../test/factories/quiz-chat.factory';
import { createTestUser } from '$/../test/factories/user.factory';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { NotFoundError, ValidationError } from '$/core/infrastructure/errors';
import type { User } from '$/generated/prisma/client';
import type { Prisma } from '$/generated/prisma/client';
import {
  type GenerateObjectResult,
  type JSONValue,
  type StreamTextResult,
  type ToolSet,
  generateObject,
  streamText,
} from 'ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PersistMessageInput } from '../chat.schemas';
import { ChatService } from '../chat.service';
import type { QuizSettings } from '../quiz.schemas';

type QuizChatWithQuiz = Prisma.QuizChatGetPayload<{
  include: {
    quiz: {
      select: {
        userId: true;
        businessProfileId: true;
      };
    };
  };
}>;

vi.mock('ai', () => ({
  generateObject: vi.fn(),
  streamText: vi.fn(),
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
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(null);
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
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

  describe('persistMessage', () => {
    it('persists message after verifying chat', async () => {
      const mockBundle = buildQuizChatBundle();
      const input: PersistMessageInput = {
        quizChatId: mockBundle.quizChats[0].id,
        role: 'user',
        content: 'Hello',
      };

      const mockChatWithQuiz: QuizChatWithQuiz = {
        ...mockBundle.quizChats[0],
        quiz: {
          userId: user.id,
          businessProfileId: businessProfileId,
        },
      };

      vi.mocked(bindings.prisma.quizChat.findUnique).mockResolvedValue(
        mockChatWithQuiz
      );
      const mockMessage = buildChatMessage({ ...input });
      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockMessage
      );

      const result = await service.persistMessage(input);
      expect(result).toEqual(mockMessage);
      expect(bindings.prisma.chatMessage.create).toHaveBeenCalledWith({
        data: {
          quizChatId: input.quizChatId,
          role: input.role,
          content: input.content,
          metadata: {},
        },
      });
    });

    it('throws if chat not found or mismatched', async () => {
      const input: PersistMessageInput = {
        quizChatId: 'chat123',
        role: 'user',
        content: 'Hello',
      };
      vi.mocked(bindings.prisma.quizChat.findUnique).mockResolvedValue(null);

      await expect(service.persistMessage(input)).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('checkInput', () => {
    it('returns appropriate response on accept', async () => {
      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: true },
      } as unknown as GenerateObjectResult<JSONValue>);

      const result = await service.checkInput('Valid quiz question?');
      expect(result).toEqual({ isAppropriate: true });
    });

    it('throws ValidationError on reject', async () => {
      vi.mocked(generateObject).mockResolvedValue({
        object: { isAppropriate: false, reason: 'Offensive' },
      } as unknown as GenerateObjectResult<JSONValue>);

      await expect(service.checkInput('Bad content')).rejects.toThrow(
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
      const result = service.buildSystemPrompt(settings);
      expect(result).toContain('<title>Test</title>');
      // etc for others
    });

    it('handles missing with defaults', () => {
      const result = service.buildSystemPrompt({
        title: '',
        campaignObjective: '',
        quizObjective: '',
        targetAudience: '',
      });
      expect(result).toContain('<title>Untitled Quiz</title>');
    });
  });

  describe('loadHistory', () => {
    it('loads sorted messages for chat', async () => {
      const mockBundle = buildQuizChatBundle({ messagesPerChat: 3 });
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue(
        mockBundle.messagesByChat[0]
      );

      const result = await service.loadHistory(mockBundle.quizChats[0].id);
      expect(result).toEqual(mockBundle.messagesByChat[0]);
      expect(bindings.prisma.chatMessage.findMany).toHaveBeenCalledWith({
        where: { quizChatId: mockBundle.quizChats[0].id },
        orderBy: { createdAt: 'asc' },
      });
    });
  });

  describe('loadHistory', () => {
    it('loads sorted messages for chat', async () => {
      const mockBundle = buildQuizChatBundle({ messagesPerChat: 3 });
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue(
        mockBundle.messagesByChat[0]
      );

      const result = await service.loadHistory(mockBundle.quizChats[0].id);
      expect(result).toEqual(mockBundle.messagesByChat[0]);
      expect(bindings.prisma.chatMessage.findMany).toHaveBeenCalledWith({
        where: { quizChatId: mockBundle.quizChats[0].id },
        orderBy: { createdAt: 'asc' },
      });
    });
  });

  describe('buildFullPrompt', () => {
    it('builds with system, history, user (deltas in history)', () => {
      const history = [
        buildChatMessage({ role: 'user', content: '*System Message: Delta*' }), // Simulated persisted delta
        buildChatMessage({ role: 'assistant', content: 'Resp' }),
      ];
      const userContent = 'Msg';

      const result = service.buildFullPrompt(history, userContent);
      expect(result.length).toBe(3); // 2 history + user
      expect(result[0].role).toBe('user');
      expect(result[0].content).toContain('*System Message: Delta*');
    });
  });

  describe('addDeltaMessage', () => {
    it('adds/persists delta as prefixed user', async () => {
      const mockBundle = buildQuizChatBundle();
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );

      const mockChatWithQuiz: QuizChatWithQuiz = {
        ...mockBundle.quizChats[0],
        quiz: {
          userId: user.id,
          businessProfileId: businessProfileId,
        },
      };
      vi.mocked(bindings.prisma.quizChat.findUnique).mockResolvedValue(
        mockChatWithQuiz
      );

      const deltas = { title: 'New' };
      const mockMessage = buildChatMessage({
        role: 'user',
        content: 'test content',
      });
      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockMessage
      );
      service.loadHistory = vi.fn().mockResolvedValue([mockMessage]);

      const result = await service.addDeltaMessage(mockBundle.quiz.id, deltas);
      expect(result).toEqual(mockMessage);
      expect(bindings.prisma.chatMessage.create).toHaveBeenCalledWith({
        data: {
          quizChatId: mockBundle.quizChats[0].id,
          role: 'user',
          content: expect.stringContaining(
            "*System Message: User updated quiz settings: changed title to 'New'*"
          ),
          metadata: { type: 'delta' },
        },
      });
    });

    it('throws if no deltas', async () => {
      await expect(service.addDeltaMessage('quiz123', {})).rejects.toThrow(
        ValidationError
      );
    });

    it('creates new chat if none', async () => {
      const mockBundle = buildQuizChatBundle({ chatCount: 0 });
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(null);
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      const mockNewChat = buildQuizChat({ quizId: mockBundle.quiz.id });
      vi.mocked(bindings.prisma.quizChat.create).mockResolvedValue(mockNewChat);

      const mockChatWithQuiz: QuizChatWithQuiz = {
        ...mockNewChat,
        quiz: {
          userId: user.id,
          businessProfileId: businessProfileId,
        },
      };

      vi.mocked(bindings.prisma.quizChat.findUnique).mockResolvedValue(
        mockChatWithQuiz
      );

      const mockMessage = buildChatMessage();
      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockMessage
      );
      service.loadHistory = vi.fn().mockResolvedValue([mockMessage]);

      await service.addDeltaMessage(mockBundle.quiz.id, { title: 'Delta' });
      expect(bindings.prisma.quizChat.create).toHaveBeenCalled();
      expect(bindings.prisma.chatMessage.create).toHaveBeenCalled();
    });

    it('skips if chat empty', async () => {
      const mockBundle = buildQuizChatBundle({ messagesPerChat: 0 });
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue([]);

      const result = await service.addDeltaMessage(mockBundle.quiz.id, {
        title: 'Delta',
      });
      expect(result).toBeNull();
      expect(bindings.prisma.chatMessage.create).not.toHaveBeenCalled();
    });

    it('uses custom prefix for multiple deltas', async () => {
      const mockBundle = buildQuizChatBundle({ messagesPerChat: 1 });
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue([
        mockBundle.messages[0],
      ]);

      service.persistMessage = vi.fn();
      await service.addDeltaMessage(mockBundle.quiz.id, {
        title: 'New',
        campaignObjective: 'Y',
      });
      expect(service.persistMessage).toHaveBeenCalledWith({
        quizChatId: mockBundle.quizChats[0].id,
        role: 'user',
        metadata: { type: 'delta' },
        content: expect.stringContaining(
          "*System Message: User updated quiz settings: changed title to 'New' and changed campaignObjective to 'Y'*"
        ),
      });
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

  describe.skip('streamResponse', () => {
    it('streams response with persist user', async () => {
      const mockBundle = buildQuizChatBundle();
      vi.mocked(bindings.prisma.quizChat.findFirst).mockResolvedValue(
        mockBundle.quizChats[0]
      );
      vi.mocked(bindings.prisma.quiz.findUnique).mockResolvedValue(
        mockBundle.quiz
      );
      vi.mocked(bindings.prisma.chatMessage.findMany).mockResolvedValue([]);
      vi.mocked(bindings.prisma.chatMessage.create).mockResolvedValue(
        mockBundle.messages[0]
      );
      service.checkInput = vi.fn().mockResolvedValue({
        isAppropriate: true,
      });
      service.getActiveChat = vi
        .fn()
        .mockResolvedValue(mockBundle.quizChats[0]);
      service.getQuizForChat = vi.fn().mockResolvedValue(mockBundle.quiz);
      service.loadHistory = vi.fn().mockResolvedValue([]);
      service.persistMessage = vi.fn();
      const mockStream = new ReadableStream({
        start(c) {
          c.enqueue('Hello');
          c.enqueue(' ');
          c.enqueue('World');
          c.close();
        },
      }) as AsyncIterable<string> & ReadableStream<string>;
      vi.mocked(streamText).mockResolvedValue({
        textStream: mockStream,
      } as unknown as StreamTextResult<ToolSet, unknown>);

      const stream = await service.streamResponse(
        mockBundle.quiz.id,
        'This is a test message'
      );
      expect(stream).toBeInstanceOf(ReadableStream);

      const arr: string[] = [];
      // @ts-expect-error -  implement in next diff
      for await (const chunk of stream) {
        arr.push(chunk);
      }
      expect(arr.length).toBe(3);
      expect(arr).toEqual(['Hello', ' ', 'World']);
    });
  });
});
