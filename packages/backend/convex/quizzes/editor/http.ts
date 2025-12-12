import type { OpenRouterProviderOptions } from '@aery/ai';
import type { QuizDraftPayload } from '@aery/types';
import { convertToModelMessages, stepCountIs, streamText } from 'ai';
import { internal } from '../../_generated/api';
import type { Id } from '../../_generated/dataModel';
import type { ActionCtx } from '../../_generated/server';
import { httpAction } from '../../_generated/server';
import { ai } from '../../lib/ai';
import { getHttpUserOrNull } from '../../users/permissions';
import { corsResponse } from '../../utils/cors';
import {
  applyChangesToDraftPreviewToolName,
  createApplyChangesToDraftPreviewTool,
  createReadEntireQuizTool,
  readEntireQuizToolName,
  requestConfirmChangesFromUser,
  requestConfirmChangesFromUserToolName,
} from './tools';
import type { EditorUIMessage } from './types';

type InjectedDataHash = {
  key: 'businessSummary' | 'quizSummary';
  hash: string;
};

type ChatAndQuiz = {
  chat: { quizId: Id<'quizzes'> };
  quiz: { businessProfileId: Id<'businessProfiles'> };
};

type PreparedMessages = {
  messages: EditorUIMessage[];
  injectedDataHashes: InjectedDataHash[];
};

/**
 * Fetches chat and quiz data for the given chat ID.
 * Throws errors if chat or quiz is not found.
 *
 * @param ctx - The Convex action context
 * @param chatId - The ID of the quiz editor chat
 * @returns Chat and quiz data needed for processing
 * @throws Error if chat or quiz not found
 */
async function getChatAndQuiz(ctx: ActionCtx, chatId: Id<'quizEditChats'>): Promise<ChatAndQuiz> {
  const chat = await ctx.runQuery(internal.quizzes.editor.queries.getChat, {
    chatId,
  });

  if (!chat) {
    throw new Error('Chat not found');
  }

  const quiz = await ctx.runQuery(internal.quizzes.editor.queries.getQuizForContext, {
    quizId: chat.quizId,
  });

  if (!quiz) {
    throw new Error('Quiz not found');
  }

  return { chat, quiz };
}

/**
 * Prepares a user message with universal context injection.
 *
 * Injects business summary and quiz summary into the user message if they've changed
 * since the last time the LLM saw them. Also saves the original user message to the database
 * (without injected context) for persistence.
 *
 * @param ctx - The Convex action context
 * @param chatId - The ID of the quiz editor chat
 * @param quizId - The ID of the quiz
 * @param businessProfileId - The ID of the business profile
 * @param userMessage - The user message to prepare
 * @returns Prepared messages with injected context and injected data hashes
 */
async function prepareUserMessageWithContext(
  ctx: ActionCtx,
  chatId: Id<'quizEditChats'>,
  quizId: Id<'quizzes'>,
  businessProfileId: Id<'businessProfiles'>,
  userMessage: EditorUIMessage
): Promise<PreparedMessages> {
  const userContent = userMessage.parts?.[0]?.type === 'text' ? userMessage.parts[0].text : '';

  const preparedMessage = await ctx.runQuery(
    internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext,
    {
      chatId,
      quizId,
      businessProfileId,
      userMessage: userContent,
    }
  );

  const finalUserMessage = {
    ...userMessage,
    parts: [{ type: 'text' as const, text: preparedMessage.message }],
  };

  // Save the original user message (not the injected version)
  const { id: _unused_id, ...messageWithoutId } = userMessage;
  await ctx.runMutation(internal.quizzes.editor.mutations.insertMessage, {
    chatId,
    message: messageWithoutId,
  });

  return {
    messages: [finalUserMessage],
    injectedDataHashes: preparedMessage.injectedData,
  };
}

/**
 * Prepares messages for streaming, handling both user messages and tool results.
 *
 * If the latest message is from a user:
 * - Applies context injection (business summary, quiz summary)
 * - Saves the original user message to the database
 * - Returns messages with injected context and injected data hashes
 *
 * If the latest message is NOT from a user (e.g., tool result from async client-side tool):
 * - Passes messages through as-is without special preparation
 * - Returns empty injected data hashes
 *
 * This distinction is important because async client-side tools (like requestConfirmChangesFromUser)
 * send tool results as the latest message rather than user messages.
 *
 * @param ctx - The Convex action context
 * @param messages - The array of messages to prepare
 * @param chatId - The ID of the quiz editor chat
 * @param quizId - The ID of the quiz
 * @param businessProfileId - The ID of the business profile
 * @returns Prepared messages and injected data hashes
 * @throws Error if no messages provided
 */
