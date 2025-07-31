import type { Logger } from '$/core/infrastructure/logger';
import { safe } from '$/core/infrastructure/safe';
import type { LLMs } from '$/core/services/llms';
import type { Quiz } from '$/generated/prisma/client';
import type { LanguageModelV2 } from '@ai-sdk/provider';
import { createId } from '@paralleldrive/cuid2';
import { convertToModelMessages, streamText } from 'ai';
import { initialUserMessage, systemMessage } from './chat.prompts';
import type {
  PersistMessageInput,
  ValidatedUIMessage,
} from './message.schemas';

export interface StreamingContext {
  chatId: string;
  quiz: Quiz;
  history: ValidatedUIMessage[];
}

interface StreamServiceDependencies {
  logger: Logger;
  llms: LLMs;
  loadHistory: (quizChatId: string) => Promise<ValidatedUIMessage[]>;
  saveMessage: (message: PersistMessageInput) => Promise<ValidatedUIMessage>;
}

/**
 * Stream Service for AI SDK v5
 *
 * Handles the streaming-specific logic for chat interactions:
 * - Streaming context preparation
 * - Message preparation for LLM
 * - LLM streaming and response handling
 */
export class StreamService {
  private smallModel: LanguageModelV2;
  private mediumModel: LanguageModelV2;

  constructor(private deps: StreamServiceDependencies) {
    // Initialize AI models
    this.smallModel =
      this.deps.llms.google['gemini-2.5-flash-lite-preview-06-17'] ??
      this.deps.llms.openai['gpt-4.1-mini'];
    this.mediumModel =
      this.deps.llms.google['gemini-2.5-flash-preview-05-20'] ??
      this.deps.llms.openai['gpt-4.1-mini'];
  }

  /**
   * Prepare messages for persistence and LLM call
   */
  async prepareMessages(
    context: StreamingContext,
    userMessage: PersistMessageInput
  ): Promise<PersistMessageInput[]> {
    this.deps.logger.debug(
      { chatId: context.chatId },
      'Preparing messages for stream'
    );

    const messagesToPersist: PersistMessageInput[] = [];

    // Add initial system message if this is the first interaction
    if (context.history.length === 0) {
      const initialContent = this.buildInitialSystemMessage(context.quiz);

      messagesToPersist.push({
        id: createId(),
        quizChatId: context.chatId,
        role: 'user',
        parts: [
          {
            type: 'text',
            text: initialContent,
            providerMetadata: {},
          },
        ],
        isSystemMessage: true,
      });
    }

    messagesToPersist.push(userMessage);

    return messagesToPersist;
  }

  /**
   * Build initial system message for quiz context
   */
  private buildInitialSystemMessage(quiz: Quiz): string {
    return initialUserMessage({
      title: quiz.title,
      campaignObjective: quiz.campaignObjective,
      quizObjective: quiz.quizObjective,
      targetAudience: quiz.targetAudience,
    });
  }

  /**
   * Transform messages for LLM consumption
   * Adds system prefix to system messages for better context
   */
  private transformMessagesForLLM(
    messages: ValidatedUIMessage[]
  ): ValidatedUIMessage[] {
    return messages.map(msg => {
      if (msg.metadata?.isSystemMessage) {
        return {
          ...msg,
          parts: msg.parts.map(part =>
            part.type === 'text'
              ? { ...part, text: `*System Message: ${part.text}*` }
              : part
          ),
        };
      }
      return msg;
    });
  }

  /**
   * Stream response from LLM with proper error handling
   */
  async streamFromLLM(
    context: StreamingContext,
    validatedUserMessages: ValidatedUIMessage[]
  ) {
    this.deps.logger.debug({ chatId: context.chatId }, 'Starting LLM stream');

    // Combine history and new messages
    const allMessages = [...context.history, ...validatedUserMessages];

    // Transform messages to add system prefix for LLM context
    const transformedMessages = this.transformMessagesForLLM(allMessages);
    const messages = convertToModelMessages(transformedMessages);

    // Import systemMessage from prompts
    const result = streamText({
      model: this.mediumModel,
      messages,
      system: systemMessage,
      onError: error => {
        this.deps.logger.error(
          { error, chatId: context.chatId },
          'LLM streaming error'
        );
      },
    });

    return result.toUIMessageStreamResponse<ValidatedUIMessage>({
      generateMessageId: () => createId(),
      messageMetadata: ({ part }) => {
        if (part.type === 'start') {
          return {
            createdAt: new Date(),
            quizChatId: context.chatId,
          };
        }
      },
      onFinish: async ({ responseMessage }) => {
        const [ok, savedMessage] = await safe(
          this.deps.saveMessage({
            id: responseMessage.id,
            quizChatId: context.chatId,
            role: responseMessage.role,
            parts: responseMessage.parts,
          })
        );

        if (!ok) {
          this.deps.logger.error(
            savedMessage,
            'Failed to save assistant message'
          );
        }
      },
    });
  }

  /**
   * Create streaming context from provided data
   */
  createStreamingContext(
    chatId: string,
    quiz: Quiz,
    history: ValidatedUIMessage[]
  ): StreamingContext {
    return {
      chatId,
      quiz,
      history,
    };
  }
}
