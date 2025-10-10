// While we usually define tools in the shared @ai package, we decided to keep
// purely server-side Convex tools colocated in the convex codebase.

import { tool } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import z from 'zod';
import { api } from '../../_generated/api';
import type { ActionCtx } from '../../_generated/server';

export const createReadQuizOutlineTool = (ctx: ActionCtx) =>
  tool({
    description: 'Get a snapshot of the current questions in the quiz',
    inputSchema: z.object({
      quizId: zid('quizzes'),
    }),
    execute: async ({ quizId }) => {
      const outline = await ctx.runQuery(api.quizzes.editor.queries.getQuizOutline, {
        quizId,
      });

      return outline;
    },
  });

export const createReadQuestionTool = (ctx: ActionCtx) =>
  tool({
    description: 'Get full detail of a specific question (editable fields only)',
    inputSchema: z.object({
      quizId: zid('quizzes'),
      questionId: z.string(),
    }),
    execute: async ({ quizId, questionId }) => {
      const question = await ctx.runQuery(api.quizzes.editor.queries.getQuestion, {
        quizId,
        questionId,
      });

      return question;
    },
  });

export const createReadWelcomeScreenTool = (ctx: ActionCtx) =>
  tool({
    description: 'Get welcome screen configuration (editable fields only)',
    inputSchema: z.object({
      quizId: zid('quizzes'),
    }),
    execute: async ({ quizId }) => {
      const welcome = await ctx.runQuery(api.quizzes.editor.queries.getWelcomeScreen, {
        quizId,
      });

      return welcome;
    },
  });

export const createReadResultsConfigTool = (ctx: ActionCtx) =>
  tool({
    description: 'Get results page configuration (currently read-only stub for future editing)',
    inputSchema: z.object({
      quizId: zid('quizzes'),
    }),
    execute: async ({ quizId }) => {
      const results = await ctx.runQuery(api.quizzes.editor.queries.getResultsConfig, {
        quizId,
      });

      return results;
    },
  });

export const createReadLeadsConfigTool = (ctx: ActionCtx) =>
  tool({
    description:
      'Get lead collection form configuration (currently read-only stub for future editing)',
    inputSchema: z.object({
      quizId: zid('quizzes'),
    }),
    execute: async ({ quizId }) => {
      const leads = await ctx.runQuery(api.quizzes.editor.queries.getLeadsConfig, {
        quizId,
      });

      return leads;
    },
  });

export const createReadDesignConfigTool = (ctx: ActionCtx) =>
  tool({
    description:
      'Get design/theme configuration (currently read-only - AI editing not yet supported)',
    inputSchema: z.object({
      quizId: zid('quizzes'),
    }),
    execute: async ({ quizId }) => {
      const design = await ctx.runQuery(api.quizzes.editor.queries.getDesignConfig, {
        quizId,
      });

      return design;
    },
  });
