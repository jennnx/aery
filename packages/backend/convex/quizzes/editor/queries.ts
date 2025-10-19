/**
 * Editor context queries for AI workbench tools
 *
 * These queries provide read-only access to quiz state for the AI assistant.
 * They return only editable fields (excludes design/styling not yet editable by AI).
 *
 * Permission model: All queries verify quiz ownership via requireAuth + ensureQuizOwnedBy.
 */

import { v } from 'convex/values';
import { internalQuery, query } from '../../_generated/server';
import { ensureQuizOwnedBy } from '../../users/ownership';
import { requireAuth } from '../../users/utils';

/**
 * Get quiz outline: question titles/types only (cheap)
 * Returns: purpose, title, and question list with id/type/prompt
 *
 * Format: Optimized for LLM parsing with clear structure
 */
export const getQuizOutline = query({
  args: { quizId: v.id('quizzes') },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Get draft payload
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      return `QUIZ_NOT_FOUND: No draft exists for quiz ${args.quizId}`;
    }

    const questions = draft.payload?.Q || [];

    // Format as parseable string
    const lines: string[] = [
      '=== QUIZ OUTLINE ===',
      `Title: ${quiz.title}`,
      `Purpose: ${quiz.purpose}`,
      `Total Questions: ${questions.length}`,
      '',
      '--- Questions ---',
    ];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      lines.push(`Question ${i + 1}. [${q.type}] ${q.prompt || '(untitled)'} (id: ${q.id})`);
    }

    return lines.join('\n');
  },
});

/**
 * Get full detail of one question (editable fields only)
 * Returns: All fields relevant for AI editing
 *
 * Format: Structured text for easy LLM parsing
 */
export const getQuestion = query({
  args: {
    quizId: v.id('quizzes'),
    questionId: v.string(),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Get draft payload
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      return `ERROR: No draft exists for quiz ${args.quizId}`;
    }

    const questions = draft.payload?.Q || [];
    const question = questions.find((q: { id: string }) => q.id === args.questionId);

    if (!question) {
      return `ERROR: Question ${args.questionId} not found in quiz`;
    }

    // Build structured output based on question type
    const lines: string[] = [
      '=== QUESTION DETAILS ===',
      `ID: ${question.id}`,
      `Type: ${question.type}`,
      `Prompt: ${question.prompt}`,
      `Required: ${question.required ? 'yes' : 'no'}`,
    ];

    if (question.hintText) {
      lines.push(`Hint: ${question.hintText}`);
    }

    // Type-specific fields
    if (question.type === 'single' || question.type === 'multi') {
      lines.push('');
      lines.push('--- Options ---');
      const options = question.options || [];
      for (let i = 0; i < options.length; i++) {
        const opt = options[i];
        lines.push(`  ${i + 1}. ${opt.label} (id: ${opt.id})`);
      }
      lines.push(`Allow Custom Input: ${question.allowCustomInput ? 'yes' : 'no'}`);
    }

    if (question.type === 'multi' && question.validation) {
      lines.push('');
      lines.push('--- Validation ---');
      if (question.validation.minSelections !== undefined) {
        lines.push(`  Min Selections: ${question.validation.minSelections}`);
      }
      if (question.validation.maxSelections !== undefined) {
        lines.push(`  Max Selections: ${question.validation.maxSelections}`);
      }
    }

    if (question.type === 'likert') {
      lines.push('');
      lines.push('--- Likert Scale ---');
      const min = question.validation?.min ?? 1;
      const max = question.validation?.max ?? 5;
      lines.push(`  Range: ${min} to ${max}`);
      if (question.leftLabel) {
        lines.push(`  Left Label: ${question.leftLabel}`);
      }
      if (question.rightLabel) {
        lines.push(`  Right Label: ${question.rightLabel}`);
      }
      lines.push(`Allow Custom Input: ${question.allowCustomInput ? 'yes' : 'no'}`);
    }

    if (question.type === 'text') {
      lines.push('');
      lines.push('--- Text Input ---');
      if (question.placeholder) {
        lines.push(`  Placeholder: ${question.placeholder}`);
      }
      if (question.validation?.minLength !== undefined) {
        lines.push(`  Min Length: ${question.validation.minLength}`);
      }
      if (question.validation?.maxLength !== undefined) {
        lines.push(`  Max Length: ${question.validation.maxLength}`);
      }
      if (question.validation?.pattern) {
        lines.push(`  Pattern: ${question.validation.pattern}`);
      }
    }

    if (question.type === 'number') {
      lines.push('');
      lines.push('--- Number Input ---');
      if (question.placeholder) {
        lines.push(`  Placeholder: ${question.placeholder}`);
      }
      if (question.validation?.minValue !== undefined) {
        lines.push(`  Min Value: ${question.validation.minValue}`);
      }
      if (question.validation?.maxValue !== undefined) {
        lines.push(`  Max Value: ${question.validation.maxValue}`);
      }
      if (question.validation?.integer !== undefined) {
        lines.push(`  Integer Only: ${question.validation.integer ? 'yes' : 'no'}`);
      }
    }

    // Note about images (not yet editable by AI)
    if (question.images) {
      lines.push('');
      lines.push('--- Images ---');
      lines.push(
        `  (${question.images.length} image(s) attached - not yet editable by AI, for reference only)`
      );
    }

    return lines.join('\n');
  },
});

