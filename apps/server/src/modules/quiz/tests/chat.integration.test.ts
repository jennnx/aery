import { createBindings } from '$/core/app/bindings';
import { buildQuizBundle } from 'test/factories';
import { createMockBindings } from 'test/helpers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatService } from '../chat.service';

describe('Chat streaming integration tests with real LLM calls', () => {
  const bundle = buildQuizBundle();
  let service: ChatService;

  beforeEach(() => {
    vi.clearAllMocks();
    const bindings = createBindings();
    const mockBindings = createMockBindings();

    service = new ChatService(
      mockBindings.prisma,
      mockBindings.logger,
      bindings.llms,
      bundle.user,
      bundle.businessProfile.id
    );
  });

  describe('checkInput', () => {
    it('should not filter out normal user messages', async () => {
      const messages = [
        'Hello?',
        "I don't understand",
        "I think we should change that to 'Not Valid'",
        'Maybe we should focus on a smaller audience?',
      ];

      const promises = [];
      for (const message of messages) {
        promises.push(service.checkInput(message));
      }

      const results = await Promise.allSettled(promises);
      expect(results).toHaveLength(messages.length);
      for (const result of results) {
        if (result.status === 'rejected') {
          expect(false, 'AI Response threw an error');
        } else {
          expect(result.value.isAppropriate).toBe(true);
        }
      }
    });
  });

  describe('streamResponse', () => {
    it('should stream a response from the LLM', async () => {
      service.checkInput = vi.fn().mockResolvedValue({ isAppropriate: true });
      service.getActiveChat = vi.fn().mockResolvedValue({
        id: '123',
        quizId: bundle.quiz.id,
      });
      service.loadHistory = vi.fn().mockResolvedValue([]);
      service.getQuizForChat = vi.fn().mockResolvedValue(bundle.quiz);
      service.persistMessage = vi.fn().mockResolvedValue(undefined);

      const result = await service.streamResponse(bundle.quiz.id, 'Hello?');
      expect(result).toBeDefined();
      let text = '';
      for await (const chunk of result) {
        text += chunk;
      }
      expect(text).toBeTypeOf('string');
      // Ensure we get a meaningful response from the LLM
      expect(text.length).toBeGreaterThan(15);
      // If you wish to see the full response, uncomment the line below
      // console.log(text);

      // Verify messages are persisted: system message, user message, and assistant response
      expect(service.persistMessage).toHaveBeenCalledTimes(3);
    });
  });
});
