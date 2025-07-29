import {
  AppError,
  NotFoundError,
  ValidationError,
} from '$/core/infrastructure/errors';
import type { Logger } from '$/core/infrastructure/logger';
import { safe } from '$/core/infrastructure/safe';
import type { LLMs } from '$/core/services/llms';
import type { PrismaClient, User } from '$/generated/prisma/client';
import type { LanguageModelV2 } from '@ai-sdk/provider';
import { createId } from '@paralleldrive/cuid2';
import { convertToModelMessages, generateObject, streamText } from 'ai';
import {
  deltaMessage,
  guardPrompt,
  initialUserMessage,
  systemMessage,
} from './chat.prompts';
import { GuardResponseSchema } from './chat.schemas';
import {
  type PersistMessageInput,
  type ValidatedUIMessage,
  type ValidatedUIMessagePart,
  persistMessageInputSchema,
} from './message.schemas';
import type { Quiz, QuizSettings } from './quiz.schemas';

interface StreamingContext {
  chatId: string;
  quiz: Quiz;
  history: ValidatedUIMessage[];
}

/**
 * Chat Service for AI SDK v5
 *
 * Handles chat operations with clear separation between:
 * - Quiz logic (ownership, settings)
 * - Chat logic (messages, streaming)
 * - Database operations (save/load with proper typing)
 */
export class ChatService {
  private smallModel: LanguageModelV2;
  private mediumModel: LanguageModelV2;

  constructor(
    private prisma: PrismaClient,
    private logger: Logger,
    private llms: LLMs,
    private user: User,
    private activeBusinessProfileId: string
  ) {
    // Initialize AI models
    this.smallModel =
      this.llms.google['gemini-2.5-flash-lite-preview-06-17'] ??
      this.llms.openai['gpt-4.1-mini'];
    this.mediumModel =
      this.llms.google['gemini-2.5-flash-preview-05-20'] ??
      this.llms.openai['gpt-4.1-mini'];
  }

  // =====================================================================
  // PLACEHOLDER METHODS (TO BE IMPLEMENTED LAST)
  // =====================================================================

  /**
   * Saves a message to the database
   * @returns ValidatedUIMessage
   */
  async saveMessage(input: PersistMessageInput): Promise<ValidatedUIMessage> {
    this.logger.debug(
      { quizChatId: input.quizChatId },
      'Saving message to database'
    );

    /**
     * A lot of magic happens on this line.
     * The `persistMessageInputSchema` is a Zod schema validates everything, including the deeply
     * nested and complicated 'parts' array.
     * If anything like the `role` or parts array is in an invalid state, the parse will fail.
     */
    const [parseOk, validatedInput] = await safe(
      persistMessageInputSchema.parseAsync(input)
    );

    if (!parseOk) {
      throw new ValidationError(
        `Invalid message input: ${validatedInput.message}`
      );
    }

    // Use provided ID or generate a new one
    const messageId = validatedInput.id ?? createId();

    const [saveOk, savedMessage] = await safe(
      this.prisma.chatMessage.create({
        data: {
          ...validatedInput,
          id: messageId,
        },
      })
    );

    if (!saveOk) {
      this.logger.error(savedMessage, 'Failed to save message');
      throw new AppError('MESSAGE_SAVE_FAILED', 'Failed to save message');
    }

    // Since we did a thorough safeParse above, we can confidently cast the message to the correct type.
    return {
      id: savedMessage.id,
      role: savedMessage.role as 'system' | 'user' | 'assistant',
      metadata: {
        createdAt: savedMessage.createdAt,
        quizChatId: savedMessage.quizChatId,
      },
      parts: savedMessage.parts as ValidatedUIMessagePart[],
    };
  }

