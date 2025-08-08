import { v } from "convex/values";
import { workflow } from "../workflow";
import { internal } from "../_generated/api";
import { mutation } from "../_generated/server";

// for now, websiteurl is required.
export const profilingWorkflow = workflow.define({
  args: {
    businessProfileId: v.id("businessProfiles"),
    name: v.string(),
    websiteUrl: v.string(),
  },
  handler: async (step, args) => {
    const { businessProfileId, name, websiteUrl } = args;

    // Set step to classifying before starting
    await step.runMutation(
      internal.businessProfiles.mutations._updateProfilingStatus,
      {
        businessProfileId,
        profilingState: "running",
        profilingStep: "classifying",
      },
    );

    const category = await step.runAction(
      internal.businessProfiles.actions.classifyBusinessProfile,
      {
        name,
        websiteUrl,
      },
    );

    // Switch to researching before running
    await step.runMutation(
      internal.businessProfiles.mutations._updateProfilingStatus,
      {
        businessProfileId,
        profilingState: "running",
        profilingStep: "researching",
      },
    );
    const research = await step.runAction(
      internal.businessProfiles.actions.researchBusinessProfile,
      {
        name,
        websiteUrl,
        category,
      },
    );

    // Switch to summarizing before running
    await step.runMutation(
      internal.businessProfiles.mutations._updateProfilingStatus,
      {
        businessProfileId,
        profilingState: "running",
        profilingStep: "summarizing",
      },
    );
    const summary = await step.runAction(
      internal.businessProfiles.actions.summarizeBusinessProfile,
      {
        research: research,
      },
    );

    await step.runMutation(
      internal.businessProfiles.mutations.saveBusinessResearchAndSummary,
      {
        businessProfileId,
        research: research,
        summary: summary,
      },
    );

    await step.runMutation(
      internal.businessProfiles.mutations._updateProfilingStatus,
      {
        businessProfileId,
        profilingState: "success",
        profilingStep: "summarizing",
      },
    );
  },
});

export const startProfilingWorkflow = mutation({
  args: {
    businessProfileId: v.id("businessProfiles"),
    name: v.string(),
    websiteUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const { businessProfileId, name, websiteUrl } = args;
    await workflow.start(
      ctx,
      internal.businessProfiles.workflows.profilingWorkflow,
      {
        businessProfileId,
        name,
        websiteUrl,
      },
    );
  },
});
