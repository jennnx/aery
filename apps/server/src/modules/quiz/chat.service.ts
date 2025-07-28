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
import {
  type UIMessage,
  convertToModelMessages,
  generateObject,
  streamText,
} from 'ai';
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
  persistMessageInputSchema,
  validatedUiMessageSchema,
} from './message.schemas';
import type { Quiz, QuizSettings } from './quiz.schemas';

interface StreamingContext {
  chatId: string;
  quiz: Quiz;
  history: UIMessage[];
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
   * Save a message to the database using PersistMessageInput
   * TODO: Implement proper JSON field handling and type casting
   */
  async saveMessage(input: PersistMessageInput): Promise<ValidatedUIMessage> {
    this.logger.debug(
      { quizChatId: input.quizChatId },
      'Saving message to database'
    );

    // Validate input using Zod schema
    const [parseOk, validatedInput] = await safe(async () =>
      persistMessageInputSchema.parse(input)
    );

    if (!parseOk) {
      throw new ValidationError(
        `Invalid message input: ${validatedInput.message}`
      );
    }

    // TODO: Handle Prisma JSON field casting properly (parts field)
    // TODO: Generate proper ID and add createdAt during save

    throw new Error('saveMessage not implemented yet');
  }

  /**
   * Load chat history from database and convert to UIMessage array
   * TODO: Implement proper type casting from Prisma JSON to UIMessage
   */
  async loadHistory(quizChatId: string): Promise<UIMessage[]> {
    this.logger.debug({ quizChatId }, 'Loading chat history from database');

    // TODO: Query ChatMessage records ordered by createdAt
    // TODO: Parse JSON fields using schema validation
    // TODO: Cast to UIMessage array with proper type safety
    // TODO: Add database fields (createdAt, etc.) to message.metadata

    throw new Error('loadHistory not implemented yet');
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
      throw new AppError('Failed to verify quiz ownership', quiz.message);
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
      throw new AppError('Failed to find active chat', existingChat.message);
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
      throw new AppError('Failed to create new active chat', newChat.message);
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
      throw new AppError('Failed to deactivate previous chats', result.message);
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
   */
  async validateUserMessage(
    userMessage: UIMessage
  ): Promise<ValidatedUIMessage> {
    this.logger.debug({ messageId: userMessage.id }, 'Validating user message');

    // Use Zod schema validation instead of manual checks
    const parseResult = validatedUiMessageSchema.safeParse(userMessage);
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

    return parseResult.data;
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
    userMessage: ValidatedUIMessage
  ): Promise<{
    messagesToPersist: PersistMessageInput[];
  }> {
    this.logger.debug(
      { chatId: context.chatId },
      'Preparing messages for stream'
    );

    const messagesToPersist: PersistMessageInput[] = [];

    // Add initial system message if this is the first interaction
    if (context.history.length === 0) {
      const initialContent = `*System Message: ${this.buildInitialSystemMessage(context.quiz)}*`;

      messagesToPersist.push({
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

    // Add user message (convert UIMessage to PersistMessageInput)
    // Validate the input before adding to persist queue
    const userPersistInput: PersistMessageInput = {
      quizChatId: context.chatId,
      role: userMessage.role,
      parts: userMessage.parts,
    };

    // Validate with schema before persisting
    const [parseOk, parsedInput] = await safe(
      persistMessageInputSchema.parseAsync(userPersistInput)
    );

    if (!parseOk) {
      throw new ValidationError(
        `Invalid message format for persistence: ${parsedInput.message}`
      );
    }

    messagesToPersist.push(parsedInput);

    return { messagesToPersist };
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
      onFinish: () => {
        // TODO
        // this.saveMessage(assistantInput).catch(error => {
        //   this.logger.error(
        //     { error, chatId },
        //     'Failed to save assistant message'
        //   );
        // });
      },
      onError: error => {
        this.logger.error(
          { error, chatId: context.chatId },
          'LLM streaming error'
        );
      },
    });

    return result.toUIMessageStreamResponse();
  }

  /**
   * Main streaming entry point - handles full UIMessage from client
   * Phase-based architecture for maintainability
   */
  async streamResponse(quizId: string, userMessage: UIMessage) {
    this.logger.debug(
      { quizId, messageId: userMessage.id },
      'Starting chat response stream'
    );

    /**
     * This is a case where we should use try/catch rather than safe().
     * The streaming process is complex, and we want to be able to handle errors gracefully at once rather than
     * branching into multiple error cases.
     * */
    try {
      // Phase 1: Input validation
      const validatedUserMessage = await this.validateUserMessage(userMessage);

      // Phase 2: Context preparation
      const context = await this.prepareStreamingContext(quizId);

      // Phase 3: Message preparation
      const { messagesToPersist } = await this.prepareMessages(
        context,
        validatedUserMessage
      );

      // Phase 4: Message persistence
      // This step is required to come before the LLM streaming, so that our database can generate the id for the message, as well as timestamps.
      const persistedAndValidatedUserMessages =
        await this.persistMessages(messagesToPersist);

      // Phase 5: LLM streaming with response persistence
      return this.streamFromLLM(context, persistedAndValidatedUserMessages);
    } catch (error) {
      this.logger.error(
        { error, quizId, messageId: userMessage.id },
        'Stream response error'
      );
      throw error;
    }
  }
}
