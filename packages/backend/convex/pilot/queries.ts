/**
 * Pilot Prospect Queries
 *
 * Public query for SSR rendering + admin queries for management.
 */

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { isAdminEmail } from '../users/permissions';
import { requireAuth } from '../users/utils';
import { zInternalQuery, zQuery } from '../utils/zod';

/**
 * Get pilot prospect by slug (Public, no auth).
 * Only returns completed prospects. Used by SSR marketing page.
 */
export const getPilotBySlug = zQuery({
  args: {
    slug: z.string(),
  },
  handler: async (ctx, args) => {
    const prospect = await ctx.db
      .query('pilotProspects')
      .withIndex('by_slug', q => q.eq('slug', args.slug))
      .unique();

    if (!prospect || prospect.generationStatus !== 'completed') {
      return null;
    }

    // Return only public-safe fields
    return {
      companyName: prospect.companyName,
      companyUrl: prospect.companyUrl,
      contactName: prospect.contactName,
      quizSlug: prospect.quizSlug ?? null,
      offerType: prospect.offerType,
      mediaType: prospect.mediaType ?? null,
      mediaUrl: prospect.mediaUrl ?? null,
      mediaStorageId: prospect.mediaStorageId ?? null,
      ctaResponse: prospect.ctaResponse ?? null,
    };
  },
});

/**
 * List all pilot prospects (Admin only).
 */
export const listPilotProspects = zQuery({
  args: {},
  handler: async ctx => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }

    return await ctx.db
      .query('pilotProspects')
      .withIndex('by_user', q => q.eq('userId', user.subject))
      .order('desc')
      .collect();
  },
});

/**
 * Get a pilot prospect by ID (Admin only).
 */
export const getPilotProspectAdmin = zQuery({
  args: {
    prospectId: zid('pilotProspects'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }

    const prospect = await ctx.db.get(args.prospectId);
    if (!prospect) return null;

    return prospect;
  },
});

/**
 * Check if a slug is available (internal, for validation).
 */
export const isSlugAvailable = zInternalQuery({
  args: {
    slug: z.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('pilotProspects')
      .withIndex('by_slug', q => q.eq('slug', args.slug))
      .unique();
    return !existing;
  },
});
