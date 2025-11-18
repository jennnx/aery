import { ideationOutputSchema, type OpenRouterProviderOptions } from '@aery/ai';
import { generateObject } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../_generated/api';
import { ai } from '../lib/ai';
import { zAction } from '../utils/zod';
import { createIdeateQuizPrompt } from './prompts';

// =============================
// Quiz Ideation
// -----------------------------

export const ideateQuiz = zAction({
  args: {
    userRequests: z.string(),
    businessProfileId: zid('businessProfiles'),
  },
  returns: z.union([
    z.object({
      object: z.array(ideationOutputSchema),
      error: z.null(),
    }),
    z.object({
      error: z.string(),
    }),
  ]),
  handler: async (ctx, args) => {
    const me = await ctx.runQuery(api.users.queries.me);
    const { userRequests, businessProfileId } = args;

    const businessProfile = await ctx.runQuery(
      internal.businessProfiles.queries.getBusinessProfile,
      {
        businessProfileId,
      }
    );
    if (!businessProfile || businessProfile.userId !== me.workosUserId) {
      return {
        error: 'Business profile not found',
      };
    }

    if (!(businessProfile.summary && businessProfile.research)) {
      return {
        error: 'Business profiling incomplete',
      };
    }

    const research = await ctx.runAction(internal.researchPacks.actions.getResearchPack, {
      businessSummary: businessProfile.summary,
    });

    const prompt = createIdeateQuizPrompt({
      businessName: businessProfile.name,
      businessResearch: businessProfile.research,
      userRequests,
      researchPack: research,
    });

    try {
      const { object } = await generateObject({
        model: ai.model('GPT_5_1'),
        prompt,
        schema: z.object({
          items: z.array(ideationOutputSchema),
        }),
        providerOptions: {
          openrouter: {
            reasoning: {
              effort: 'low',
              enabled: true,
            },
          } satisfies OpenRouterProviderOptions,
        },
      });
      // Place result on context for return
      return {
        object: object.items,
        error: null,
      };
    } catch (err) {
      console.error(err);
      return {
        error: 'Unknown error',
      };
    }
  },
});
