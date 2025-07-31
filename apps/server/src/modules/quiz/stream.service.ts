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
   * Stream response from LLM with proper error handling and partial result capture
   */
  async streamFromLLM(
    context: StreamingContext,
    validatedUserMessages: ValidatedUIMessage[],
    abortSignal?: AbortSignal // Optional AbortSignal from the request
  ) {
    this.deps.logger.debug({ chatId: context.chatId }, 'Starting LLM stream');

    // Combine history and new messages
    const allMessages = [...context.history, ...validatedUserMessages];

    // Transform messages to add system prefix for LLM context
    const transformedMessages = this.transformMessagesForLLM(allMessages);
    const messages = convertToModelMessages(transformedMessages);

    // Generate message ID upfront for partial saves
    const messageId = createId();

    // Collect partial text from chunks (for abort handling)
    let partialText = '';

    const result = streamText({
      model: this.mediumModel,
      messages,
      system: systemMessage,
      onChunk: ({ chunk }) => {
        if (chunk.type === 'text-delta') {
          partialText += chunk.text;
        }
        // ! TODO Make sure this is implemented before launch
        // Extend for other chunk types (e.g., reasoning-delta) if needed
      },
      onError: error => {
        this.deps.logger.error(
          { error, chatId: context.chatId },
          'LLM streaming error'
        );
      },
    });

    const uiStream = result.toUIMessageStreamResponse<ValidatedUIMessage>({
      generateMessageId: () => messageId,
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

    // Handle client abort: Save partial message if chunks were received
    // Note that when the client aborts, the `onFinish` callback above is NOT called, so we must save the partial message here
    if (abortSignal) {
      abortSignal.addEventListener(
        'abort',
        async () => {
          this.deps.logger.debug(
            { chatId: context.chatId },
            'Stream aborted by client, saving partial message'
          );
          if (partialText.trim()) {
            const [ok, saved] = await safe(
              this.deps.saveMessage({
                id: messageId,
                quizChatId: context.chatId,
                role: 'assistant',
                parts: [
                  {
                    type: 'text',
                    text: partialText,
                    providerMetadata: {},
                  },
                ],
                partialMessage: true,
              })
            );
            if (!ok) {
              this.deps.logger.error(
                saved,
                'Failed to save partial message on abort'
              );
            }
          }
        },
        { once: true }
      );
    }

    return uiStream;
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