/**
 * Get welcome screen configuration (editable fields only)
 * Returns: Welcome screen settings
 *
 * Format: Structured text for easy LLM parsing
 */
export const getWelcomeScreen = query({
  args: { quizId: v.id('quizzes') },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Get draft payload
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      return `ERROR: No draft exists for quiz ${args.quizId}`;
    }

    const welcome = draft.payload?.C?.welcome;

    if (!welcome) {
      return `ERROR: No welcome screen configuration found`;
    }

    const lines: string[] = [
      '=== WELCOME SCREEN ===',
      `Enabled: ${welcome.enabled ? 'yes' : 'no'}`,
      `Layout: ${welcome.layout}`,
      `Title: ${welcome.title}`,
    ];

    if (welcome.subtitle) {
      lines.push(`Subtitle: ${welcome.subtitle}`);
    }

    lines.push(`CTA Label: ${welcome.ctaLabel}`);

    if (welcome.image) {
      lines.push('');
      lines.push('--- Image ---');
      if ('url' in welcome.image && welcome.image.url) {
        lines.push(`  External URL: ${welcome.image.url}`);
      }
      if ('storageId' in welcome.image && welcome.image.storageId) {
        lines.push(`  Storage ID: ${welcome.image.storageId}`);
      }
      lines.push(`  Object Fit: ${welcome.image.objectFit || 'cover'}`);
      lines.push(`  (Image editing not yet supported by AI)`);
    }

    return lines.join('\n');
  },
});

/**
 * Get results configuration (stub for future)
 * Returns: Results page settings
 *
 * Format: Structured text for easy LLM parsing
 */
export const getResultsConfig = query({
  args: { quizId: v.id('quizzes') },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Get draft payload
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      return `ERROR: No draft exists for quiz ${args.quizId}`;
    }

    const results = draft.payload?.results;

    if (!results) {
      return `ERROR: No results configuration found`;
    }

    const lines: string[] = [
      '=== RESULTS CONFIGURATION ===',
      'Prompt:',
      results.prompt || '(not set)',
    ];

    return lines.join('\n');
  },
});

/**
 * Get leads configuration (stub for future)
 * Returns: Lead form settings
 *
 * Format: Structured text for easy LLM parsing
 */
export const getLeadsConfig = query({
  args: { quizId: v.id('quizzes') },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Get draft payload
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      return `ERROR: No draft exists for quiz ${args.quizId}`;
    }

    const lead = draft.payload?.C?.lead;

    if (!lead) {
      return `INFO: No lead collection configured (optional feature)`;
    }

    const lines: string[] = ['=== LEAD COLLECTION ===', '--- Built-in Fields ---'];

    if (lead.fields && lead.fields.length > 0) {
      for (const field of lead.fields) {
        lines.push(`  - ${field}`);
      }
    } else {
      lines.push('  (none)');
    }

    if (lead.customFields && lead.customFields.length > 0) {
      lines.push('');
      lines.push('--- Custom Fields ---');
      for (const field of lead.customFields) {
        lines.push(
          `  - ${field.label} (${field.type}, required: ${field.required ? 'yes' : 'no'})`
        );
      }
    }

    if (lead.marketingConsent) {
      lines.push('');
      lines.push('--- Marketing Consent ---');
      lines.push(`  Label: ${lead.marketingConsent.label}`);
      lines.push(`  Required: ${lead.marketingConsent.required ? 'yes' : 'no'}`);
    }

    if (lead.privacyLink) {
      lines.push(`  Privacy Link: ${lead.privacyLink}`);
    }

    return lines.join('\n');
  },
});

/**
 * Get design configuration (stub for future)
 * Returns: Theme and branding settings
 *
 * Format: Structured text for easy LLM parsing
 */
export const getDesignConfig = query({
  args: { quizId: v.id('quizzes') },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Get draft payload
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      return `ERROR: No draft exists for quiz ${args.quizId}`;
    }

    const theme = draft.payload?.C?.theme;

    if (!theme) {
      return `ERROR: No theme configuration found`;
    }

    const lines: string[] = [
      '=== DESIGN CONFIGURATION ===',
      'Theme:',
      `  Primary Color: ${theme.primaryColor}`,
    ];

    if (theme.primaryForegroundColor) {
      lines.push(`  Primary Foreground: ${theme.primaryForegroundColor}`);
    }

    lines.push(`  Text Color: ${theme.textColor}`);
    lines.push(`  Background Color: ${theme.backgroundColor}`);
    lines.push(`  Font Family: ${theme.fontFamily}`);
    lines.push(`  Font Scale: ${theme.fontScale}`);
    lines.push(`  Space Scale: ${JSON.stringify(theme.spaceScale)}`);
    lines.push(`  Radius: ${theme.radius}`);

    lines.push('');
    lines.push('Note: Design/theme editing by AI is not yet supported');

    return lines.join('\n');
  },
});

