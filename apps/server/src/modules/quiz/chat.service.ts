import {
  AppError,
  NotFoundError,
  ValidationError,
} from '$/core/infrastructure/errors';
import type { Logger } from '$/core/infrastructure/logger';
import { safe } from '$/core/infrastructure/safe';
import type { LLMs } from '$/core/services/llms';
import type { PrismaClient, User } from '$/generated/prisma/client';
import type { ChatMessage, QuizChat } from '$/generated/prisma/zod'; // Generated Zod/Types for models
import type { LanguageModelV1 } from '@ai-sdk/provider';
import { generateObject, streamText } from 'ai';
import type { CoreMessage } from 'ai';
import {
  type GuardResponse,
  GuardResponseSchema,
  type PersistMessageInput,
} from './chat.schemas';
import type { Quiz, QuizSettings } from './quiz.schemas';
import {
  guardPrompt,
  initialUserMessage,
  deltaMessage,
  systemMessage,
} from './chat.prompts';

export class ChatService {
  private smallModel: LanguageModelV1;
  private mediumModel: LanguageModelV1;
  private largeModel: LanguageModelV1;

  constructor(
    private prisma: PrismaClient,
    private logger: Logger,
    private llms: LLMs,
    private user: User,
    private activeBusinessProfileId: string
  ) {
    this.smallModel =
      this.llms.google['gemini-2.5-flash-lite-preview-06-17'] ??
      this.llms.openai['gpt-4.1-mini'];
    this.mediumModel =
      this.llms.google['gemini-2.5-flash-preview-05-20'] ??
      this.llms.openai['gpt-4.1-mini'];
    // User large model in future diff where deep-thinking is required
    this.largeModel = this.llms.openai['o4-mini'];
  }

