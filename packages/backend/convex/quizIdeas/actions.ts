import { ideationOutputSchemaV3 } from '@aery/ai';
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
      // V3 needed to satisfy convex
      object: z.array(ideationOutputSchemaV3),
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

    if (!businessProfile.summary || !businessProfile.research) {
      return {
        error: 'Business profiling incomplete',
      };
    }

    const research = await ctx.runAction(
      internal.researchPacks.actions.getResearchPack,
      {
        businessSummary: businessProfile.summary,
      }
    );

    const prompt = createIdeateQuizPrompt({
      businessName: businessProfile.name,
      businessResearch: businessProfile.research,
      userRequests,
      researchPack: research,
    });

    const { object } = await generateObject({
      model: ai.defaultModel(),
      prompt,
      schema: z.array(ideationOutputSchemaV3),
    });

    return {
      object,
      error: null,
    };
  },
});