/**
 * List all chats for a quiz (most recent first)
 * Used by chat history popover
 */
export const listChatsByQuizId = query({
  args: { quizId: v.id('quizzes') },
  returns: v.array(
    v.object({
      _id: v.id('quizEditChats'),
      _creationTime: v.number(),
      title: v.string(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    const chats = await ctx.db
      .query('quizEditChats')
      .withIndex('by_quiz_and_updated_at', q => q.eq('quizId', args.quizId))
      .order('desc')
      .collect();

    return chats.map(chat => ({
      _id: chat._id,
      _creationTime: chat._creationTime,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
    }));
  },
});

/**
 * Get chat metadata (title, token count)
 * Used by workbench header
 */
export const getChatInfo = query({
  args: { chatId: v.id('quizEditChats') },
  returns: v.union(
    v.object({
      title: v.string(),
      totalTokenCount: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const chat = await ctx.db.get(args.chatId);

    if (!chat) {
      return null;
    }

    // Verify ownership via quiz
    await ensureQuizOwnedBy(ctx, chat.quizId, user.workosUserId);

    return {
      title: chat.title,
      totalTokenCount: chat.totalTokenCount,
    };
  },
});

/**
 * Get full chat record including context hashes
 * Used internally for context injection logic (no auth - caller must validate)
 */
export const getChat = internalQuery({
  args: { chatId: v.id('quizEditChats') },
  returns: v.union(
    v.object({
      _id: v.id('quizEditChats'),
      quizId: v.id('quizzes'),
      title: v.string(),
      totalTokenCount: v.number(),
      contextHashes: v.optional(
        v.object({
          businessSummary: v.optional(v.string()),
          quizSummary: v.optional(v.string()),
          entireQuiz: v.optional(v.string()),
          questions: v.optional(v.string()),
          questionById: v.optional(v.record(v.string(), v.string())),
          welcomeScreen: v.optional(v.string()),
          results: v.optional(v.string()),
          theme: v.optional(v.string()),
          leadConfig: v.optional(v.string()),
        })
      ),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Quiz edit chat not found');
    }
    return chat;
  },
});

/**
 * Get quiz draft payload
 * Used internally for read tools (no auth - caller must validate)
 */
export const getDraft = internalQuery({
  args: { quizId: v.id('quizzes') },
  returns: v.object({
    _id: v.id('quizDrafts'),
    quizId: v.id('quizzes'),
    payload: v.any(),
    updatedAt: v.number(),
    updatedBy: v.string(),
  }),
  handler: async (ctx, args) => {
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      throw new Error(`No draft found for quiz ${args.quizId}`);
    }

    return draft;
  },
});

/**
 * Get quiz with businessProfileId for context injection
 * Used internally (no auth - caller must validate)
 */
export const getQuizForContext = internalQuery({
  args: { quizId: v.id('quizzes') },
  returns: v.object({
    _id: v.id('quizzes'),
    businessProfileId: v.id('businessProfiles'),
    title: v.string(),
    purpose: v.string(),
  }),
  handler: async (ctx, args) => {
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz) {
      throw new Error(`Quiz ${args.quizId} not found`);
    }
    return {
      _id: quiz._id,
      businessProfileId: quiz.businessProfileId,
      title: quiz.title,
      purpose: quiz.purpose,
    };
  },
});

/**
 * Get all messages for a chat (chronological order)
 * Used by workbench chat component
 *
 * Note: Returns messages in AI SDK UIMessage format with 'id' field
 */
export const getMessagesForChat = query({
  args: { chatId: v.id('quizEditChats') },
  returns: v.array(
    v.object({
      id: v.string(),
      role: v.union(v.literal('system'), v.literal('user'), v.literal('assistant')),
      parts: v.array(v.any()),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const chat = await ctx.db.get(args.chatId);

    if (!chat) {
      throw new Error('Quiz edit chat not found');
    }

    // Verify ownership via quiz
    await ensureQuizOwnedBy(ctx, chat.quizId, user.workosUserId);

    const messages = await ctx.db
      .query('messages')
      .withIndex('by_chat_and_created_at', q => q.eq('chatId', args.chatId))
      .order('asc')
      .collect();

    return messages.map(msg => ({
      id: msg._id, // AI SDK expects 'id' field, not '_id'
      role: msg.role,
      parts: msg.parts,
      createdAt: msg.createdAt,
    }));
  },
});
