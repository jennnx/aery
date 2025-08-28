import { mutation } from "../_generated/server";
import { v } from "convex/values";
import { QuizDraftPayloadSchema, validateReleasePayload } from "@aery/types";
import { requireAuth } from "../users/utils";
import stringify from "fast-json-stable-stringify";
import type { Id } from "../_generated/dataModel";

// Upsert the single draft for a quiz (autosave target)
export const upsertDraft = mutation({
  args: {
    quizId: v.id("quizzes"),
    payload: v.any(),
  },
  returns: v.union(
    v.object({
      ok: v.literal(true),
      draftId: v.id("quizDrafts"),
      updatedAt: v.number(),
    }),
    v.object({
      ok: v.literal(false),
      code: v.string(),
      message: v.optional(v.string()),
      errors: v.optional(v.array(v.string())),
      issues: v.optional(
        v.array(v.object({ path: v.string(), message: v.string() })),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.userId) {
      return { ok: false as const, code: "UNAUTHORIZED", message: "Not found" };
    }
    const parsed = QuizDraftPayloadSchema.safeParse(args.payload);
    if (!parsed.success) {
      const errors = parsed.error.issues.map(
        (i) => `${i.path.join(".")}: ${i.message}`,
      );
      const issues = parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      }));
      return { ok: false as const, code: "VALIDATION_ERROR", errors, issues };
    }

    const updatedAt = Date.now();

    // Enforce one-draft-per-quiz policy via index + unique() guard
    const existing = await ctx.db
      .query("quizDrafts")
      .withIndex("by_quiz", (q) => q.eq("quizId", args.quizId))
      .unique();

    if (existing) {
      // If payload is unchanged, do not bump updatedAt (avoid publish race with autosave)
      const prevCanonical = stringify(existing.payload);
      const nextCanonical = stringify(parsed.data);
      if (prevCanonical === nextCanonical) {
        return {
          ok: true as const,
          draftId: existing._id,
          updatedAt: existing.updatedAt,
        };
      }
      await ctx.db.patch(existing._id, {
        payload: parsed.data,
        updatedAt,
        updatedBy: user.userId,
      });
      return { ok: true as const, draftId: existing._id, updatedAt };
    }

    const draftId = await ctx.db.insert("quizDrafts", {
      quizId: args.quizId,
      updatedAt,
      updatedBy: user.userId,
      payload: parsed.data,
    });
    return { ok: true as const, draftId, updatedAt };
  },
});

// Create a brand new minimal quiz and its blank draft; return the quiz id
export const createMinimalQuiz = mutation({
  args: {
    businessProfileId: v.id("businessProfiles"),
    title: v.string(),
    // Persist the chosen idea for future generation steps
    idea: v.object({
      slot: v.union(
        v.literal("best"),
        v.literal("runner_up"),
        v.literal("creative"),
      ),
      isDynamic: v.boolean(),
      ideationId: v.id("quizIdeations"),
    }),
  },
  returns: v.id("quizzes"),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    // Create a unique slug for hosted runtime from the title
    const baseSlug = args.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/--+/g, "-");

    let slugCandidate = baseSlug || "quiz";
    // Ensure uniqueness by probing the by_slug index; add short suffix on conflict
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const existing = await ctx.db
        .query("quizzes")
        .withIndex("by_slug", (q) => q.eq("slug", slugCandidate))
        .unique();
      if (!existing) break;
      const suffix = Math.random().toString(36).slice(2, 6);
      slugCandidate = `${baseSlug}-${suffix}`;
    }

    // Insert quiz first (no draftId field in schema; rely on 1:1 via draft index)
    const quizId = await ctx.db.insert("quizzes", {
      title: args.title.trim(),
      businessProfileId: args.businessProfileId,
      userId: user.userId,
      slug: slugCandidate,
      createdFromIdeation: {
        ideationId: args.idea.ideationId,
        slot: args.idea.slot,
      },
      activeReleaseId: null,
    });

    const minimalDraft = {
      Q: [],
      L: {
        results: {
          mode: args.idea.isDynamic
            ? ("ai-generated" as const)
            : ("static-predefined" as const),
        },
      },
      C: {},
      metadata: { source: "onboarding" },
    } as const;

    // Validate the draft shape with the shared schema
    const parsed = QuizDraftPayloadSchema.parse(minimalDraft);
    const _draftId = await ctx.db.insert("quizDrafts", {
      quizId: quizId,
      updatedAt: Date.now(),
      updatedBy: user.userId,
      payload: parsed,
    });

    // Mark user onboarded after first quiz creation
    await ctx.db.patch(user.convexId, { isOnboarded: true });
    return quizId;
  },
});

