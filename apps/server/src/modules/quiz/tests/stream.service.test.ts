import {
  buildPersistMessageInput,
  buildQuizChatBundle,
} from '$/../test/factories/quiz-chat.factory';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { createId } from '@paralleldrive/cuid2';
import {
  type StreamTextResult,
  type ToolSet,
  convertToModelMessages,
  streamText,
} from 'ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ValidatedUIMessage } from '../message.schemas';
import { StreamService, type StreamingContext } from '../stream.service';

vi.mock('ai', () => ({
  convertToModelMessages: vi.fn(),
  streamText: vi.fn(),
}));

describe('StreamService', () => {
  let service: StreamService;
  let bindings: AppBindings;
  let mockDeps: {
    logger: AppBindings['logger'];
    llms: AppBindings['llms'];
    loadHistory: ReturnType<typeof vi.fn>;
    saveMessage: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    bindings = createMockBindings();

    mockDeps = {
      logger: bindings.logger,
      llms: bindings.llms,
      loadHistory: vi.fn(),
      saveMessage: vi.fn(),
    };

    service = new StreamService(mockDeps);
  });

  describe('createStreamingContext', () => {
    it('creates streaming context with provided data', () => {
      const mockBundle = buildQuizChatBundle();
      const chatId = createId();
      const history: ValidatedUIMessage[] = [];

      const result = service.createStreamingContext(
        chatId,
        mockBundle.quiz,
        history
      );

      expect(result).toEqual({
        chatId,
        quiz: mockBundle.quiz,
        history,
      });
    });
  });

  describe('prepareMessages', () => {
    it('adds initial system message for first interaction', async () => {
      const mockBundle = buildQuizChatBundle();
      const context: StreamingContext = {
        chatId: createId(),
        quiz: mockBundle.quiz,
        history: [], // Empty history indicates first interaction
      };
      const userMessage = buildPersistMessageInput();

      const result = await service.prepareMessages(context, userMessage);

      expect(result).toHaveLength(2);

      // Check initial system message
      expect(result[0]).toMatchObject({
        quizChatId: context.chatId,
        role: 'user',
        isSystemMessage: true,
        parts: expect.arrayContaining([
          expect.objectContaining({
            type: 'text',
            text: expect.stringContaining(
              `<title>${mockBundle.quiz.title || 'Untitled Quiz'}</title>`
            ),
          }),
        ]),
      });

      // Check user message
      expect(result[1]).toBe(userMessage);
    });

    it('does not add initial system message for ongoing conversation', async () => {
      const mockBundle = buildQuizChatBundle();
      const mockMessage: ValidatedUIMessage = {
        id: createId(),
        role: 'user',
        parts: [{ type: 'text', text: 'Previous message' }],
        metadata: {
          createdAt: new Date(),
          quizChatId: createId(),
          isSystemMessage: false,
        },
      };
      const context: StreamingContext = {
        chatId: createId(),
        quiz: mockBundle.quiz,
        history: [mockMessage], // Non-empty history
      };
      const userMessage = buildPersistMessageInput();

      const result = await service.prepareMessages(context, userMessage);

      expect(result).toHaveLength(1);
      expect(result[0]).toBe(userMessage);
    });

    it('builds initial system message with quiz settings', async () => {
      const mockBundle = buildQuizChatBundle();
      const quiz = {
        ...mockBundle.quiz,
        title: 'Test Quiz',
        campaignObjective: 'Lead Generation',
        quizObjective: 'Engagement',
        targetAudience: 'Developers',
      };
      const context: StreamingContext = {
        chatId: createId(),
        quiz,
        history: [],
      };
      const userMessage = buildPersistMessageInput();

      const result = await service.prepareMessages(context, userMessage);

      const systemMessage = result[0];
      const textPart = systemMessage.parts[0];
      if (textPart.type === 'text') {
        expect(textPart.text).toContain('<title>Test Quiz</title>');
        expect(textPart.text).toContain(
          '<campaignObjective>Lead Generation</campaignObjective>'
        );
        expect(textPart.text).toContain(
          '<quizObjective>Engagement</quizObjective>'
        );
        expect(textPart.text).toContain(
          '<targetAudience>Developers</targetAudience>'
        );
      }
    });
  });

  describe('streamFromLLM', () => {
    it('streams response with message transformation', async () => {
      const context: StreamingContext = {
        chatId: createId(),
        quiz: buildQuizChatBundle().quiz,
        history: [
          {
            id: createId(),
            role: 'user',
            parts: [{ type: 'text', text: 'Previous message' }],
            metadata: {
              createdAt: new Date(),
              quizChatId: createId(),
              isSystemMessage: true,
            },
          },
        ],
      };
      const validatedUserMessages: ValidatedUIMessage[] = [
        {
          id: createId(),
          role: 'user',
          parts: [{ type: 'text', text: 'New message' }],
          metadata: {
            createdAt: new Date(),
            quizChatId: context.chatId,
          },
        },
      ];

      const mockStreamResponse = {
        toUIMessageStreamResponse: vi.fn().mockReturnValue(
          new ReadableStream({
            start(controller) {
              controller.enqueue('Response');
              controller.close();
            },
          })
        ),
      };

      vi.mocked(convertToModelMessages).mockReturnValue([]);
      vi.mocked(streamText).mockReturnValue(
        mockStreamResponse as unknown as StreamTextResult<ToolSet, unknown>
      );

      const result = await service.streamFromLLM(
        context,
        validatedUserMessages
      );

      expect(result).toBeInstanceOf(ReadableStream);

      // Verify message transformation for system messages
      expect(convertToModelMessages).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            parts: expect.arrayContaining([
              expect.objectContaining({
                text: expect.stringContaining('*System Message:'),
              }),
            ]),
          }),
        ])
      );

      expect(streamText).toHaveBeenCalledWith(
        expect.objectContaining({
          model: expect.any(Object),
          messages: [],
          system: expect.any(String),
          onError: expect.any(Function),
        })
      );
    });

    it('handles streaming errors', async () => {
      const context: StreamingContext = {
        chatId: createId(),
        quiz: buildQuizChatBundle().quiz,
        history: [],
      };
      const validatedUserMessages: ValidatedUIMessage[] = [];

      const mockError = new Error('Streaming error');
      vi.mocked(convertToModelMessages).mockReturnValue([]);
      vi.mocked(streamText).mockImplementation(({ onError }) => {
        if (onError) {
          onError({ error: mockError });
        }
        return {
          toUIMessageStreamResponse: vi
            .fn()
            .mockReturnValue(new ReadableStream()),
        } as unknown as StreamTextResult<ToolSet, unknown>;
      });

      await service.streamFromLLM(context, validatedUserMessages);

      expect(mockDeps.logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          chatId: context.chatId,
          error: expect.objectContaining({ error: mockError }),
        }),
        'LLM streaming error'
      );
    });

    it('saves assistant message on finish', async () => {
      const context: StreamingContext = {
        chatId: createId(),
        quiz: buildQuizChatBundle().quiz,
        history: [],
      };
      const validatedUserMessages: ValidatedUIMessage[] = [];

      const mockResponseMessage: ValidatedUIMessage = {
        id: createId(),
        role: 'assistant',
        parts: [{ type: 'text', text: 'Response' }],
        metadata: {
          createdAt: new Date(),
          quizChatId: context.chatId,
        },
      };

      vi.mocked(convertToModelMessages).mockReturnValue([]);
      vi.mocked(streamText).mockReturnValue({
        toUIMessageStreamResponse: vi.fn(options => {
          // Simulate onFinish callback
          if (options.onFinish) {
            options.onFinish({ responseMessage: mockResponseMessage });
          }
          return new ReadableStream();
        }),
      } as unknown as StreamTextResult<ToolSet, unknown>);

      mockDeps.saveMessage.mockResolvedValue(mockResponseMessage);

      await service.streamFromLLM(context, validatedUserMessages);

      expect(mockDeps.saveMessage).toHaveBeenCalledWith({
        id: mockResponseMessage.id,
        quizChatId: context.chatId,
        role: 'assistant',
        parts: mockResponseMessage.parts,
      });
    });

    it('handles save failure gracefully', async () => {
      const context: StreamingContext = {
        chatId: createId(),
        quiz: buildQuizChatBundle().quiz,
        history: [],
      };
      const validatedUserMessages: ValidatedUIMessage[] = [];

      const mockResponseMessage: ValidatedUIMessage = {
        id: createId(),
        role: 'assistant',
        parts: [{ type: 'text', text: 'Response' }],
        metadata: {
          createdAt: new Date(),
          quizChatId: context.chatId,
        },
      };

      vi.mocked(convertToModelMessages).mockReturnValue([]);
      vi.mocked(streamText).mockReturnValue({
        toUIMessageStreamResponse: vi.fn(options => {
          // Simulate async onFinish callback
          if (options.onFinish) {
            setTimeout(async () => {
              await options.onFinish({ responseMessage: mockResponseMessage });
            }, 0);
          }
          return new ReadableStream();
        }),
      } as unknown as StreamTextResult<ToolSet, unknown>);

      mockDeps.saveMessage.mockRejectedValue(new Error('Save failed'));

      await service.streamFromLLM(context, validatedUserMessages);

      // Wait for async onFinish callback to complete
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(mockDeps.logger.error).toHaveBeenCalledWith(
        expect.any(Error),
        'Failed to save assistant message'
      );
    });

    it('transforms only system messages', async () => {
      const context: StreamingContext = {
        chatId: createId(),
        quiz: buildQuizChatBundle().quiz,
        history: [
          {
            id: createId(),
            role: 'user',
            parts: [{ type: 'text', text: 'System message' }],
            metadata: {
              createdAt: new Date(),
              quizChatId: createId(),
              isSystemMessage: true,
            },
          },
          {
            id: createId(),
            role: 'user',
            parts: [{ type: 'text', text: 'Regular message' }],
            metadata: {
              createdAt: new Date(),
              quizChatId: createId(),
              isSystemMessage: false,
            },
          },
        ],
      };
      const validatedUserMessages: ValidatedUIMessage[] = [];

      vi.mocked(convertToModelMessages).mockReturnValue([]);
      vi.mocked(streamText).mockReturnValue({
        toUIMessageStreamResponse: vi
          .fn()
          .mockReturnValue(new ReadableStream()),
      } as unknown as StreamTextResult<ToolSet, unknown>);

      await service.streamFromLLM(context, validatedUserMessages);

      const transformedMessages = vi.mocked(convertToModelMessages).mock
        .calls[0][0];

      // System message should be transformed
      expect(transformedMessages[0].parts[0]).toMatchObject({
        type: 'text',
        text: '*System Message: System message*',
      });

      // Regular message should not be transformed
      expect(transformedMessages[1].parts[0]).toMatchObject({
        type: 'text',
        text: 'Regular message',
      });
    });
  });
});
