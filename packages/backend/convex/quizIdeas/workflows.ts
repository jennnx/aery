import { mutation } from "../_generated/server";
import { workflow } from "../workflow";
import { userPreferencesValidator } from "./validators";
import { internal } from "../_generated/api";
import { toSnippet } from "../researchPacks/utils";
import { isProfiled } from "../businessProfiles/utils";
import type { Doc, Id } from "../_generated/dataModel";
import type { User } from "../users/utils";
import type { ProfiledBusinessProfile } from "../businessProfiles/utils";
import { ideationResultZ } from "./validators";
import type { z } from "zod";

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
  },
  handler: async (step, args) => {
    // =====================================
    // Step 1) Fetch user's business profile
    // -------------------------------------
    // Resolve the active profile for the current user via auth helpers.
    //
    const me: User = await step.runQuery(internal.users.queries.me, {});
    // NOTE: Should ensure the profiling is finished.
    // Todo. And in the client side, should enforce this we never access an unprofiled profile.
    if (!me.activeBusinessProfileId) {
      throw new Error("No active business profile");
    }

    const businessProfile: Doc<"businessProfiles"> = await step.runQuery(
      internal.businessProfiles.queries.getBusinessProfile,
      { businessProfileId: me.activeBusinessProfileId }
    );

    if (!isProfiled(businessProfile)) {
      throw new Error("Business profile is not profiled");
    }
    const profiledBusinessProfile: ProfiledBusinessProfile = businessProfile;

    // =====================================
    // Step 2) Grab ResearchPacks via router prompt
    // --------------------------------------------
    const allPacks: Array<Doc<"researchPacks">> = await step.runQuery(
      internal.researchPacks.queries.getAll,
      {}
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
      value: Doc<"researchPacks"> | undefined
    ): value is Doc<"researchPacks"> => Boolean(value);

    const packs = {
      match_high: routedPacks.match_high
        .map((id: Id<"researchPacks">) =>
          allPacks.find((pack: Doc<"researchPacks">) => pack._id === id)
        )
        .filter(isDoc),
      match_partial: routedPacks.match_partial
        .map((id: Id<"researchPacks">) =>
          allPacks.find((pack: Doc<"researchPacks">) => pack._id === id)
        )
        .filter(isDoc),
    } as const;

    // =====================================
    // Step 3) Make an LLM query to do the ideation
    // --------------------------------------------
    // Using the routed packs + business profile + preferences, generate quiz ideas.
    //
    const ideation: z.infer<typeof ideationResultZ> = await step.runAction(
      internal.quizIdeas.actions.ideateQuiz,
      {
        userId: me.userId,
        businessProfileResearch: profiledBusinessProfile.research,
        userPreferences: {
          primaryGoal: args.preferences.primaryGoal,
          additionalRequests: args.preferences.additionalRequests,
        },
        researchPacks: {
          match_high: packs.match_high.map(toSnippet),
          match_partial: packs.match_partial.map(toSnippet),
        },
      }
    );
    // =====================================
    // Step 4) Return the result (no persistence needed)
    // ----------------------------------
    return ideation;
  },
});

// Small helper to kick off the workflow
export const startIdeateQuzWorkflow = mutation({
  args: {
    preferences: userPreferencesValidator,
  },
  handler: async (_ctx, _args) => {
    // Kick off the workflow
    // await workflow.start(
    //   ctx,
    //   internal.quizIdeas.workflows.ideateQuzWorkflow,
    //   args,
    // );
  },
});
