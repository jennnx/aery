import { vEntryId } from '@convex-dev/rag';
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

  // OAuth provider connections (CRM/ESP integrations)
  oauthProviders: defineTable({
    businessProfileId: v.id('businessProfiles'),
    provider: v.union(v.literal('hubspot'), v.literal('pipedrive')),
    encryptedAccessToken: v.string(),
    encryptedRefreshToken: v.union(v.string(), v.null()),
    expiresAt: v.union(v.number(), v.null()), // Timestamp in ms
    // Pipedrive-specific: cached field name→key mappings for custom fields
    customFieldKeysJson: v.optional(v.string()),
  })
    .index('by_business_profile_and_provider', ['businessProfileId', 'provider'])
    .index('by_business_profile', ['businessProfileId']),

  // OAuth state codes (temporary storage for OAuth flow)
  oauthCodes: defineTable({
    userWorkosId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    code: v.string(), // OAuth state parameter
    expiresAt: v.number(), // Timestamp in ms
  })
    .index('by_code', ['code'])
    .index('by_user_workos_id', ['userWorkosId']),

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
    isDeleted: v.optional(v.boolean()),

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

    // Whether user wishes to sync leads from this quiz automatically
    sync: v.optional(
      v.object({
        hubspot: v.optional(
          v.object({
            enabled: v.boolean(),
          })
        ),
        pipedrive: v.optional(
          v.object({
            enabled: v.boolean(),
          })
        ),
      })
    ),
  })
    .index('by_business_profile', ['businessProfileId'])
    .index('by_is_deleted', ['isDeleted'])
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

  // Draft suggestions cache - temporary storage for AI-generated draft modifications
  quizDraftSuggestions: defineTable({
    quizId: v.id('quizzes'),
    draftPayload: v.any(),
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

  // Runtime sessions (one per visitor session)
  quizSessions: defineTable({
    quizId: v.id('quizzes'),
    releaseId: v.id('quizReleases'),
    source: v.union(v.literal('hosted'), v.literal('embed')),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    resultGenerationMs: v.optional(v.number()),
    utm: v.optional(
      v.object({
        source: v.optional(v.string()),
        medium: v.optional(v.string()),
        campaign: v.optional(v.string()),
        content: v.optional(v.string()),
        term: v.optional(v.string()),
      })
    ),
    referrer: v.optional(v.string()),
    embedHost: v.optional(v.string()),
    userAgent: v.optional(v.string()),
  })
    .index('by_quiz', ['quizId'])
    .index('by_release', ['releaseId'])
    .index('by_quiz_and_started', ['quizId', 'startedAt'])
    .index('by_quiz_and_completed', ['quizId', 'completedAt']),

  // Unique quiz impressions per device (first load per quiz/device)
  quizImpressions: defineTable({
    quizId: v.id('quizzes'),
    deviceIdHash: v.string(),
  })
    .index('by_quiz', ['quizId'])
    .index('by_quiz_and_device', ['quizId', 'deviceIdHash']),

  // Runtime submissions (persisted per respondent)
  submissions: defineTable({
    quizId: v.id('quizzes'),
    releaseId: v.union(v.id('quizReleases'), v.null()),
    draftId: v.union(v.id('quizDrafts'), v.null()),
    source: v.union(v.literal('hosted'), v.literal('preview')),
    clientSessionId: v.optional(v.id('quizSessions')),
    delivery: v.optional(v.union(v.literal('hosted'), v.literal('embed'))),
    answers: v.array(v.any()),
    markdownResult: v.string(),
  })
    .index('by_quiz', ['quizId'])
    .index('by_release', ['releaseId']),

  // Leads (PII/consent) stored separately;
  leads: defineTable({
    quizId: v.id('quizzes'),
    businessProfileId: v.id('businessProfiles'),
    releaseId: v.id('quizReleases'),
    submissionId: v.id('submissions'),
    pii: v.object({
      email: v.optional(v.string()),
      companyName: v.optional(v.string()),
      firstName: v.optional(v.string()),
      lastName: v.optional(v.string()),
      fullName: v.optional(v.string()),
      phone: v.optional(v.string()),
      address: v.optional(v.string()),
      other: v.optional(v.string()),
    }),
    leadScore: v.union(v.number(), v.string()),
    notes: v.optional(v.string()),
    // CRM sync state per provider
    sync: v.optional(
      v.object({
        hubspot: v.optional(
          v.object({
            status: v.union(v.literal('ok'), v.literal('error'), v.literal('pending')),
            contactId: v.optional(v.string()),
            companyId: v.optional(v.union(v.string(), v.null())),
            lastSyncAt: v.optional(v.number()),
            lastError: v.optional(v.string()),
          })
        ),
        pipedrive: v.optional(
          v.object({
            status: v.union(v.literal('ok'), v.literal('error'), v.literal('pending')),
            personId: v.optional(v.string()),
            organizationId: v.optional(v.union(v.string(), v.null())),
            lastSyncAt: v.optional(v.number()),
            lastError: v.optional(v.string()),
          })
        ),
      })
    ),
  })
    .index('by_quiz', ['quizId'])
    .index('by_submission', ['submissionId'])
    .index('by_profile', ['businessProfileId']),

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

  usageEvents: defineTable({
    userId: v.string(),
    // businessProfileId: null for PROFILE_CREATE, required for all others
    businessProfileId: v.union(v.id('businessProfiles'), v.null()),
    // quizId: null for PROFILE_CREATE and QUIZ_CREATE, required for all others
    quizId: v.union(v.id('quizzes'), v.null()),

    // Event type union kept in config/types; stored as string literal here
    eventType: v.union(
      v.literal('LEAD_CAPTURED'),
      v.literal('PREVIEW_RESULT'),
      v.literal('QUIZ_CREATE'),
      v.literal('PROFILE_CREATE'),
      v.literal('MAGIC_EDIT_PAGE'),
      v.literal('MAGIC_EDIT_INLINE'),
      v.literal('EDITOR_CHAT_TOOL')
    ),

    // Resource spends: positive numbers mean "spend"; negative means "refund/credit"
    aiCredits: v.number(),
    leads: v.number(),

    // Free applied marker (true when a freebie or exemption was used for this event)
    isFree: v.boolean(),

    // Idempotency key for deduplication (required for all events)
    idempotencyKey: v.string(),
  })
    .index('by_user', ['userId'])
    .index('by_user_and_type', ['userId', 'eventType'])
    .index('by_quiz', ['quizId'])
    .index('by_quiz_and_type_and_free', ['quizId', 'eventType', 'isFree'])
    .index('by_idempotency', ['idempotencyKey']),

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

  // Mapping between Convex storage files and RAG entries, scoped by quiz and user
  knowledgeDocs: defineTable({
    storageId: v.id('_storage'),
    quizId: v.id('quizzes'),
    userWorkosId: v.string(),
    entryId: vEntryId,
    fileName: v.string(),
    contentType: v.optional(v.string()),
  })
    .index('by_storage_id', ['storageId'])
    .index('by_quiz', ['quizId']),

  // Pilot prospect pages for outreach
  pilotProspects: defineTable({
    slug: v.string(),
    userId: v.string(), // Admin's WorkOS ID

    companyName: v.string(),
    companyUrl: v.string(),
    contactName: v.string(),
    contactEmail: v.optional(v.string()),
    offerType: v.string(), // e.g. "hero-magnet", "exit-intent", "ad-library", "high-intent"

    // Quiz (populated after generation)
    quizId: v.optional(v.id('quizzes')),
    quizSlug: v.optional(v.string()),
    businessProfileId: v.optional(v.id('businessProfiles')),

    // Media
    mediaType: v.optional(v.union(v.literal('loom'), v.literal('screenshot'))),
    mediaUrl: v.optional(v.string()), // Loom URL
    mediaStorageId: v.optional(v.id('_storage')), // Screenshot

    // Generation progress
    generationStatus: v.union(
      v.literal('pending'),
      v.literal('researching'),
      v.literal('generating_questions'),
      v.literal('finalizing'),
      v.literal('publishing'),
      v.literal('completed'),
      v.literal('failed')
    ),
    generationError: v.optional(v.string()),

    // CTA response from prospect
    ctaResponse: v.optional(v.union(v.literal('booked'), v.literal('not_now'), v.literal('no'))),
    ctaRespondedAt: v.optional(v.number()),
  })
    .index('by_slug', ['slug'])
    .index('by_user', ['userId']),

  // Admin quiz generation jobs for tracking progress
  adminGenerationJobs: defineTable({
    userId: v.string(),
    businessUrl: v.string(),
    title: v.string(),
    description: v.string(),
    category: v.string(),
    status: v.union(
      v.literal('researching'),
      v.literal('generating_questions'),
      v.literal('finalizing'),
      v.literal('completed'),
      v.literal('failed')
    ),
    businessProfileId: v.optional(v.id('businessProfiles')),
    quizId: v.optional(v.id('quizzes')),
    error: v.optional(v.string()),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
  }).index('by_user', ['userId']),
});
