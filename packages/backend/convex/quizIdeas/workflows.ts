import { workflow } from '../workflow';
import {
  userPreferencesV,
  userPreferencesZ,
  ideationResultZ,
} from './validators';
import { internal } from '../_generated/api';
import { toSnippet } from '../researchPacks/utils';
import { isProfiled } from '../businessProfiles/utils';
import type { Doc, Id } from '../_generated/dataModel';
import type { ProfiledBusinessProfile } from '../businessProfiles/utils';
import { z } from 'zod';
import { requireAuth } from '../users/utils';
import { filterPack } from './actions';
import { zInternalMutation, zMutation } from '../utils/zod';
import { zid } from 'convex-helpers/server/zod';
import { v } from 'convex/values';

// High-level workflow to ideate quiz concepts for a user's business
// Steps:
//  1) Fetch user's business profile
//  2) Grab the right set of ResearchPacks via the router prompt
//  3) Make an LLM query to actually do the ideation
//  4) Save and return the result
export const ideateQuizWorkflow = workflow.define({
  args: {
    // Required knobs collected from onboarding/editor
    preferences: userPreferencesV,
    workosUserId: v.string(),
    ideationId: v.id('quizIdeations'),
  },
  workpoolOptions: {
    defaultRetryBehavior: {
      maxAttempts: 3,
      initialBackoffMs: 1000,
      base: 2,
    },
  },
  handler: async (step, args) => {
    // Job record was created before starting the workflow. Use ideationId throughout.

    // =====================================
    // Step 1) Fetch user's business profile
    // -------------------------------------
    // Use the server-verified userId captured at start time. Workflows do not
    // inherit auth context, so we cannot call requireAuth within steps.
    // NOTE: We require a business profile id from the client payload and
    // verify ownership server-side before proceeding.
    const targetBusinessProfileId =
      (args.preferences.businessProfileId as Id<'businessProfiles'>) ?? null;

    if (!targetBusinessProfileId) {
      throw new Error('No business profile selected');
    }

    const businessProfile: Doc<'businessProfiles'> = await step.runQuery(
      internal.businessProfiles.queries._getBusinessProfileForUser,
      {
        businessProfileId: targetBusinessProfileId,
        workosUserId: args.workosUserId,
      }
    );

    if (!isProfiled(businessProfile)) {
      throw new Error('Business profile is not profiled');
    }
    const profiledBusinessProfile: ProfiledBusinessProfile = businessProfile;

    // =====================================
    // Step 2) Grab ResearchPacks via router prompt
    // --------------------------------------------
    // Update job to routing step
    await step.runMutation(
      internal.quizIdeas.workflows._updateIdeationStatusById,
      {
        ideationId: args.ideationId,
        state: 'running',
        step: 'routing',
      }
    );

    const allPacks: Array<Doc<'researchPacks'>> = await step.runQuery(
      internal.researchPacks.queries.getAll,
      {}
    );

    const routedPacks: {
      match_high: Array<Id<'researchPacks'>>;
      match_partial: Array<Id<'researchPacks'>>;
    } = await step.runAction(internal.quizIdeas.actions.routeResearchPacks, {
      businessProfileResearch: profiledBusinessProfile.research,
      userPreferences: {
        primaryGoal: args.preferences.primaryGoal,
        additionalRequests: args.preferences.additionalRequests,
      },
      researchPackSnippets: allPacks.map(toSnippet),
    });

    const isDoc = (
      value: Doc<'researchPacks'> | undefined
    ): value is Doc<'researchPacks'> => Boolean(value);

    const packs = {
      match_high: routedPacks.match_high
        .map((id: Id<'researchPacks'>) =>
          allPacks.find((pack: Doc<'researchPacks'>) => pack._id === id)
        )
        .filter(isDoc)
        .map(filterPack),
      match_partial: routedPacks.match_partial
        .map((id: Id<'researchPacks'>) =>
          allPacks.find((pack: Doc<'researchPacks'>) => pack._id === id)
        )
        .filter(isDoc)
        .map(filterPack),
    };

    // No need for partial if high-match is present
    if (packs.match_high.length > 0) {
      packs.match_partial = [];
    } else if (packs.match_partial.length > 3) {
      packs.match_partial = packs.match_partial.slice(0, 3);
    }

    // Step 3) Make an LLM query to do the ideation
    // --------------------------------------------
    // Using the routed packs + business profile + preferences, generate quiz ideas.
    //
    // Update job to ideating step
    await step.runMutation(
      internal.quizIdeas.workflows._updateIdeationStatusById,
      {
        ideationId: args.ideationId,
        state: 'running',
        step: 'ideating',
      }
    );

    const ideation: z.infer<typeof ideationResultZ> = await step.runAction(
      internal.quizIdeas.actions.ideateQuiz,
      {
        workosUserId: args.workosUserId,
        businessProfileResearch: profiledBusinessProfile.research,
        userPreferences: {
          primaryGoal: args.preferences.primaryGoal,
          additionalRequests: args.preferences.additionalRequests,
        },
        researchPacks: {
          match_high: packs.match_high,
          match_partial: packs.match_partial,
        },
      }
    );
    // =====================================
    // Step 4) Persist result and mark success
    // ----------------------------------
    await step.runMutation(
      internal.quizIdeas.workflows._completeIdeationJobById,
      {
        ideationId: args.ideationId,
        result: ideation,
      }
    );
    return ideation;
  },
});

