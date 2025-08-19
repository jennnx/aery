import { internalMutation, mutation } from "../_generated/server";
import { workflow } from "../workflow";
import { userPreferencesValidator } from "./validators";
import { internal } from "../_generated/api";
import { toSnippet } from "../researchPacks/utils";
import { isProfiled } from "../businessProfiles/utils";
import type { Doc, Id } from "../_generated/dataModel";
import type { ProfiledBusinessProfile } from "../businessProfiles/utils";
import { ideationResultZ } from "./validators";
import type { z } from "zod";
import { v } from "convex/values";
import { requireAuth } from "../users/utils";
import { filterPack } from "./actions";

// High-level workflow to ideate quiz concepts for a user's business
// Steps:
//  1) Fetch user's business profile
//  2) Grab the right set of ResearchPacks via the router prompt
//  3) Make an LLM query to actually do the ideation
//  4) Save and return the result
export const ideateQuzWorkflow = workflow.define({
  args: {
    // Required knobs collected from onboarding/editor
    preferences: userPreferencesValidator,
    userId: v.string(),
  },
  handler: async (step, args) => {
    // Ensure or create a job record so UI can track this workflow
    await step.runMutation(internal.quizIdeas.workflows._ensureIdeationJob, {
      userId: args.userId,
      businessProfileId: args.preferences
        .businessProfileId as Id<"businessProfiles">,
      preferences: args.preferences,
    });

    // =====================================
    // Step 1) Fetch user's business profile
    // -------------------------------------
    // Use the server-verified userId captured at start time. Workflows do not
    // inherit auth context, so we cannot call requireAuth within steps.
    // NOTE: We require a business profile id from the client payload and
    // verify ownership server-side before proceeding.
    const targetBusinessProfileId =
      (args.preferences.businessProfileId as Id<"businessProfiles">) ?? null;

    if (!targetBusinessProfileId) {
      throw new Error("No business profile selected");
    }

    const businessProfile: Doc<"businessProfiles"> = await step.runQuery(
      internal.businessProfiles.queries._getBusinessProfileForUser,
      { businessProfileId: targetBusinessProfileId, userId: args.userId },
    );

    if (!isProfiled(businessProfile)) {
      throw new Error("Business profile is not profiled");
    }
    const profiledBusinessProfile: ProfiledBusinessProfile = businessProfile;

    // =====================================
    // Step 2) Grab ResearchPacks via router prompt
    // --------------------------------------------
    // Update job to routing step
    await step.runMutation(internal.quizIdeas.workflows._updateIdeationStatus, {
      userId: args.userId,
      businessProfileId: targetBusinessProfileId,
      state: "running",
      step: "routing",
    });

    const allPacks: Array<Doc<"researchPacks">> = await step.runQuery(
      internal.researchPacks.queries.getAll,
      {},
    );

    const routedPacks: {
      match_high: Array<Id<"researchPacks">>;
      match_partial: Array<Id<"researchPacks">>;
    } = await step.runAction(internal.quizIdeas.actions.routeResearchPacks, {
      businessProfileResearch: profiledBusinessProfile.research,
      userPreferences: {
        primaryGoal: args.preferences.primaryGoal,
        additionalRequests: args.preferences.additionalRequests,
      },
      researchPackSnippets: allPacks.map(toSnippet),
    });

    const isDoc = (
      value: Doc<"researchPacks"> | undefined,
    ): value is Doc<"researchPacks"> => Boolean(value);

    const packs = {
      match_high: routedPacks.match_high
        .map((id: Id<"researchPacks">) =>
          allPacks.find((pack: Doc<"researchPacks">) => pack._id === id),
        )
        .filter(isDoc)
        .map(filterPack),
      match_partial: routedPacks.match_partial
        .map((id: Id<"researchPacks">) =>
          allPacks.find((pack: Doc<"researchPacks">) => pack._id === id),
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
    await step.runMutation(internal.quizIdeas.workflows._updateIdeationStatus, {
      userId: args.userId,
      businessProfileId: targetBusinessProfileId,
      state: "running",
      step: "ideating",
    });

    const ideation: z.infer<typeof ideationResultZ> = await step.runAction(
      internal.quizIdeas.actions.ideateQuiz,
      {
        userId: args.userId,
        businessProfileResearch: profiledBusinessProfile.research,
        userPreferences: {
          primaryGoal: args.preferences.primaryGoal,
          additionalRequests: args.preferences.additionalRequests,
        },
        researchPacks: {
          match_high: packs.match_high,
          match_partial: packs.match_partial,
        },
      },
    );
    // =====================================
    // Step 4) Persist result and mark success
    // ----------------------------------
    await step.runMutation(internal.quizIdeas.workflows._completeIdeationJob, {
      userId: args.userId,
      businessProfileId: targetBusinessProfileId,
      result: ideation,
    });
    return ideation;
  },
});

// Small helper to kick off the workflow
export const startIdeateQuzWorkflow = mutation({
  args: {
    preferences: userPreferencesValidator,
  },
  handler: async (ctx, args) => {
    // Authenticate the caller and capture a trusted userId for the workflow
    const me = await requireAuth(ctx);
    const workflowId = await workflow.start(
      ctx,
      internal.quizIdeas.workflows.ideateQuzWorkflow,
      {
        preferences: args.preferences,
        userId: me.userId,
      },
    );

    // Store workflow id on job so UI can poll its lifecycle
    await ctx.db
      .query("quizIdeations")
      .withIndex("by_user_and_profile", (q) =>
        q
          .eq("userId", me.userId)
          .eq(
            "businessProfileId",
            args.preferences.businessProfileId as Id<"businessProfiles">,
          ),
      )
      .first()
      .then(async (existing) => {
        if (existing) {
          await ctx.db.patch(existing._id, {
            workflowId,
            preferences: args.preferences,
          });
        }
      });
  },
});

// Internal mutations used by the workflow to track status and results
export const _ensureIdeationJob = internalMutation({
  args: {
    userId: v.string(),
    businessProfileId: v.id("businessProfiles"),
    preferences: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("quizIdeations")
      .withIndex("by_user_and_profile", (q) =>
        q
          .eq("userId", args.userId)
          .eq("businessProfileId", args.businessProfileId),
      )
      .first();
    if (existing) {
      if (existing.state !== "running") {
        await ctx.db.patch(existing._id, {
          state: "running",
          step: "routing",
          result: undefined,
          workflowId: null,
          preferences: args.preferences ?? existing.preferences ?? null,
        });
      }
      return existing._id;
    }
    const id = await ctx.db.insert("quizIdeations", {
      userId: args.userId,
      businessProfileId: args.businessProfileId,
      state: "running",
      step: "routing",
      workflowId: null,
      preferences: args.preferences ?? null,
    });
    return id;
  },
});

export const _updateIdeationStatus = internalMutation({
  args: {
    userId: v.string(),
    businessProfileId: v.id("businessProfiles"),
    state: v.union(
      v.literal("idle"),
      v.literal("running"),
      v.literal("success"),
      v.literal("error"),
    ),
    step: v.union(v.literal("routing"), v.literal("ideating"), v.null()),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("quizIdeations")
      .withIndex("by_user_and_profile", (q) =>
        q
          .eq("userId", args.userId)
          .eq("businessProfileId", args.businessProfileId),
      )
      .first();
    if (!row) return null;
    await ctx.db.patch(row._id, { state: args.state, step: args.step });
    return null;
  },
});

export const _completeIdeationJob = internalMutation({
  args: {
    userId: v.string(),
    businessProfileId: v.id("businessProfiles"),
    result: v.object({
      concepts: v.array(
        v.object({
          slot: v.union(
            v.literal("best"),
            v.literal("runner_up"),
            v.literal("creative"),
          ),
          title: v.string(),
          description: v.string(),
          isDynamic: v.boolean(),
          dynamicDescription: v.union(v.string(), v.null()),
          supportingStat: v.object({ text: v.string(), source: v.string() }),
        }),
      ),
    }),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("quizIdeations")
      .withIndex("by_user_and_profile", (q) =>
        q
          .eq("userId", args.userId)
          .eq("businessProfileId", args.businessProfileId),
      )
      .first();
    if (!row) return null;
    await ctx.db.patch(row._id, {
      state: "success",
      step: null,
      result: args.result,
    });
    return null;
  },
});

// Public mutation to restart ideation using last preferences or tweaks
export const restartIdeation = mutation({
  args: {
    businessProfileId: v.id("businessProfiles"),
    mode: v.union(v.literal("start_over"), v.literal("regenerate")),
    tweak: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await requireAuth(ctx);

    // Load last job to extract previous preferences
    const last = await ctx.db
      .query("quizIdeations")
      .withIndex("by_user_and_profile", (q) =>
        q
          .eq("userId", me.userId)
          .eq("businessProfileId", args.businessProfileId),
      )
      .first();

    // Derive new preferences: either start clean from stored preferences or append tweak
    const prevPrefs = last?.preferences ?? null;
    const newPrefs = (() => {
      if (!prevPrefs) return null;
      if (args.mode === "start_over") return prevPrefs;
      // regenerate: append tweak to additionalRequests
      const additional = [prevPrefs.additionalRequests, args.tweak]
        .filter(Boolean)
        .join("\n\n");
      return { ...prevPrefs, additionalRequests: additional };
    })();

    if (!newPrefs) {
      throw new Error("No previous preferences to restart from");
    }

    // Transition job to running and store updated preferences
    if (last) {
      await ctx.db.patch(last._id, {
        state: "running",
        step: "routing",
        result: undefined,
        workflowId: null,
        preferences: newPrefs,
      });
    } else {
      await ctx.db.insert("quizIdeations", {
        userId: me.userId,
        businessProfileId: args.businessProfileId,
        state: "running",
        step: "routing",
        workflowId: null,
        preferences: newPrefs,
      });
    }

    // Start workflow with updated preferences
    await workflow.start(ctx, internal.quizIdeas.workflows.ideateQuzWorkflow, {
      preferences: newPrefs,
      userId: me.userId,
    });
  },
});
