import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { ideationResultV } from './quizIdeas/validators';

export default defineSchema({
  // As much as possible, use WorkOS as source of truth. Only use user table for saving things like config and preferences.
  users: defineTable({
    workosUserId: v.string(),
    activeBusinessProfileId: v.union(v.id('businessProfiles'), v.null()),
    isOnboarded: v.boolean(),
  }).index('by_workos_user_id', ['workosUserId']),

  // Business profile management
  businessProfiles: defineTable({
    // required
    userId: v.string(),
    name: v.string(),

    logoUrl: v.optional(v.string()),
    logoStorageId: v.optional(v.id('_storage')),
    websiteUrl: v.optional(v.string()),

    // Profiling status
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
    profilingWorkflowId: v.union(v.string(), v.null()),

    // Fields populated by profiling pipeline
    research: v.optional(v.string()),
    summary: v.optional(v.string()),

    // All information is stored in markdown in the 'research' field.
    // If we stored individual fields in the db, it would look like this:
    //   location: v.optional(v.string()),
    //   whatYouSell: v.optional(v.string()), // Plain english, 1-2 sentences
    //   products: v.optional(
    //     v.array(v.object({ name: v.string(), description: v.string() }))
    //   ),
    //   targetCustomers: v.optional(v.array(v.string())),
    //   primaryCTA: v.optional(v.string()), // e.g. "Book a Call", "Book a Visit", "Learn More"
    //   offerLadder: v.optional(
    //     v.array(
    //       v.object({
    //         step: v.number(),
    //         description: v.string(),
    //       })
    //     )
    //   ),
    //   voice: v.optional(v.string()), // primary voice and tone

    isDeleted: v.boolean(),
  }).index('by_user_id', ['userId']),

  researchPacks: defineTable({
    vertical: v.string(),
    businessModel: v.string(),
    compiledAt: v.string(),
    sources: v.array(
      v.object({
        id: v.string(),
        title: v.string(),
        url: v.string(),
      })
    ),
    statistics: v.array(
      v.object({
        id: v.string(),
        text: v.string(),
        source: v.string(),
      })
    ),
    report: v.string(),
  }).index('by_compiled_at', ['compiledAt']),

  // Quiz Ideation jobs (workflow tracking + results)
  quizIdeations: defineTable({
    userId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    // Workflow status
    state: v.union(
      v.literal('idle'),
      v.literal('running'),
      v.literal('success'),
      v.literal('error')
    ),
    step: v.union(v.literal('routing'), v.literal('ideating'), v.null()),
    workflowId: v.union(v.string(), v.null()),
    // Last used preferences for regeneration flows
    preferences: v.any(),
    // Result payload (stored once finished)
    result: v.optional(ideationResultV),
  }).index('by_user_and_profile', ['userId', 'businessProfileId']),

  // Main quiz table
  quizzes: defineTable({
    title: v.string(),

    businessProfileId: v.id('businessProfiles'),
    userId: v.string(),
    // Public-facing identifier for hosted runtime
    slug: v.string(),
    // Link to the ideation that produced this quiz (append-only elsewhere)
    createdFromIdeation: v.optional(
      v.object({
        ideationId: v.id('quizIdeations'),
        slot: v.union(
          v.literal('best'),
          v.literal('runner_up'),
          v.literal('creative')
        ),
      })
    ),

    // Active immutable release used by the runtime (null if none activated)
    // Quiz-Release is 1-to-N but there exists at most one active release per quiz.
    activeReleaseId: v.union(v.id('quizReleases'), v.null()),
  })
    .index('by_business_profile', ['businessProfileId'])
    .index('by_user', ['userId'])
    .index('by_user_and_profile', ['userId', 'businessProfileId'])
    .index('by_slug', ['slug'])
    .index('by_active_release', ['activeReleaseId']),

  // Editor Drafts (mutable, autosaved). Stores the working payload.
  quizDrafts: defineTable({
    quizId: v.id('quizzes'),
    updatedAt: v.number(),
    updatedBy: v.string(),
    payload: v.any(),
  }).index('by_quiz', ['quizId']),

  // Immutable Releases (published snapshots). Runtime reads these only.
  quizReleases: defineTable({
    quizId: v.id('quizzes'),
    version: v.number(),
    publishedAt: v.number(),
    publishedBy: v.string(),
    payload: v.any(),
  })
    .index('by_quiz', ['quizId'])
    .index('by_quiz_version', ['quizId', 'version']),

  // Runtime submissions (persisted per respondent)
  submissions: defineTable({
    quizId: v.id('quizzes'),
    releaseId: v.id('quizReleases'),
    createdAt: v.number(),
    clientSessionId: v.optional(v.string()),
    answers: v.array(v.any()),
    answersHash: v.string(),
    eligibility: v.object({
      pass: v.boolean(),
      reasons: v.optional(v.array(v.string())),
    }),
    result: v.optional(
      v.object({
        renderedMarkdown: v.optional(v.string()),
        model: v.optional(v.string()),
        latencyMs: v.optional(v.number()),
        cacheHit: v.optional(v.boolean()),
        promptHash: v.optional(v.string()),
      })
    ),
    productPick: v.optional(
      v.object({ productId: v.string(), why: v.optional(v.string()) })
    ),
    metrics: v.object({
      startedAt: v.number(),
      completedAt: v.number(),
      durationMs: v.number(),
      nQuestionsAnswered: v.number(),
    }),
  })
    .index('by_quiz', ['quizId'])
    .index('by_release', ['releaseId'])
    .index('by_created_at', ['createdAt'])
    .index('by_quiz_and_created_at', ['quizId', 'createdAt'])
    .index('by_release_and_created_at', ['releaseId', 'createdAt']),

  // Leads (PII/consent) stored separately; references submission
  leads: defineTable({
    quizId: v.id('quizzes'),
    releaseId: v.id('quizReleases'),
    submissionId: v.id('submissions'),
    createdAt: v.number(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    fullName: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    marketingConsent: v.boolean(),
    privacyLink: v.optional(v.string()),
    consentAt: v.optional(v.number()),
  })
    .index('by_quiz_and_created_at', ['quizId', 'createdAt'])
    .index('by_submission_and_created_at', ['submissionId', 'createdAt'])
    .index('by_submission', ['submissionId']),

  quizChats: defineTable({
    quizId: v.id('quizzes'),
    isActive: v.boolean(),
  })
    .index('by_quiz', ['quizId'])
    .index('by_active', ['isActive']),

  // Chat messages - AI SDK v5 compatible
  chatMessages: defineTable({
    // UIMessage fields - direct mapping from AI SDK v5
    role: v.string(), // 'user', 'assistant', 'system'
    parts: v.any(), // Array of message parts (text, tool calls, etc)

    // Additional database fields for querying/indexing
    isSystemMessage: v.boolean(),
    partialMessage: v.boolean(),
    quizChatId: v.id('quizChats'),
  }).index('by_quiz_chat', ['quizChatId']),

  // Lightweight user feedback for the app
  feedbacks: defineTable({
    userId: v.string(),
    type: v.union(v.literal('bug'), v.literal('feature'), v.literal('other')),
    message: v.string(),
    screenshotStorageId: v.union(v.id('_storage'), v.null()),
    // Optional flag to indicate the user attempted an upload but it failed client-side
    screenshotUploadFailed: v.optional(v.boolean()),
    status: v.union(
      v.literal('new'),
      v.literal('triaged'),
      v.literal('closed')
    ),
    createdAt: v.number(),
  })
    .index('by_created_at', ['createdAt'])
    .index('by_status', ['status'])
    .index('by_user_id', ['userId']),

  // Health check table
  health: defineTable({
    count: v.number(),
  }),
});
