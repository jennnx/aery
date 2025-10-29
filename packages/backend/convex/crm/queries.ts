import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { LeadProcessingOutputSchema } from '../runtime/types';
import { zInternalQuery } from '../utils/zod';

const LeadSyncContextSchema = z.object({
  lead: z.object({
    _id: zid('leads'),
    pii: LeadProcessingOutputSchema.shape.pii,
    leadScore: z.union([z.number(), z.string()]),
    notes: z.string().optional(),
  }),
  quiz: z.object({
    _id: zid('quizzes'),
    title: z.string(),
    businessProfileId: zid('businessProfiles'),
  }),
  // Owner of the quiz (WorkOS user id)
  quizOwnerId: z.string(),
  submission: z.object({
    _id: zid('submissions'),
  }),
  sessionMeta: z
    .object({
      utm: z
        .object({
          source: z.string().optional(),
          medium: z.string().optional(),
          campaign: z.string().optional(),
          content: z.string().optional(),
          term: z.string().optional(),
        })
        .optional(),
      referrer: z.string().optional(),
      embedHost: z.string().optional(),
    })
    .nullable(),
  businessProfileId: zid('businessProfiles'),
});

export type LeadSyncContext = z.infer<typeof LeadSyncContextSchema>;

/**
 * Loads all context needed for CRM sync.
 * Pattern matches runtime/queries.ts::_internalGetSubmissionDetails
 */
export const _internalGetLeadSyncContext = zInternalQuery({
  args: { leadId: zid('leads') },
  handler: async (ctx, { leadId }): Promise<LeadSyncContext> => {
    const lead = await ctx.db.get(leadId);
    if (!lead) {
      throw new Error('Lead not found');
    }

    const quiz = await ctx.db.get(lead.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }

    const submission = await ctx.db.get(lead.submissionId);
    if (!submission) {
      throw new Error('Submission not found');
    }

    // Load session for UTM/attribution (best-effort)
    let sessionMeta: {
      utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        content?: string;
        term?: string;
      };
      referrer?: string;
      embedHost?: string;
    } | null = null;

    if (submission.clientSessionId) {
      try {
        const session = await ctx.db.get(submission.clientSessionId);
        if (session) {
          sessionMeta = {
            utm: session.utm ?? undefined,
            referrer: session.referrer ?? undefined,
            embedHost: session.embedHost ?? undefined,
          };
        }
      } catch {
        // best-effort: if ID is invalid or session doesn't exist, gracefully continue without session metadata
      }
    }

    return {
      lead: {
        _id: lead._id,
        pii: lead.pii,
        leadScore: lead.leadScore,
        notes: lead.notes,
      },
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        businessProfileId: quiz.businessProfileId,
      },
      quizOwnerId: quiz.userId,
      submission: {
        _id: submission._id,
      },
      sessionMeta,
      businessProfileId: quiz.businessProfileId,
    };
  },
});
