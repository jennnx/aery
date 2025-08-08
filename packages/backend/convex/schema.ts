import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // As much as possible, use WorkOS as source of truth. Only use user table for saving things like config and preferences.
  users: defineTable({
    workosUserId: v.string(),
    activeBusinessProfileId: v.union(v.id("businessProfiles"), v.null()),
    isOnboarded: v.boolean(),
  }).index("by_workos_user_id", ["workosUserId"]),

  // Business profile management
  businessProfiles: defineTable({
    // required
    userId: v.string(),
    name: v.string(),

    logoUrl: v.optional(v.string()),
    websiteUrl: v.optional(v.string()),

    // Profiling status
    profilingState: v.union(
      v.literal("idle"),
      v.literal("running"),
      v.literal("success"),
      v.literal("error"),
    ),
    profilingStep: v.union(
      v.literal("classifying"),
      v.literal("researching"),
      v.literal("summarizing"),
      v.null(),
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
  }).index("by_user_id", ["userId"]),

  // Quiz idea generation sessions
  quizIdeaGenerations: defineTable({
    campaignGoal: v.optional(v.string()),
    businessProfileId: v.id("businessProfiles"),
    userId: v.string(),
  })
    .index("by_business_profile", ["businessProfileId"])
    .index("by_user", ["userId"]),

  // AI-generated quiz ideas
  quizIdeas: defineTable({
    title: v.string(),
    shortDescription: v.string(),
    whatIsThis: v.string(),
    whyThisQuiz: v.string(),

    archetype: v.union(
      v.literal("DIAGNOSTIC_ASSESSMENT"),
      v.literal("RECOMMENDATION_SOLUTION"),
      v.literal("PERSONALITY_ARCHETYPE"),
    ),
    subtype: v.union(
      // Diagnostic & Assessment Subtypes
      v.literal("KNOWLEDGE_TEST"),
      v.literal("READINESS_ASSESSMENT"),
      v.literal("HEALTH_WELLNESS_DIAGNOSTIC"),
      v.literal("BUSINESS_PERFORMANCE_AUDIT"),
      v.literal("COMPETITIVE_BENCHMARK"),
      v.literal("CALCULATOR_FORECASTER"),
      // Recommendation & Solution-Finder Subtypes
      v.literal("PRODUCT_RECOMMENDER"),
      v.literal("STYLE_SHADE_FINDER"),
      v.literal("GIFT_FINDER"),
      v.literal("PLAN_SERVICE_MATCHER"),
      v.literal("SOLUTION_BUILDER"),
      // Personality & Archetype Subtypes
      v.literal("CLASSIC_WHAT_X_ARE_YOU"),
      v.literal("VALUES_PHILOSOPHY_ALIGNER"),
      v.literal("CREATIVE_ABSTRACT_ARCHETYPE"),
    ),
    quizType: v.union(v.literal("STATIC"), v.literal("DYNAMIC")),

    recommendedScore: v.optional(v.number()),
    isArchived: v.boolean(),

    businessProfileId: v.id("businessProfiles"),
    userId: v.string(),
    generationId: v.id("quizIdeaGenerations"),
  })
    .index("by_business_profile", ["businessProfileId"])
    .index("by_user", ["userId"])
    .index("by_generation", ["generationId"])
    .index("by_archived", ["isArchived"]),

  // Main quiz table
  quizzes: defineTable({
    title: v.string(),
    campaignObjective: v.string(),
    quizObjective: v.string(),
    targetAudience: v.string(),

    slug: v.optional(v.string()),
    status: v.union(
      v.literal("DRAFT"),
      v.literal("PUBLISHED"),
      v.literal("ARCHIVED"),
    ),

    // Quiz content - to be typed more thoroughly later
    questions: v.any(), // JSON array

    // Result configuration
    resultType: v.union(v.literal("STATIC"), v.literal("DYNAMIC")),
    deliveryMethod: v.union(
      v.literal("IMMEDIATE"),
      v.literal("EMAIL_GATE"),
      v.literal("EMAIL_SEND"),
    ),
    captureFields: v.array(v.string()),
    captureRequired: v.array(v.string()),
    captureWhen: v.union(
      v.literal("BEFORE_QUIZ"),
      v.literal("BEFORE_RESULTS"),
      v.literal("AFTER_RESULTS"),
    ),

    businessProfileId: v.id("businessProfiles"),
    userId: v.string(),

    // Optional link back to the idea that generated this quiz
    quizIdeaId: v.optional(v.id("quizIdeas")),
  })
    .index("by_business_profile", ["businessProfileId"])
    .index("by_user", ["userId"])
    .index("by_user_and_profile", ["userId", "businessProfileId"])
    .index("by_slug", ["slug"])
    .index("by_quiz_idea", ["quizIdeaId"]),

  // Chat sessions for quiz editing
  quizChats: defineTable({
    quizId: v.id("quizzes"),
    isActive: v.boolean(),
  })
    .index("by_quiz", ["quizId"])
    .index("by_active", ["isActive"]),

  // Chat messages - AI SDK v5 compatible
  chatMessages: defineTable({
    // UIMessage fields - direct mapping from AI SDK v5
    role: v.string(), // 'user', 'assistant', 'system'
    parts: v.any(), // Array of message parts (text, tool calls, etc)

    // Additional database fields for querying/indexing
    isSystemMessage: v.boolean(),
    partialMessage: v.boolean(),
    quizChatId: v.id("quizChats"),
  }).index("by_quiz_chat", ["quizChatId"]),

  // Health check table
  health: defineTable({
    count: v.number(),
  }),
});