async function prepareMessages(
  ctx: ActionCtx,
  messages: EditorUIMessage[],
  chatId: Id<'quizEditChats'>,
  quizId: Id<'quizzes'>,
  businessProfileId: Id<'businessProfiles'>
): Promise<PreparedMessages> {
  const latestMessage = messages.at(-1);
  if (!latestMessage) {
    throw new Error('No messages');
  }

  const isUserMessage = latestMessage.role === 'user';

  if (isUserMessage) {
    const prepared = await prepareUserMessageWithContext(
      ctx,
      chatId,
      quizId,
      businessProfileId,
      latestMessage
    );
    // Combine with previous messages
    return {
      messages: [...messages.slice(0, -1), ...prepared.messages],
      injectedDataHashes: prepared.injectedDataHashes,
    };
  }

  // Not a user message - pass through as-is without special preparation
  return {
    messages,
    injectedDataHashes: [],
  };
}

/**
 * Creates the set of tools available to the AI agent in the quiz editor.
 *
 * Always includes:
 * - readEntireQuiz: Read the complete quiz draft
 * - requestConfirmChangesFromUser: Request user confirmation for changes
 *
 * Conditionally includes:
 * - applyChangesToDraftPreview: Preview changes to the draft (only if draft exists)
 *
 * @param ctx - The Convex action context
 * @param chatId - The ID of the quiz editor chat
 * @param quizId - The ID of the quiz
 * @param draft - The current quiz draft payload (optional)
 * @returns Object mapping tool names to tool instances
 */
function createEditorTools(
  ctx: ActionCtx,
  chatId: Id<'quizEditChats'>,
  quizId: Id<'quizzes'>,
  draft: QuizDraftPayload | undefined
) {
  const readEntireQuizTool = createReadEntireQuizTool(ctx, chatId, quizId);
  const applyChangesToDraftPreviewTool =
    draft !== undefined ? createApplyChangesToDraftPreviewTool(ctx, draft, quizId) : undefined;

  return {
    [readEntireQuizToolName]: readEntireQuizTool,
    [requestConfirmChangesFromUserToolName]: requestConfirmChangesFromUser,
    ...(applyChangesToDraftPreviewTool
      ? { [applyChangesToDraftPreviewToolName]: applyChangesToDraftPreviewTool }
      : {}),
  };
}

/**
 * Creates callback functions for handling streaming completion.
 *
 * Returns two callbacks:
 * - onFinish: Called when streaming completes, updates token count and saves context hashes
 * - onUIMessageFinish: Called when UI message stream completes, saves the assistant's response
 *
 * @param ctx - The Convex action context
 * @param chatId - The ID of the quiz editor chat
 * @param injectedDataHashes - Array of injected data hashes to save (only populated for user messages)
 * @param userId - The WorkOS user ID for billing
 * @param businessProfileId - The business profile ID for billing
 * @param quizId - The quiz ID for billing
 * @param idempotencyKey - The idempotency key for billing (only used if this is a user message)
 * @returns Object containing onFinish and onUIMessageFinish callbacks
 */