  /**
   * Get the active chat for a quiz, or create a new one if none exists.
   */
  async getActiveChat(quizId: string): Promise<QuizChat> {
    this.logger.debug({ quizId }, 'Fetching active chat for quiz');

    const [ok, existingChatResult] = await safe(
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

    if (!ok) {
      throw new AppError(
        'Failed to get active chat',
        existingChatResult.message
      );
    }

    if (existingChatResult) {
      return existingChatResult;
    }

    // No active chat; create new
    return this.createNewChat(quizId);
  }

  /**
   * Create a new active chat for the quiz.
   */
  async createNewChat(quizId: string): Promise<QuizChat> {
    this.logger.debug({ quizId }, 'Creating new chat for quiz');

    // Verify quiz exists and belongs to user/profile
    const [quizOk, quizResult] = await safe(
      this.prisma.quiz.findUnique({
        where: {
          id: quizId,
          userId: this.user.id,
          businessProfileId: this.activeBusinessProfileId,
        },
      })
    );

    if (!quizOk) {
      throw new AppError('Failed to create new chat', quizResult.message);
    }
    if (!quizResult) {
      throw new NotFoundError('Quiz');
    }

    const [createOk, newChatResult] = await safe(
      this.prisma.quizChat.create({
        data: {
          quizId,
          isActive: true,
        },
      })
    );

    if (!createOk) {
      throw new AppError('Failed to create new chat', newChatResult.message);
    }

    return newChatResult;
  }

  /**
   * Fetch latest quiz for chat settings snapshot.
   */
  async getQuizForChat(quizId: string): Promise<Quiz> {
    this.logger.debug({ quizId }, 'Fetching quiz for chat settings');

    const [ok, quizResult] = await safe(
      this.prisma.quiz.findUnique({
        where: {
          id: quizId,
          userId: this.user.id,
          businessProfileId: this.activeBusinessProfileId,
        },
      })
    );

    if (!ok) {
      throw new AppError('Failed to fetch quiz for chat', quizResult.message);
    }
    if (!quizResult) {
      throw new NotFoundError('Quiz for chat');
    }

    return quizResult;
  }

  /**
   * Persist a message to the chat (user/assistant/system).
   */
  async persistMessage(input: PersistMessageInput): Promise<ChatMessage> {
    this.logger.debug({ quizChatId: input.quizChatId }, 'Persisting message');

    // Verify chat exists and belongs to quiz/user
    const [chatOk, chatResult] = await safe(
      this.prisma.quizChat.findUnique({
        where: { id: input.quizChatId },
        include: {
          quiz: {
            select: {
              userId: true,
              businessProfileId: true,
            },
          },
        },
      })
    );

    if (!chatOk) {
      throw chatResult;
    }
    if (
      !chatResult ||
      chatResult.quiz.userId !== this.user.id ||
      chatResult.quiz.businessProfileId !== this.activeBusinessProfileId
    ) {
      throw new NotFoundError(
        `QuizChat with id ${input.quizChatId} not found for user ${this.user.id} and business profile ${this.activeBusinessProfileId}`
      );
    }

    const [msgOk, msgResult] = await safe(
      this.prisma.chatMessage.create({
        data: {
          quizChatId: input.quizChatId,
          role: input.role,
          content: input.content ?? {},
          metadata: input.metadata ?? {},
        },
      })
    );

    if (!msgOk) {
      throw msgResult;
    }

    return msgResult;
  }

  /**
   * Load sorted history for a chat (source of truth).
   */
  async loadHistory(quizChatId: string): Promise<ChatMessage[]> {
    this.logger.debug({ quizChatId }, 'Loading chat history');

    const [ok, result] = await safe(
      this.prisma.chatMessage.findMany({
        where: { quizChatId },
        orderBy: { createdAt: 'asc' },
      })
    );

    if (!ok) {
      throw new AppError('Failed to load chat history', result.message);
    }

    return result;
  }

  async checkInput(content: string): Promise<GuardResponse> {
    this.logger.debug('Running guard check on input');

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

    return guard;
  }

  /**
   * Given a user message, build an array of messages for the LLM's argument
   */
  buildFullMessagesArray(
    history: ChatMessage[],
    userContent?: string
  ): CoreMessage[] {
    const fullHistory: CoreMessage[] = history.map(
      msg =>
        ({
          role: msg.role,
          content: msg.content,
        }) as CoreMessage
    );

    const messages: CoreMessage[] = [...fullHistory];

    if (userContent) {
      messages.push({ role: 'user', content: userContent });
    }

    return messages;
  }

  /**
   * Add and persist a delta as prefixed 'user' message to active chat.
   */
  async addDeltaMessage(
    quizId: string,
    deltas: Partial<QuizSettings>
  ): Promise<ChatMessage | null> {
    // Return null if skipped
    if (Object.keys(deltas).length === 0) {
      throw new ValidationError('No deltas provided');
    }

    const chat = await this.getActiveChat(quizId);
    const history = await this.loadHistory(chat.id);
    if (history.length === 0) {
      this.logger.debug(
        { quizId },
        'Skipping delta persist; no chat started, using snapshot'
      );
      return null;
    }

    const deltaContent = deltaMessage(deltas);

    const input: PersistMessageInput = {
      quizChatId: chat.id,
      role: 'user',
      content: deltaContent,
      metadata: { type: 'delta' },
    };

    return this.persistMessage(input);
  }

  /**
   * Given a user input string, stream a response from the LLM back to the user.
   * Ensuring persistence of the iniital system message (if needed) and the user message.
   * @param quizId - The ID of the quiz to stream a response for.
   * @param userContent - The user's content to stream a response for.
   * @returns A readable stream of the response from the LLM.
   */
  async streamResponse(
    quizId: string,
    userContent: string
  ): Promise<AsyncIterable<string>> {
    this.logger.debug({ quizId }, 'Starting chat response');

    // short circuit if user content is inappropriate
    await this.checkInput(userContent);

    const chat = await this.getActiveChat(quizId);
    let history = await this.loadHistory(chat.id);
    const quiz = await this.getQuizForChat(quizId);

    const toPersist: PersistMessageInput[] = [];

    if (history.length === 0) {
      const initialContent = `*Initial System: ${initialUserMessage({
        title: quiz.title,
        campaignObjective: quiz.campaignObjective,
        quizObjective: quiz.quizObjective,
        targetAudience: quiz.targetAudience,
      })}*`;
      toPersist.push({
        quizChatId: chat.id,
        role: 'user',
        content: initialContent,
        metadata: { type: 'initial_user_message' },
      });
    }

    toPersist.push({
      quizChatId: chat.id,
      role: 'user',
      content: userContent,
    });

    for (const input of toPersist) {
      await this.persistMessage(input);
    }

    // Append in-memory (no reload; we know what we persisted)
    history = [
      ...history,
      ...toPersist.map(input => ({
        id: '', // Temp, not needed for prompt
        role: input.role,
        content: input.content,
        metadata: input.metadata ?? {},
        createdAt: new Date(),
        quizChatId: chat.id,
      })),
    ];

    const messages = this.buildFullMessagesArray(history);
    return this._streamResponse(chat.id, messages);
  }

  async _streamResponse(chatId: string, messages: CoreMessage[]) {
    // ! Typescript/Linter is wrong below; streamText *does* return a promise
    const { textStream } = await streamText({
      model: this.mediumModel,
      messages,
      system: systemMessage,
      onFinish: ({ text }) => {
        this.persistMessage({
          quizChatId: chatId,
          role: 'assistant',
          content: text,
        });
      },
      onError: error =>
        // TODO: Issue #41 do proper error handling
        this.logger.error({ error }, 'Streaming response error'),
    });

    return textStream;
  }
}
