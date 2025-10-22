import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  // As much as possible, use WorkOS as source of truth. Only use user table for saving things like config and preferences.
  users: defineTable({
    workosUserId: v.string(),
    activeBusinessProfileId: v.union(v.id('businessProfiles'), v.null()),
    isOnboarded: v.boolean(),
    profilingJobIds: v.optional(v.array(v.id('_scheduled_functions'))),
    // Track quiz creation jobs similar to profiling jobs. We only store Convex scheduled ids.
    quizCreationJobIds: v.optional(v.array(v.id('_scheduled_functions'))),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
    planTier: v.optional(v.union(v.literal('launch'), v.literal('pro'), v.literal('scale'))),
    subscriptionStatus: v.optional(
      v.union(
        v.literal('incomplete'),
        v.literal('incomplete_expired'),
        v.literal('trialing'),
        v.literal('active'),
        v.literal('past_due'),
        v.literal('canceled'),
        v.literal('unpaid')
      )
    ),
    billingInterval: v.optional(v.union(v.literal('month'), v.literal('year'))),
    currentPeriodStart: v.optional(v.number()),
    currentPeriodEnd: v.optional(v.number()),
    cancelAtPeriodEnd: v.optional(v.boolean()),
  })
    .index('by_workos_user_id', ['workosUserId'])
    .index('by_stripe_customer_id', ['stripeCustomerId'])
    .index('by_stripe_subscription_id', ['stripeSubscriptionId']),

  // Business profile management
  businessProfiles: defineTable({
    // required
    userId: v.string(),
    name: v.string(),

    logoUrl: v.optional(v.string()),
    logoStorageId: v.optional(v.id('_storage')),
    websiteUrl: v.optional(v.string()),

    // Note: billing moved to users table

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
    market: v.string(),
    report: v.string(),
    embedding: v.array(v.number()),
  }).vectorIndex('by_embedding', {
    vectorField: 'embedding',
    dimensions: 3072,
  }),

  // Main quiz table
  quizzes: defineTable({
    title: v.string(),
    purpose: v.string(),

    businessProfileId: v.id('businessProfiles'),
    userId: v.string(),
    // Public-facing identifier for hosted runtime
    slug: v.string(),

    // Active immutable release used by the runtime (null if none activated)
    // Quiz-Release is 1-to-N but there exists at most one active release per quiz.
    activeReleaseId: v.union(v.id('quizReleases'), v.null()),
    // When generating a quiz from an idea/details, we store the scheduled job id here.
    // If this is null, the quiz is not in a creation/generation phase.
    creationJobId: v.union(v.id('_scheduled_functions'), v.null()),
  })
    .index('by_business_profile', ['businessProfileId'])
    .index('by_user', ['userId'])
    .index('by_user_and_profile', ['userId', 'businessProfileId'])
    .index('by_slug', ['slug'])
    .index('by_active_release', ['activeReleaseId'])
    .index('by_creation_job', ['creationJobId']),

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
    releaseId: v.union(v.id('quizReleases'), v.null()),
    draftId: v.union(v.id('quizDrafts'), v.null()),
    source: v.union(v.literal('hosted'), v.literal('preview')),
    createdAt: v.number(),
    clientSessionId: v.optional(v.string()),
    answers: v.array(v.any()),
    answersHash: v.string(),
    result: v.optional(
      v.object({
        renderedMarkdown: v.string(),
        cacheHit: v.optional(v.boolean()),
        genModel: v.optional(v.string()),
        genLatencyMs: v.optional(v.number()),
        promptHash: v.optional(v.string()),
        tokenUsage: v.optional(v.object({ inputTokens: v.number(), outputTokens: v.number() })),
      })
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
    .index('by_submission', ['submissionId'])
    .index('by_created_at', ['createdAt']),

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

  billingUsage: defineTable({
    userId: v.id('users'),
    businessProfileId: v.union(v.id('businessProfiles'), v.null()),
    periodStart: v.number(),
    periodEnd: v.number(),
    leadCount: v.number(),
    aiCredits: v.number(),
    quizCount: v.number(),
    source: v.union(v.literal('snapshot'), v.literal('incremental')),
    lastUpdatedAt: v.number(),
  })
    .index('by_user_period', ['userId', 'periodStart'])
    .index('by_profile_period', ['businessProfileId', 'periodStart']),

  // Lightweight user feedback for the app
  feedbacks: defineTable({
    userId: v.string(),
    type: v.union(v.literal('bug'), v.literal('feature'), v.literal('other')),
    message: v.string(),
    screenshotStorageId: v.union(v.id('_storage'), v.null()),
    // Optional flag to indicate the user attempted an upload but it failed client-side
    screenshotUploadFailed: v.optional(v.boolean()),
    status: v.union(v.literal('new'), v.literal('triaged'), v.literal('closed')),
    createdAt: v.number(),
  })
    .index('by_created_at', ['createdAt'])
    .index('by_status', ['status'])
    .index('by_user_id', ['userId']),

  // AI editing conversations for quiz editor
  quizEditChats: defineTable({
    quizId: v.id('quizzes'),
    title: v.string(),
    totalTokenCount: v.number(),
    // Hash registry for tracking what context the LLM has seen
    contextHashes: v.optional(
      v.object({
        businessSummary: v.optional(v.string()),
        quizSummary: v.optional(v.string()),
        entireQuiz: v.optional(v.string()),
        questions: v.optional(v.string()),
        questionById: v.optional(v.record(v.string(), v.string())),
        welcomeScreen: v.optional(v.string()),
        results: v.optional(v.string()),
        theme: v.optional(v.string()),
        leadConfig: v.optional(v.string()),
      })
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_quiz', ['quizId'])
    .index('by_quiz_and_updated_at', ['quizId', 'updatedAt']),

  // Individual messages within AI editing conversations
  messages: defineTable({
    chatId: v.id('quizEditChats'),
    role: v.union(v.literal('system'), v.literal('user'), v.literal('assistant')),
    createdAt: v.number(),
    updatedAt: v.number(),
    toolCallId: v.optional(v.string()),
    // Validate manually based on tools with zod
    parts: v.array(v.any()),
    // Validate manually based on metadata with zod
    metadata: v.optional(v.any()),
  })
    .index('by_chat', ['chatId'])
    .index('by_chat_and_created_at', ['chatId', 'createdAt']),

  // Health check table
  health: defineTable({
    count: v.number(),
  }),
});