  /**
   * Load chat history from database and convert to ValidatedUIMessage array
   * @returns ValidatedUIMessage[]
   */
  async loadHistory(quizChatId: string): Promise<ValidatedUIMessage[]> {
    this.logger.debug({ quizChatId }, 'Loading chat history from database');

    const [ok, messages] = await safe(
      this.prisma.chatMessage.findMany({
        where: {
          quizChatId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      })
    );

    if (!ok) {
      this.logger.error(messages, 'Failed to load history');
      throw new AppError('FAILED_TO_LOAD_HISTORY', 'Failed to load history');
    }

    // When we persist messages using the `saveMessage` method, we ensure at runtime that all fields
    // are in the correct shape. Thus, we can confidently cast the message to the correct type.
    const transformed = messages.map(message => ({
      id: message.id,
      role: message.role as 'system' | 'user' | 'assistant',
      metadata: {
        createdAt: message.createdAt,
        quizChatId: message.quizChatId,
      },
      parts: message.parts as ValidatedUIMessagePart[],
    }));

    return transformed;
  }

  // =====================================================================
  // QUIZ OWNERSHIP & VERIFICATION UTILITIES
  // =====================================================================

  /**
   * Verify quiz exists and belongs to current user/business profile
   */
  private async verifyQuizOwnership(quizId: string): Promise<Quiz> {
    const [ok, quiz] = await safe(
      this.prisma.quiz.findUnique({
        where: {
          id: quizId,
          userId: this.user.id,
          businessProfileId: this.activeBusinessProfileId,
        },
      })
    );

    if (!ok) {
      throw new AppError(
        'QUIZ_VERIFICATION_FAILED',
        'Failed to verify quiz ownership'
      );
    }
    if (!quiz) {
      throw new NotFoundError('Quiz');
    }

    return quiz;
  }

  // =====================================================================
  // ACTIVE CHAT MANAGEMENT
  // =====================================================================

  /**
   * Ensure only one active chat exists for a quiz
   * Get existing active chat or create a new one
   */
  async ensureActiveChat(quizId: string) {
    this.logger.debug({ quizId }, 'Ensuring active chat for quiz');

    // First verify quiz ownership
    await this.verifyQuizOwnership(quizId);

    // Look for existing active chat
    const [findOk, existingChat] = await safe(
      this.prisma.quizChat.findFirst({
        where: {
          quizId,
          isActive: true,
          quiz: {
            userId: this.user.id,
            businessProfileId: this.activeBusinessProfileId,
          },
        },
      })
    );

    if (!findOk) {
      throw new AppError('ACTIVE_CHAT_NOT_FOUND', 'Failed to find active chat');
    }

    if (existingChat) {
      return existingChat;
    }

    // No active chat found, create a new one
    return this.createNewActiveChat(quizId);
  }

  /**
   * Create a new active chat, ensuring previous chats are deactivated
   */
  private async createNewActiveChat(quizId: string) {
    this.logger.debug({ quizId }, 'Creating new active chat');

    // Deactivate any existing chats first
    await this.deactivatePreviousChats(quizId);

    // Create new active chat
    const [createOk, newChat] = await safe(
      this.prisma.quizChat.create({
        data: {
          quizId,
          isActive: true,
        },
      })
    );

    if (!createOk) {
      throw new AppError(
        'CHAT_CREATION_FAILED',
        'Failed to create new active chat'
      );
    }

    return newChat;
  }

  /**
   * Deactivate all previous chats for a quiz to maintain single active chat constraint
   */
  private async deactivatePreviousChats(quizId: string): Promise<void> {
    const [ok, result] = await safe(
      this.prisma.quizChat.updateMany({
        where: {
          quizId,
          isActive: true,
        },
        data: {
          isActive: false,
        },
      })
    );

    if (!ok) {
      throw new AppError(
        'PREVIOUS_CHATS_DEACTIVATION_FAILED',
        'Failed to deactivate previous chats'
      );
    }

    if (result.count > 0) {
      this.logger.debug(
        { quizId, deactivatedCount: result.count },
        'Deactivated previous chats'
      );
    }
  }

  // =====================================================================
  // INPUT VALIDATION & DELTA HANDLING
  // =====================================================================

  /**
   * Validate UIMessage structure and content using Zod schemas and AI guard
   * @throws ValidationError if message is invalid
   */
  async validateUserMessage(userMessage: PersistMessageInput): Promise<void> {
    // Use Zod schema validation instead of manual checks
    const parseResult = persistMessageInputSchema.safeParse(userMessage);
    if (!parseResult.success) {
      throw new ValidationError(
        `Invalid message structure: ${parseResult.error.message}`
      );
    }

    // Extract text content for guard validation
    const textParts = userMessage.parts
      .filter(part => part.type === 'text')
      .map(part => part.text)
      .filter(text => text.trim())
      .join('\n\n');

    if (textParts.trim()) {
      await this.validateTextContent(textParts);
    }

    return;
  }

  /**
   * Validate text content using AI guard model
   */
  private async validateTextContent(content: string): Promise<void> {
    const prompt = guardPrompt(content);

    const [ok, result] = await safe(
      generateObject({
        model: this.smallModel,
        prompt,
        temperature: 0.1,
        schema: GuardResponseSchema,
      })
    );

    if (!ok) {
      throw result; // AppError
    }

    const { object: guard } = result;

    if (!guard.isAppropriate) {
      throw new ValidationError(
        `Input rejected: ${guard.reason ?? 'Inappropriate content'}`
      );
    }
  }

  /**
   * Add delta message when user manually edits quiz settings
   * Only persists if chat has started (has history)
   */
  async addDeltaMessage(
    quizId: string,
    deltas: Partial<QuizSettings>
  ): Promise<void> {
    if (Object.keys(deltas).length === 0) {
      throw new ValidationError('No deltas provided');
    }

    const chat = await this.ensureActiveChat(quizId);
    const history = await this.loadHistory(chat.id);

    // Skip delta if chat hasn't started yet (no history)
    if (history.length === 0) {
      this.logger.debug(
        { quizId },
        'Skipping delta persist; no chat started, using snapshot'
      );
      return;
    }

    // Create delta message using existing prompt function
    const deltaContent = deltaMessage(deltas);
    const deltaInput: PersistMessageInput = {
      id: createId(),
      quizChatId: chat.id,
      role: 'user',
      parts: [
        {
          type: 'text',
          text: deltaContent,
          providerMetadata: {},
        },
      ],
    };

    await this.saveMessage(deltaInput);
  }

  // =====================================================================
  // STREAMING ARCHITECTURE
  // =====================================================================

  /**
   * Prepare streaming context with chat, quiz, and history
   */
  async prepareStreamingContext(quizId: string): Promise<StreamingContext> {
    this.logger.debug({ quizId }, 'Preparing streaming context');

    // Get quiz and active chat
    const quiz = await this.verifyQuizOwnership(quizId);
    const chat = await this.ensureActiveChat(quizId);
    const history = await this.loadHistory(chat.id);

    return {
      chatId: chat.id,
      quiz,
      history,
    };
  }

  /**
   * Prepare messages for persistence and LLM call
   */
  async prepareMessages(
    context: StreamingContext,
    userMessage: PersistMessageInput
  ): Promise<PersistMessageInput[]> {
    this.logger.debug(
      { chatId: context.chatId },
      'Preparing messages for stream'
    );

    const messagesToPersist: PersistMessageInput[] = [];

    // Add initial system message if this is the first interaction
    if (context.history.length === 0) {
      const initialContent = `*System Message: ${this.buildInitialSystemMessage(context.quiz)}*`;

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
   * Persist multiple messages to database
   */
  async persistMessages(
    messages: PersistMessageInput[]
  ): Promise<ValidatedUIMessage[]> {
    this.logger.debug(
      { count: messages.length },
      'Persisting messages to database'
    );

    const persistedMessages = await Promise.all(
      messages.map(message => this.saveMessage(message))
    );

    return persistedMessages;
  }

  // =====================================================================
  // PUBLIC API METHODS
  // =====================================================================

  /**
   * Get quiz information for chat context
   */
  async getQuizForChat(quizId: string): Promise<Quiz> {
    return this.verifyQuizOwnership(quizId);
  }

  /**
   * Get active chat for a quiz (creates one if none exists)
   */
  async getActiveChat(quizId: string) {
    return this.ensureActiveChat(quizId);
  }

  /**
   * Create a new chat for the quiz
   */
  async createNewChat(quizId: string) {
    this.logger.debug({ quizId }, 'Creating new chat for quiz');
    await this.verifyQuizOwnership(quizId);
    return this.createNewActiveChat(quizId);
  }

  /**
   * Stream response from LLM with proper error handling
   */
  async streamFromLLM(
    context: StreamingContext,
    validatedUserMessages: ValidatedUIMessage[]
  ) {
    this.logger.debug({ chatId: context.chatId }, 'Starting LLM stream');

    const messages = convertToModelMessages([
      ...context.history,
      ...validatedUserMessages,
    ]);

    // Import systemMessage from prompts
    const result = streamText({
      model: this.mediumModel,
      messages,
      system: systemMessage,
      onError: error => {
        this.logger.error(
          { error, chatId: context.chatId },
          'LLM streaming error'
        );
      },
    });

    return result.toUIMessageStreamResponse<ValidatedUIMessage>({
      generateMessageId: () => createId(),
      onFinish: async ({ responseMessage }) => {
        const [ok, savedMessage] = await safe(
          this.saveMessage({
            id: responseMessage.id,
            quizChatId: context.chatId,
            role: responseMessage.role,
            parts: responseMessage.parts,
          })
        );

        if (!ok) {
          this.logger.error(savedMessage, 'Failed to save assistant message');
        }
      },
    });
  }

  // Eventually, we'll add support for files + images
  async stringToPersistMessageInput(
    message: string,
    quizChatId: string
  ): Promise<PersistMessageInput> {
    return {
      id: createId(),
      quizChatId,
      role: 'user',
      parts: [
        {
          type: 'text',
          text: message,
        },
      ],
    };
  }

  /**
   * Main streaming entry point - handles full UIMessage from client
   * Phase-based architecture for maintainability
   */
  async streamResponse(quizId: string, userMessage: PersistMessageInput) {
    this.logger.debug({ quizId }, 'Starting chat response stream');

    /**
     * This is a case where we should use try/catch rather than safe().
     * The streaming process is complex, and we want to be able to handle errors gracefully at once rather than
     * branching into multiple error cases.
     * */
    try {
      // Phase 1: Input validation
      await this.validateUserMessage(userMessage);

      // Phase 2: Context preparation. This object contains history
      const context = await this.prepareStreamingContext(quizId);

      // Phase 3: Message preparation
      const messagesToPersist = await this.prepareMessages(
        context,
        userMessage
      );

      // Phase 4: Message persistence
      // This step is required to come before the LLM streaming, so that our database can generate the id for the message, as well as timestamps.
      const persistedUserMessages =
        await this.persistMessages(messagesToPersist);

      // Phase 5: LLM streaming with response persistence. Feed it history + newly saved messages.
      return this.streamFromLLM(context, persistedUserMessages);
    } catch (error) {
      this.logger.error({ error, quizId }, 'Stream response error');
      throw error;
    }
  }
}