// Small helper to kick off the workflow
export const startIdeateQuizWorkflow = zMutation({
  args: {
    preferences: userPreferencesZ,
  },
  handler: async (ctx, args) => {
    // Authenticate the caller and capture a trusted userId for the workflow
    const me = await requireAuth(ctx);
    // Always create a new ideation job (append-only semantics)
    const ideationId = await ctx.runMutation(
      internal.quizIdeas.workflows._createIdeationJob,
      {
        workosUserId: me.workosUserId,
        businessProfileId: args.preferences
          .businessProfileId as Id<'businessProfiles'>,
        preferences: args.preferences,
      }
    );
    const workflowId = await workflow.start(
      ctx,
      internal.quizIdeas.workflows.ideateQuizWorkflow,
      {
        preferences: args.preferences,
        workosUserId: me.workosUserId,
        ideationId,
      }
    );

    // Store workflow id on the specific ideation row
    await ctx.runMutation(internal.quizIdeas.workflows._setWorkflowId, {
      ideationId,
      workflowId,
    });
  },
});

// Internal mutations used by the workflow to track status and results
export const _createIdeationJob = zInternalMutation({
  args: {
    workosUserId: z.string(),
    businessProfileId: zid('businessProfiles'),
    preferences: userPreferencesZ,
  },
  returns: zid('quizIdeations'),
  handler: async (ctx, args) => {
    const id = await ctx.db.insert('quizIdeations', {
      userId: args.workosUserId,
      businessProfileId: args.businessProfileId,
      state: 'running',
      step: 'routing',
      workflowId: null,
      preferences: args.preferences,
    });
    return id;
  },
});

export const _setWorkflowId = zInternalMutation({
  args: {
    ideationId: zid('quizIdeations'),
    workflowId: z.string(),
  },
  returns: z.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.ideationId, { workflowId: args.workflowId });
    return null;
  },
});

export const _updateIdeationStatusById = zInternalMutation({
  args: {
    ideationId: zid('quizIdeations'),
    state: z.enum(['idle', 'running', 'success', 'error']),
    step: z.union([z.literal('routing'), z.literal('ideating'), z.null()]),
  },
  returns: z.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.ideationId, { state: args.state, step: args.step });
    return null;
  },
});

export const _completeIdeationJobById = zInternalMutation({
  args: {
    ideationId: zid('quizIdeations'),
    result: ideationResultZ,
  },
  returns: z.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.ideationId, {
      state: 'success',
      step: null,
      result: args.result,
    });
    return null;
  },
});

// Public mutation to restart ideation using last preferences or tweaks
export const restartIdeation = zMutation({
  args: {
    businessProfileId: zid('businessProfiles'),
    mode: z.enum(['start_over', 'regenerate']),
    tweak: z.string().optional(),
  },
  handler: async (ctx, args) => {
    const me = await requireAuth(ctx);

    // Load last job to extract previous preferences
    const last = await ctx.db
      .query('quizIdeations')
      .withIndex('by_user_and_profile', q =>
        q
          .eq('userId', me.workosUserId)
          .eq('businessProfileId', args.businessProfileId)
      )
      .order('desc')
      .first();

    // Derive new preferences: either start clean from stored preferences or append tweak
    const prevPrefs = last?.preferences ?? null;
    const newPrefs = (() => {
      if (!prevPrefs) return null;
      if (args.mode === 'start_over') return prevPrefs;
      // regenerate: append tweak to additionalRequests
      const additional = [prevPrefs.additionalRequests, args.tweak]
        .filter(Boolean)
        .join('\n\n');
      return { ...prevPrefs, additionalRequests: additional };
    })();

    if (!newPrefs) {
      throw new Error('No previous preferences to restart from');
    }

    // Always create a new ideation job row for restart/regenerate
    const ideationId = await ctx.runMutation(
      internal.quizIdeas.workflows._createIdeationJob,
      {
        workosUserId: me.workosUserId,
        businessProfileId: args.businessProfileId,
        preferences: newPrefs,
      }
    );

    // Start workflow with updated preferences targeting the new row
    const workflowId = await workflow.start(
      ctx,
      internal.quizIdeas.workflows.ideateQuizWorkflow,
      {
        preferences: newPrefs,
        workosUserId: me.workosUserId,
        ideationId,
      }
    );
    await ctx.runMutation(internal.quizIdeas.workflows._setWorkflowId, {
      ideationId,
      workflowId,
    });
  },
});