// Helper guard to enforce immutability of createdFromIdeation on quiz updates
// Not needed now, but use when we create a patch path for quiz updates
function _assertCreatedFromIdeationImmutable(
  existing: {
    createdFromIdeation?: {
      ideationId: Id<"quizIdeations">;
      slot: "best" | "runner_up" | "creative";
    } | null;
  },
  next?: {
    createdFromIdeation?: {
      ideationId: Id<"quizIdeations">;
      slot: "best" | "runner_up" | "creative";
    } | null;
  },
) {
  if (!next || next.createdFromIdeation === undefined) return;
  const was = existing.createdFromIdeation ?? null;
  const will = next.createdFromIdeation ?? null;
  if (was === null && will !== null) {
    // Allow only during initial creation; not via update paths
    throw new Error(
      "IMMUTABLE_FIELD: createdFromIdeation cannot be set via update",
    );
  }
  const same = JSON.stringify(was) === JSON.stringify(will);
  if (!same) {
    throw new Error(
      "IMMUTABLE_FIELD: createdFromIdeation cannot be changed once set",
    );
  }
}

// Publish Draft -> Release, validate strictly, reject if identical to previous release
export const publishDraft = mutation({
  args: {
    quizId: v.id("quizzes"),
    expectedUpdatedAt: v.optional(v.number()),
  },
  returns: v.union(
    v.object({
      ok: v.literal(true),
      releaseId: v.id("quizReleases"),
      version: v.number(),
    }),
    v.object({
      ok: v.literal(false),
      code: v.string(),
      message: v.optional(v.string()),
      errors: v.optional(v.array(v.string())),
      issues: v.optional(
        v.array(v.object({ path: v.string(), message: v.string() })),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.userId) {
      return { ok: false as const, code: "UNAUTHORIZED", message: "Not found" };
    }

    // Determine the payload to publish from the persisted draft
    const draft = await ctx.db
      .query("quizDrafts")
      .withIndex("by_quiz", (q) => q.eq("quizId", args.quizId))
      .unique();
    if (!draft) {
      return {
        ok: false as const,
        code: "NOT_FOUND",
        message: "No draft to publish",
      };
    }
    /**
     * * Note: This check prevents race conditions.
     * * The frontend should ensure before publishing that:
     * *   1. They manually save a draft via `upsertDraft + getDraft`
     * *   2. They get the draft's `updatedAt` timestamp
     * *   3. They pass this timestamp to `publishDraft`
     */
    if (
      args.expectedUpdatedAt !== undefined &&
      draft.updatedAt !== args.expectedUpdatedAt
    ) {
      return {
        ok: false as const,
        code: "STALE_DRAFT",
        message:
          "Draft timestamp mismatch; please save/reload before publishing",
      };
    }
    const payloadToPublish = draft.payload;

    // Strict validation for Release
    const validation = validateReleasePayload(payloadToPublish);
    if (!validation.ok) {
      return {
        ok: false as const,
        code: "VALIDATION_ERROR",
        errors: validation.errors,
      };
    }

    // Determine next version and detect identical content
    const latest = await ctx.db
      .query("quizReleases")
      .withIndex("by_quiz_version", (q) => q.eq("quizId", args.quizId))
      .order("desc")
      .take(1);

    const latestRelease = latest[0] ?? null;
    const nextVersion = latestRelease ? latestRelease.version + 1 : 1;

    if (latestRelease) {
      const prevCanonical = stringify(latestRelease.payload);
      const nextCanonical = stringify(payloadToPublish);
      if (prevCanonical === nextCanonical) {
        return {
          ok: false as const,
          code: "NO_CHANGES",
          message: "Draft payload is identical to the previous release",
        };
      }
    }

    // Insert release
    const releaseId = await ctx.db.insert("quizReleases", {
      quizId: args.quizId,
      version: nextVersion,
      publishedAt: Date.now(),
      publishedBy: user.userId,
      payload: payloadToPublish,
    });

    // Activate newly published release
    await ctx.db.patch(args.quizId, { activeReleaseId: releaseId });

    return { ok: true as const, releaseId, version: nextVersion };
  },
});

// Activate a specific release for a quiz
export const activateRelease = mutation({
  args: {
    quizId: v.id("quizzes"),
    releaseId: v.id("quizReleases"),
  },
  returns: v.union(
    v.object({ ok: v.literal(true) }),
    v.object({
      ok: v.literal(false),
      code: v.string(),
      message: v.optional(v.string()),
    }),
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.userId) {
      return { ok: false as const, code: "UNAUTHORIZED", message: "Not found" };
    }

    const release = await ctx.db.get(args.releaseId);
    if (!release || release.quizId !== args.quizId) {
      return {
        ok: false as const,
        code: "NOT_FOUND",
        message: "Release not found",
      };
    }

    await ctx.db.patch(args.quizId, { activeReleaseId: args.releaseId });
    return { ok: true as const };
  },
});
