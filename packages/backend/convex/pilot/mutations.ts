/**
 * Pilot Prospect Mutations
 *
 * Admin mutations for managing pilot prospect pages.
 */

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { Id } from '../_generated/dataModel';
import { isAdminEmail } from '../users/permissions';
import { requireAuth } from '../users/utils';
import { zInternalMutation, zMutation } from '../utils/zod';

/**
 * Create a new pilot prospect (Admin only).
 */
export const createPilotProspect = zMutation({
  args: {
    slug: z.string().min(1),
    companyName: z.string().min(1),
    companyUrl: z.string().url(),
    contactName: z.string().min(1),
    contactEmail: z.string().email().optional(),
    offerType: z.string().min(1),
    quizTitle: z.string().min(1),
    quizDescription: z.string().optional(),
  },
  handler: async (ctx, args): Promise<Id<'pilotProspects'>> => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }

    // Validate slug uniqueness
    const existing = await ctx.db
      .query('pilotProspects')
      .withIndex('by_slug', q => q.eq('slug', args.slug))
      .unique();
    if (existing) {
      throw new Error(`Slug "${args.slug}" is already taken`);
    }

    return await ctx.db.insert('pilotProspects', {
      slug: args.slug,
      userId: user.subject,
      companyName: args.companyName,
      companyUrl: args.companyUrl,
      contactName: args.contactName,
      contactEmail: args.contactEmail,
      offerType: args.offerType,
      generationStatus: 'pending',
    });
  },
});

/**
 * Update a pilot prospect (Admin only).
 */
export const updatePilotProspect = zMutation({
  args: {
    prospectId: zid('pilotProspects'),
    mediaType: z.enum(['loom', 'screenshot']).optional(),
    mediaUrl: z.string().optional(),
    mediaStorageId: zid('_storage').optional(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }

    const prospect = await ctx.db.get(args.prospectId);
    if (!prospect) throw new Error('Prospect not found');

    const updates: Record<string, unknown> = {};
    if (args.mediaType !== undefined) updates.mediaType = args.mediaType;
    if (args.mediaUrl !== undefined) updates.mediaUrl = args.mediaUrl;
    if (args.mediaStorageId !== undefined) updates.mediaStorageId = args.mediaStorageId;

    await ctx.db.patch(args.prospectId, updates);
  },
});

/**
 * Delete a pilot prospect (Admin only).
 */
export const deletePilotProspect = zMutation({
  args: {
    prospectId: zid('pilotProspects'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }

    const prospect = await ctx.db.get(args.prospectId);
    if (!prospect) throw new Error('Prospect not found');

    await ctx.db.delete(args.prospectId);
  },
});

/**
 * Update generation status (internal, called by action).
 */
export const updateGenerationStatus = zInternalMutation({
  args: {
    prospectId: zid('pilotProspects'),
    status: z.enum([
      'pending',
      'researching',
      'generating_questions',
      'finalizing',
      'publishing',
      'completed',
      'failed',
    ]),
    error: z.string().optional(),
    quizId: zid('quizzes').optional(),
    quizSlug: z.string().optional(),
    businessProfileId: zid('businessProfiles').optional(),
  },
  handler: async (ctx, args) => {
    const updates: Record<string, unknown> = { generationStatus: args.status };
    if (args.error) updates.generationError = args.error;
    if (args.quizId) updates.quizId = args.quizId;
    if (args.quizSlug) updates.quizSlug = args.quizSlug;
    if (args.businessProfileId) updates.businessProfileId = args.businessProfileId;

    await ctx.db.patch(args.prospectId, updates);
  },
});

/**
 * Record CTA response (internal, called by HTTP handler).
 */
export const recordCtaResponse = zInternalMutation({
  args: {
    slug: z.string(),
    response: z.enum(['booked', 'not_now', 'no']),
  },
  handler: async (ctx, args) => {
    const prospect = await ctx.db
      .query('pilotProspects')
      .withIndex('by_slug', q => q.eq('slug', args.slug))
      .unique();

    if (!prospect) throw new Error('Prospect not found');
    if (prospect.ctaResponse) throw new Error('Already responded');

    await ctx.db.patch(prospect._id, {
      ctaResponse: args.response,
      ctaRespondedAt: Date.now(),
    });
  },
});
