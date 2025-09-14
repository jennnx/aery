import { v } from 'convex/values';
import { internalMutation, mutation } from '../_generated/server';
import type { MutationCtx } from '../_generated/server';
import { requireAuth } from '../users/utils';
import type { Id } from '../_generated/dataModel';
import { workflow, vWorkflowId } from '../workflow';
import { internal } from '../_generated/api';

export const _updateProfilingStatus = internalMutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    profilingState: v.union(
      v.literal('idle'),
      v.literal('running'),
      v.literal('success'),
      v.literal('error')
    ),
    profilingStep: v.union(
      v.literal('classifying'),
      v.literal('researching'),
      v.literal('summarizing'),
      v.null()
    ),
  },
  handler: async (ctx, args) => {
    const { businessProfileId, profilingState, profilingStep } = args;
    await ctx.db.patch(businessProfileId, {
      profilingState,
      profilingStep,
    });
  },
});

export const abortProfiling = mutation({
  args: { businessProfileId: v.id('businessProfiles') },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const doc = await ctx.db.get(args.businessProfileId);
    if (!doc || doc.userId !== user.userId) {
      throw new Error('Not found');
    }
    // Cancel the workflow if present
    if (doc.profilingWorkflowId) {
      await workflow.cancel(
        ctx,
        doc.profilingWorkflowId as unknown as typeof vWorkflowId.type
      );
    }
    // Mark as idle so UI reflects immediately
    await ctx.db.patch(args.businessProfileId, {
      profilingState: 'idle',
      profilingStep: null,
      profilingWorkflowId: null,
    });
    return null;
  },
});

export const setActiveBusinessProfile = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
  },
  handler: async (ctx, args) => {
    const { businessProfileId } = args;

    const user = await requireAuth(ctx);

    await ctx.db.patch(user.convexId, {
      activeBusinessProfileId: businessProfileId,
    });
  },
});

export const setBusinessProfileLogo = mutation({
  args: v.union(
    v.object({
      source: v.literal('url'),
      businessProfileId: v.id('businessProfiles'),
      logoUrl: v.string(),
    }),
    v.object({
      source: v.literal('storage'),
      businessProfileId: v.id('businessProfiles'),
      storageId: v.id('_storage'),
    })
  ),
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const doc = await ctx.db.get(args.businessProfileId);
    if (!doc || doc.userId !== user.userId) {
      throw new Error('Not found');
    }

    if ('logoUrl' in args) {
      let url: string | undefined = args.logoUrl;
      try {
        const parsed = new URL(url);
        if (!(parsed.protocol === 'http:' || parsed.protocol === 'https:')) {
          url = undefined;
        }
      } catch {
        url = undefined;
      }
      await ctx.db.patch(args.businessProfileId, {
        ...(url !== undefined ? { logoUrl: url } : {}),
      });
      return null;
    }

    // storageId path
    const resolved = await ctx.storage.getUrl(args.storageId);
    await ctx.db.patch(args.businessProfileId, {
      ...(resolved != null ? { logoUrl: resolved } : {}),
    });
    return null;
  },
});

/**
 * Creates a new business profile for the user.
 */
export const createBusinessProfile = mutation({
  args: {
    name: v.string(),
    websiteUrl: v.optional(v.string()),
    startProfiling: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    // If there is already a running profiling job for this user, return that profile id
    const existing = await ctx.db
      .query('businessProfiles')
      .withIndex('by_user_id', q => q.eq('userId', user.userId))
      .collect();
    const running = existing.find(p => p.profilingState === 'running');
    if (running) {
      return running._id;
    }
    const id = await _createBusinessProfile(
      ctx,
      user,
      args.name,
      args.websiteUrl
    );

    if (!args.startProfiling) {
      return id;
    }

    if (!args.websiteUrl) {
      throw new Error('Website URL is required to profile a business');
    }

    // Mark as running before starting the workflow
    await ctx.db.patch(id, {
      profilingState: 'running',
      profilingStep: 'classifying',
      profilingWorkflowId: null,
    });

    const workflowId = await workflow.start(
      ctx,
      internal.businessProfiles.workflows.profilingWorkflow,
      {
        businessProfileId: id,
        name: args.name,
        websiteUrl: args.websiteUrl,
      }
    );

    await ctx.db.patch(id, { profilingWorkflowId: workflowId });

    return id;
  },
});

// Refactor so this can be re-used by other mutations
export const _createBusinessProfile = async (
  ctx: MutationCtx,
  // Looser user types so easier when we create new entities.
  user: {
    userId: string;
    convexId: Id<'users'>;
    email: string;
    first_name: string | null;
    last_name: string | null;
  },
  businessProfileName?: string,
  websiteUrl?: string
) => {
  const businessProfileId = await ctx.db.insert('businessProfiles', {
    userId: user.userId,
    name: businessProfileName ?? generateName(user),
    websiteUrl: websiteUrl ?? '',
    profilingState: 'idle',
    profilingStep: null,
    profilingWorkflowId: null,
    isDeleted: false,
  });

  await ctx.db.patch(user.convexId, {
    activeBusinessProfileId: businessProfileId,
  });

  return businessProfileId;
};

const generateName = (user: {
  first_name: string | null;
  last_name: string | null;
  email: string;
}) => {
  if (user.first_name && user.last_name) {
    return `${user.first_name} ${user.last_name}'s Business`;
  }

  if (user.first_name) {
    return `${user.first_name}'s Business`;
  }

  return `${user.email}'s Business`;
};

export const saveBusinessResearchAndSummary = internalMutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    research: v.string(),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const { businessProfileId, research, summary } = args;
    await ctx.db.patch(businessProfileId, { research, summary });
  },
});