function createOnFinishCallbacks(
  ctx: ActionCtx,
  chatId: Id<'quizEditChats'>,
  injectedDataHashes: InjectedDataHash[],
  userId: string,
  businessProfileId: Id<'businessProfiles'>,
  quizId: Id<'quizzes'>,
  idempotencyKey: string | null
) {
  return {
    onFinish: async (output: { totalUsage: { totalTokens?: number } }) => {
      // Update total token count
      await ctx.runMutation(internal.quizzes.editor.mutations.updateChatTotalTokenCount, {
        chatId,
        totalTokenCount: output.totalUsage.totalTokens ?? 0,
      });

      // Save context hashes for any injected data (only if we processed a user message)
      if (injectedDataHashes.length > 0) {
        for (const item of injectedDataHashes) {
          await ctx.runMutation(internal.quizzes.editor.mutations.updateContextHash, {
            chatId,
            key: item.key,
            hash: item.hash,
          });
        }

        // Consume credits for editor chat tool usage (only for user messages)
        // Best-effort only: log but do not block if billing fails
        if (idempotencyKey) {
          try {
            await ctx.runMutation(internal.billing.usage.mutations.consume, {
              event: {
                eventType: 'EDITOR_CHAT_TOOL',
                userId,
                businessProfileId,
                quizId,
                idempotencyKey,
              },
            });
          } catch (error) {
            // Best-effort only: log but do not block returning response
            console.error('Failed to record EDITOR_CHAT_TOOL usage:', {
              userId,
              quizId,
              chatId,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        }
      }
    },
    onUIMessageFinish: async (output: { messages?: EditorUIMessage[] }) => {
      const latestMessage = output.messages?.at(-1);
      if (!latestMessage) {
        return;
      }

      const { id: _unused_id, ...messageWithoutId } = latestMessage;

      // Save assistant message
      await ctx.runMutation(internal.quizzes.editor.mutations.insertMessage, {
        chatId,
        message: messageWithoutId,
      });
    },
  };
}

/**
 * HTTP endpoint for streaming quiz editor chat conversations.
 *
 * Handles both user messages and async tool results:
 * - User messages: Applies context injection and saves to database
 * - Tool results: Passes through without special preparation
 *
 * Creates AI tools dynamically based on draft availability and streams responses
 * back to the client. Automatically saves messages and updates context hashes
 * after streaming completes.
 *
 * @param ctx - The Convex HTTP action context
 * @param request - The HTTP request containing messages and chatId
 * @returns HTTP response with streaming body
 */
export const streamQuizEditorChat = httpAction(async (ctx, request) => {
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return corsResponse('Unauthorized', 401, request);
  }

  const body = (await request.json()) as {
    messages: EditorUIMessage[];
    chatId: Id<'quizEditChats'>;
  };
  const { messages, chatId } = body;

  try {
    // Get chat and quiz data
    const { chat, quiz } = await getChatAndQuiz(ctx, chatId);

    // Prepare messages (with context injection if user message)
    const { messages: preparedMessages, injectedDataHashes } = await prepareMessages(
      ctx,
      messages,
      chatId,
      chat.quizId,
      quiz.businessProfileId
    );

    // Generate idempotency key for billing (only if this is a user message)
    // Use UUID to ensure each user message is charged separately
    const latestMessage = messages.at(-1);
    const isUserMessage = latestMessage?.role === 'user';
    const idempotencyKey = isUserMessage ? crypto.randomUUID() : null;

    // Get draft payload for applyChangesToDraftPreview tool
    const draftDoc = await ctx.runQuery(internal.quizzes.editor.queries.getDraft, {
      quizId: chat.quizId,
    });
    // Draft is schema-checked before saving into the db, so this cast is not only safe, but necessary to avoid duplication
    const draft = draftDoc?.payload as QuizDraftPayload | undefined;

    // Create tools
    const tools = createEditorTools(ctx, chatId, chat.quizId, draft);

    // Create callbacks
    const callbacks = createOnFinishCallbacks(
      ctx,
      chatId,
      injectedDataHashes,
      user.workosUserId,
      quiz.businessProfileId,
      chat.quizId,
      idempotencyKey
    );

    // Stream the response
    const responseStream = streamText({
      model: ai.model('GPT_5_2_CHAT'),
      messages: convertToModelMessages(preparedMessages),
      tools,
      stopWhen: stepCountIs(10),
      providerOptions: {
        openrouter: {
          user: user.workosUserId,
          reasoning: {
            effort: 'low',
          },
        } satisfies OpenRouterProviderOptions,
      },
      onFinish: callbacks.onFinish,
    }).toUIMessageStreamResponse<EditorUIMessage>({
      onFinish: callbacks.onUIMessageFinish,
    });

    return corsResponse({
      body: responseStream.body,
      status: responseStream.status,
      request,
      initialHeaders: responseStream.headers,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message === 'Chat not found') {
      return corsResponse('Chat not found', 404, request);
    }
    if (message === 'Quiz not found') {
      return corsResponse('Quiz not found', 404, request);
    }
    if (message === 'No messages') {
      return corsResponse('No messages', 400, request);
    }
    throw error;
  }
});
