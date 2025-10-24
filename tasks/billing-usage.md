# Billing Usage Overhaul — Architecture & Implementation Plan

Status: Draft for review

Author: AI assistant (infra design only)

Scope: Define a clean, event-sourced usage accounting model and minimal backend surface for Aery billing. This document is intentionally comprehensive. It focuses on core architecture and precise contracts, not broad integration. The goal is correctness and clarity over completeness; it is allowed and expected for intermediate builds to break until subsequent integration steps are performed.

Note on process: This spec is the single source of truth for the usage ledger model and core functions. It intentionally avoids mass integration and avoids premature optimization. It codifies the choices and special cases discussed and agreed upon.


## Table of Contents

- Big Picture & Motivation
- Design Principles
- Scope & Non‑Goals
- Architecture Overview
  - Source of Truth
  - Event Catalog
  - Period Resolution
  - Freebie Mechanics
- Data Model (schema.ts)
  - usageEvents table (full schema)
  - Indexing Strategy
  - Rationale
- Config (config.ts)
  - Event Types and Nominal Costs (full code)
  - Cost Resolution Rules (freebie overlays)
- API Surface (minimal infra)
  - Mutations: consume()
  - Queries: getPlanUsage(), getQuizFreeLeadsRemaining(), getPreviewFreeRemaining()
  - Types: strict, no any
- Utilities
  - getCurrentPeriod()
  - getPstWeekRange()
  - computeHash() location
- Plan‑Bound Limits (non‑usage enforcement)
- Implementation Steps
  - Files to create/change
  - Function signatures & pseudocode
- Examples & Edge Cases
  - Lead capture flow
  - Preview result flow
  - Quiz create & Profile create
  - Idempotency details
- Testing Strategy
- Future Work & Optional Enhancements


## Big Picture & Motivation

We are replacing the counter‑based `billingUsage` approach with an append‑only, event‑sourced usage ledger:

- Every chargeable action logs a single usage event.
- Freebie logic is applied deterministically at write time based on queryable state.
- Billing period usage is computed via filtering events by `_creationTime` within the current Stripe period window.
- Free allowances that are not tied to billing periods (e.g., watermark free leads per quiz) are computed via lifetime event queries.

Why event‑sourcing?

- Determinism and auditability: each action has a single, idempotent event.
- Correctness: period window changes are handled by filtering, not rewriting data.
- Flexibility: new events can be added without changing existing rows.
- Simplicity: no dual bookkeeping (snapshots + counters) that can drift.


## Design Principles

- Single source of truth: append‑only `usageEvents` ledger.
- No denormalized period fields on events; rely on `_creationTime` + current period window.
- Strict types in all code; no `any` in APIs, schema, or config.
- Minimal schema: avoid extra tables unless they reduce query complexity materially without undue cost.
- Memoized queries: leverage Convex’s caching rather than premature aggregates.
- Separation of concerns: plan‑bound limits are enforced at mutation boundaries (not logged as usage).


## Scope & Non‑Goals

In scope (infra only):

- `usageEvents` schema and indexes.
- A central config mapping event types to nominal costs.
- Minimal core functions: period resolution, freebie calculation overlays, idempotent `consume()` mutation, and three read queries.
- Utilities for PST week windows and hashing.

Out of scope (for this phase):

- Integrating `consume()` into all call sites. Onboarding and general integration will be done by others.
- Mass updates to existing modules to adopt the new ledger.
- Historical period tables (`billing_periods`) or precomputed aggregates.
- UI wiring beyond providing the query contracts.


## Architecture Overview

### Source of Truth

- `usageEvents`: append‑only ledger of usage. Each row captures a single domain event with explicit resource spends.
- Period resolution: computed at query time from `users.currentPeriodStart` and `users.currentPeriodEnd`, values populated by Stripe webhooks.
- No separate “periods” table for now; can be added later if we need historical snapshots or multi‑subscription futures.

### Event Catalog (v1)

- `LEAD_CAPTURED`
  - Spends: `leads = 1` unless freebie applies.
  - Watermark freebies: lifetime per quiz (100 max), never resets.
  - Requires `quizId` to support lifetime freebie accounting.
  - Idempotency: `submissionId`.
  - Do not persist whether watermark was on; only persist `isFree` outcome.

- `PREVIEW_RESULT`
  - Spends: `aiCredits = 3` unless weekly freebies apply.
  - Freebies: 30 per user per PST calendar week (Monday 00:00 PST → next Monday 00:00 PST).
  - Requires `quizId` when known (for diagnostics) and a stable `idempotencyKey` = `computeHash(mdx)` of final result MDX.

- `QUIZ_CREATE`
  - Spends: `aiCredits = 15` by default.
  - Onboarding exemptions exist but are managed by onboarding mutations; infra does not auto‑apply onboarding rules.

- `PROFILE_CREATE`
  - Spends: `aiCredits = 15` by default.
  - Onboarding exemptions exist; applied by onboarding mutations.

- `MAGIC_EDIT_PAGE`
  - Spends: `aiCredits = 1`.

- `MAGIC_EDIT_INLINE`
  - Spends: `aiCredits = 0`.

- `EDITOR_CHAT_TOOL`
  - Spends: `aiCredits = 3`.

Excluded in v1:

- `RESULT_SYNTHESIS` — its costs are considered included in `LEAD_CAPTURED`.
- `PUBLISH/ACTIVATE` — no usage; plan‑bound checks enforced at mutation time.

### Period Resolution

- Stripe webhooks update `users.currentPeriodStart` and `users.currentPeriodEnd` in ms.
- Queries filter `usageEvents` by `_creationTime` within this window.
- We avoid storing `periodStart`/`periodEnd` on each event to eliminate drift and redundancy.

### Freebie Mechanics

- Watermark leads: lifetime per quiz; first 100 `LEAD_CAPTURED` that qualify are recorded with `isFree = true`. Subsequent leads are charged (`leads = 1`, `isFree = false`). The qualifying condition (watermark displayed) is evaluated at lead processing time; we do not persist a watermark flag, only the `isFree` resolution.

- Preview results: 30 freebies per PST calendar week. Compute the current PST week [Monday 00:00 PST, next Monday 00:00 PST). The first 30 `PREVIEW_RESULT` for a user in that window are recorded with `isFree = true`; further events are charged (`aiCredits = 3`, `isFree = false`).


## Data Model (schema.ts)

Explicit new table; remove legacy `billingUsage`.

Note: `_creationTime` is auto‑maintained by Convex and used for both period windows and weekly windows.

```ts
// In packages/backend/convex/schema.ts

usageEvents: defineTable({
  userId: v.id('users'),
  businessProfileId: v.union(v.id('businessProfiles'), v.null()),
  quizId: v.union(v.id('quizzes'), v.null()),
  releaseId: v.union(v.id('quizReleases'), v.null()),
  submissionId: v.union(v.id('submissions'), v.null()),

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

  // Resource spends: positive numbers mean “spend”; negative means “refund/credit”
  aiCredits: v.number(),
  leads: v.number(),

  // Free applied marker (true when a freebie or exemption was used for this event)
  isFree: v.boolean(),

  // Idempotency key for deduplication (e.g., submissionId or computeHash(mdx))
  idempotencyKey: v.union(v.string(), v.null()),
})
  .index('by_user', ['userId'])
  .index('by_quiz', ['quizId'])
  .index('by_idempotency', ['idempotencyKey']),
```

Indexing strategy:

- `by_user`: primary for period usage queries (filter `_creationTime` by current period window).
- `by_quiz`: efficient lifetime queries per quiz (watermark freebies) without scanning by user/time.
- `by_idempotency`: ensure single‑write idempotency for events that can retry.

Rationale:

- Explicit columns for `quizId`, `submissionId`, and `idempotencyKey` make querying and dedup straightforward, with no `any` meta blobs.
- We intentionally do not store a `preview` or `watermark` flag; the type of the event itself and the `isFree` resolution are sufficient.


## Config (config.ts)

The config declares the event types and their nominal base costs. Freebie logic is not encoded here — it’s applied in the `consume()` mutation by overlaying the base cost with runtime rules (lifetime per‑quiz or per‑week freebies).

```ts
// packages/backend/convex/billing/usage/config.ts

export type NominalCost = {
  aiCredits: number; // positive = spend, negative = refund
  leads: number;     // positive = spend, negative = refund
};

export const NOMINAL_COSTS: Record<UsageEventType, NominalCost> = {
  LEAD_CAPTURED: { aiCredits: 0, leads: 1 }, // freebies overlay can zero out leads
  PREVIEW_RESULT: { aiCredits: 3, leads: 0 }, // freebies overlay can zero out aiCredits
  QUIZ_CREATE: { aiCredits: 15, leads: 0 },
  PROFILE_CREATE: { aiCredits: 15, leads: 0 },
  MAGIC_EDIT_PAGE: { aiCredits: 1, leads: 0 },
  MAGIC_EDIT_INLINE: { aiCredits: 0, leads: 0 },
  EDITOR_CHAT_TOOL: { aiCredits: 3, leads: 0 },
};
```

Note: `UsageEventType` is imported from `types.ts` as a Zod enum. Event type strings are used directly as literals (e.g., `'LEAD_CAPTURED'`) rather than via a keymap.

Notes:

- The nominal costs represent the default spend without considering freebies. `consume()` applies the appropriate freebie overlays (lifetime watermark or weekly preview).
- Onboarding exemptions are outside `consume()`; onboarding mutations will choose whether to log an event with `aiCredits = 0` and `isFree = true`.


## API Surface (minimal infra)

### Mutation: consume (internal only)

Responsibility: Idempotently record a single usage event for a given action, applying freebie rules where applicable.

Signature (pseudocode, strict types):

```ts
// packages/backend/convex/billing/usage/mutations.ts

type ConsumeArgs = {
  eventType: UsageEventType;
  userId: Id<'users'>;
  // Optional scopes
  businessProfileId?: Id<'businessProfiles'> | null;
  quizId?: Id<'quizzes'> | null;
  releaseId?: Id<'quizReleases'> | null;
  submissionId?: Id<'submissions'> | null;

  // Idempotency key (e.g., submissionId, computeHash(mdx), etc.)
  idempotencyKey?: string | null;

  // Optional overrides (e.g., onboarding integration)
  forceFree?: boolean; // default false; when true, overrides spend to 0 & sets isFree = true
};

type ConsumeResult = {
  eventType: UsageEventType;
  aiCredits: number; // final applied spend
  leads: number;     // final applied spend
  isFree: boolean;
  // Identifiers of the persisted row could be returned if needed
};

export const consume = internalMutation<ConsumeArgs, ConsumeResult>(args => {
  // 1) Deduplicate using idempotency key if provided
  //    - Query usageEvents by idempotencyKey
  //    - If found, return the existing applied spend

  // 2) Determine nominal cost from NOMINAL_COSTS[args.eventType]

  // 3) Apply overlays (unless args.forceFree === true):
  //    - LEAD_CAPTURED (watermark freebies, lifetime per quiz)
  //      * Requires args.quizId
  //      * Count lifetime usageEvents for quizId where eventType === LEAD_CAPTURED and isFree === true
  //      * If count < 100 and the incoming lead qualifies (integration determines watermark shown), set leads = 0 & isFree=true
  //    - PREVIEW_RESULT (weekly freebies per user in PST)
  //      * Compute [weekStart, weekEnd) via getPstWeekRange(Date.now())
  //      * Count usageEvents for userId where eventType === PREVIEW_RESULT, isFree === true, and _creationTime in [weekStart, weekEnd)
  //      * If count < 30, set aiCredits = 0 & isFree=true

  // 4) If args.forceFree === true, override spends to 0 & isFree = true

  // 5) Insert usageEvents row with final aiCredits/leads/isFree and explicit identifiers

  // 6) Return final applied spends
});
```

Notes:

- For `LEAD_CAPTURED`, qualification for watermark freebie (i.e., watermark displayed) should be determined at the integration layer; infra does not persist a watermark flag — only the final `isFree` resolution.
- Onboarding exemptions for first quiz/profile are integration concerns. They can choose to pass `forceFree: true` or simply send a `QUIZ_CREATE`/`PROFILE_CREATE` event with `aiCredits = 0` and `isFree = true`. This infra does not auto‑detect “first” events.

### Queries

1) `getPlanUsage(userId)` — current period totals

```ts
// packages/backend/convex/billing/usage/queries.ts

type PlanUsage = {
  periodStart: number;
  periodEnd: number;
  aiCredits: { used: number; limit: number | null };
  leads: { used: number; limit: number | null };
  planTier: PlanTier | null;
};

export const getPlanUsage = query<{ userId: Id<'users'> }, PlanUsage>(async ({ userId }) => {
  // 1) Load user and derive [periodStart, periodEnd] from users.currentPeriodStart/End
  // 2) Sum usageEvents (aiCredits, leads) for userId where _creationTime in [periodStart, periodEnd)
  // 3) Read PLAN_POLICIES to derive per‑resource limits for current plan (aiCreditQuota, leadQuota)
  // 4) Return totals and limits
});
```

2) `getQuizFreeLeadsRemaining(quizId)` — lifetime watermark freebies remaining

```ts
type QuizFreeLeadsRemaining = { quizId: Id<'quizzes'>; remaining: number; total: number };

export const getQuizFreeLeadsRemaining = query<{ quizId: Id<'quizzes'> }, QuizFreeLeadsRemaining>(
  async ({ quizId }) => {
    // 1) Count usageEvents where eventType === LEAD_CAPTURED, quizId matches, isFree === true (lifetime)
    // 2) remaining = 100 - count (clamped at 0)
    // 3) Return { remaining, total: 100 }
  }
);
```

3) `getPreviewFreeRemaining(userId)` — weekly preview freebies remaining (PST calendar week)

```ts
type PreviewFreeRemaining = { remaining: number; total: number; weekStart: number; weekEnd: number };

export const getPreviewFreeRemaining = query<{ userId: Id<'users'> }, PreviewFreeRemaining>(
  async ({ userId }) => {
    // 1) Compute [weekStart, weekEnd) for PST using getPstWeekRange(Date.now())
    // 2) Count usageEvents where eventType === PREVIEW_RESULT, userId matches, isFree === true, _creationTime in [weekStart, weekEnd)
    // 3) remaining = 30 - count (clamped at 0)
    // 4) Return { remaining, total: 30, weekStart, weekEnd }
  }
);
```


## Utilities

### getCurrentPeriod(userId)

```ts
// packages/backend/convex/billing/usage/utils.ts

export function getCurrentPeriod(ctx, userId: Id<'users'>): { start: number; end: number } {
  // 1) Load user by userId
  // 2) Validate currentPeriodStart/End exist; else throw or return defaults (design choice: throw)
  // 3) Return { start, end }
}
```

### getPstWeekRange(nowMs)

```ts
export function getPstWeekRange(nowMs: number): { weekStart: number; weekEnd: number } {
  // 1) Convert nowMs to America/Los_Angeles
  // 2) Find Monday 00:00 of current week in that timezone
  // 3) weekEnd = weekStart + 7 days
  // 4) Return { weekStart, weekEnd }
}
```

Implementation note: use a robust timezone method available in our runtime (e.g., Intl API). Avoid third‑party libs unless already in the repo.

### computeHash()

- Current location: `packages/backend/convex/quizzes/editor/lib.ts` as `computeHash()`.
- Proposed move: `packages/backend/convex/lib/compute-hash.ts` and re‑export where needed.
- Purpose here: generate `idempotencyKey` for `PREVIEW_RESULT` using the finalized MDX string.


## Plan‑Bound Limits (non‑usage enforcement)

Enforce at mutation time (separate from usage ledger):

- Active quiz limit (e.g., Launch: 1 active quiz).
- Business profile count limit (e.g., Launch: 1 profile).

These checks should be performed in the relevant mutations, returning clear errors if limits are exceeded. They do not generate usage events and are not tracked in the ledger.


## Implementation Steps

This section lists precise changes. The goal is to set up infra only; it’s fine if builds break until subsequent integration.

1) Schema changes (packages/backend/convex/schema.ts)

- Remove legacy `billingUsage` table definition and related indexes.
- Add `usageEvents` (code snippet provided above) with indexes `by_user`, `by_quiz`, `by_idempotency`.

2) Create module: `packages/backend/convex/billing/usage/`

- `types.ts`
  - Define Zod schemas: `UsageEventTypeSchema`, `ConsumeArgsSchema`, `ConsumeResultSchema`, `PlanUsageSchema`, `QuizFreeLeadsRemainingSchema`, `PreviewFreeRemainingSchema`.
  - Export TypeScript types derived from schemas using `z.infer<>`.
  - Re-export `PlanTier` from central types (DRY principle).

- `config.ts`
  - Add `NOMINAL_COSTS` mapping (imports `UsageEventType` from types.ts).

- `utils.ts`
  - `getCurrentPeriod(ctx, userId)`
  - `getPstWeekRange(nowMs)`

- `mutations.ts`
  - `consume` (internal)
    - Pseudocode skeleton provided; implement idempotency checks, overlay freebies, insert event, return applied spend.

- `queries.ts`
  - `getPlanUsage(userId)`
  - `getQuizFreeLeadsRemaining(quizId)`
  - `getPreviewFreeRemaining(userId)`

- `index.ts`
  - Barrel export of `types`, `config`, `utils`, `mutations`, `queries`.

3) Move `computeHash()`

- Create `packages/backend/convex/lib/compute-hash.ts` and move the existing implementation from the editor lib.
- Update only the new usage module to import from the new location (do not refactor existing editor references in this step unless trivial).

4) Do not integrate

- Do not add `consume()` calls to existing flows in this patch. Integration will occur later by other teammates. It is acceptable for builds to break temporarily due to missing imports until the integration phase.


## Function Signatures & Pseudocode

Paths and signatures are provided for clarity; implementations should follow the logic spelled out in comments.

```ts
// packages/backend/convex/billing/usage/types.ts

// Schemas (source of truth)
export const UsageEventTypeSchema = z.enum([
  'LEAD_CAPTURED',
  'PREVIEW_RESULT',
  'QUIZ_CREATE',
  'PROFILE_CREATE',
  'MAGIC_EDIT_PAGE',
  'MAGIC_EDIT_INLINE',
  'EDITOR_CHAT_TOOL',
]);

export const ConsumeArgsSchema = z.object({
  eventType: UsageEventTypeSchema,
  userId: zid('users'),
  businessProfileId: zid('businessProfiles').optional().nullable(),
  quizId: zid('quizzes').optional().nullable(),
  releaseId: zid('quizReleases').optional().nullable(),
  submissionId: zid('submissions').optional().nullable(),
  idempotencyKey: z.string().optional().nullable(),
  forceFree: z.boolean().optional(),
});

export const ConsumeResultSchema = z.object({
  eventType: UsageEventTypeSchema,
  aiCredits: z.number(),
  leads: z.number(),
  isFree: z.boolean(),
});

export const PlanUsageSchema = z.object({
  periodStart: z.number(),
  periodEnd: z.number(),
  aiCredits: z.object({ used: z.number(), limit: z.number().nullable() }),
  leads: z.object({ used: z.number(), limit: z.number().nullable() }),
  planTier: z.custom<PlanTier>(),
});

export const QuizFreeLeadsRemainingSchema = z.object({
  quizId: zid('quizzes'),
  remaining: z.number(),
  total: z.number(),
});

export const PreviewFreeRemainingSchema = z.object({
  remaining: z.number(),
  total: z.number(),
  weekStart: z.number(),
  weekEnd: z.number(),
});

// Types derived from schemas (DRY principle)
export type UsageEventType = z.infer<typeof UsageEventTypeSchema>;
export type ConsumeArgs = z.infer<typeof ConsumeArgsSchema>;
export type ConsumeResult = z.infer<typeof ConsumeResultSchema>;
export type PlanUsage = z.infer<typeof PlanUsageSchema>;
export type QuizFreeLeadsRemaining = z.infer<typeof QuizFreeLeadsRemainingSchema>;
export type PreviewFreeRemaining = z.infer<typeof PreviewFreeRemainingSchema>;

export type { PlanTier } from '../../types';
```

```ts
// packages/backend/convex/billing/usage/mutations.ts

export const consume = internalMutation<ConsumeArgs, ConsumeResult>(async (ctx, args) => {
  // Validate args (presence of quizId for LEAD_CAPTURED, submissionId for lead idempotency, etc.)

  // If args.idempotencyKey provided:
  //   - Query usageEvents.by_idempotency; if exists, return existing applied spends

  // const nominal = NOMINAL_COSTS[args.eventType];
  // let aiCredits = nominal.aiCredits;
  // let leads = nominal.leads;
  // let isFree = false;

  // Overlay freebies unless forceFree:
  // if (!args.forceFree) {
  //   if (args.eventType === 'LEAD_CAPTURED') {
  //     // lifetime per quiz: count events where eventType==='LEAD_CAPTURED' AND quizId matches AND isFree===true
  //     // if count < 100 AND (integration determined watermark displayed), then leads=0; isFree=true
  //   }
  //   if (args.eventType === 'PREVIEW_RESULT') {
  //     // weekly per user (PST): compute [weekStart, weekEnd); count events where isFree===true in that window
  //     // if count < 30 then aiCredits=0; isFree=true
  //   }
  // }

  // If forceFree: aiCredits=0; leads=0; isFree=true

  // Insert row into usageEvents with all identifiers and final values
  // Return { eventType, aiCredits, leads, isFree }
});
```

```ts
// packages/backend/convex/billing/usage/queries.ts

export const getPlanUsage = query<{ userId: Id<'users'> }, PlanUsage>(async (ctx, { userId }) => {
  // 1) Load user; derive [start, end]
  // 2) Sum aiCredits and leads in window for userId
  // 3) limits from PLAN_POLICIES based on planTier
  // 4) return object
});

export const getQuizFreeLeadsRemaining = query<
  { quizId: Id<'quizzes'> },
  QuizFreeLeadsRemaining
>(async (ctx, { quizId }) => {
  // Count lifetime LEAD_CAPTURED events with isFree===true for this quizId
  // remaining = 100 - count
  // return { quizId, remaining, total: 100 }
});

export const getPreviewFreeRemaining = query<
  { userId: Id<'users'> },
  PreviewFreeRemaining
>(async (ctx, { userId }) => {
  // const { weekStart, weekEnd } = getPstWeekRange(Date.now())
  // Count PREVIEW_RESULT isFree===true for userId in [weekStart, weekEnd)
  // remaining = 30 - count
  // return { remaining, total: 30, weekStart, weekEnd }
});
```

```ts
// packages/backend/convex/billing/usage/utils.ts

export function getCurrentPeriod(ctx, userId: Id<'users'>) {
  // Load user; return { start: user.currentPeriodStart, end: user.currentPeriodEnd }
}

export function getPstWeekRange(nowMs: number) {
  // Compute Monday 00:00 PST for the week containing nowMs; return { weekStart, weekEnd }
}
```


## Examples & Edge Cases

### Lead capture (LEAD_CAPTURED)

1) A lead is processed for quiz Q:
   - Integration determines whether watermark was displayed at time of submission.
   - It calls `consume({ eventType: 'LEAD_CAPTURED', userId, quizId: Q, submissionId, idempotencyKey: submissionId })`.
   - `consume()` counts lifetime `LEAD_CAPTURED`/`isFree=true` for Q.
   - If count < 100 and watermark displayed: writes event with `leads = 0` and `isFree = true`.
   - Else: writes `leads = 1` and `isFree = false`.

2) Idempotency: repeating the same `submissionId` yields the same applied spend and no duplicate row.

3) Period usage: `getPlanUsage()` includes this event in the current Stripe period if `_creationTime` is within the window.

### Preview result (PREVIEW_RESULT)

1) A preview result MDX is generated for quiz Q:
   - Integration waits until final MDX is computed.
   - `idempotencyKey = computeHash(mdx)`.
   - It calls `consume({ eventType: 'PREVIEW_RESULT', userId, quizId: Q, idempotencyKey })`.
   - `consume()` computes PST week window and counts prior `PREVIEW_RESULT` with `isFree=true` for user.
   - If count < 30: writes event with `aiCredits = 0`, `isFree = true`.
   - Else: writes `aiCredits = 3`, `isFree = false`.

2) Idempotency: repeating the same MDX produces the same `idempotencyKey` and dedupes.

### Quiz create & Profile create

1) Default (non‑onboarding):
   - QUIZ_CREATE → `aiCredits = 15`
   - PROFILE_CREATE → `aiCredits = 15`

2) Onboarding (separate flow; integration owned):
   - Onboarding mutations decide to log these as free (e.g., pass `forceFree: true` or equivalent), resulting in `aiCredits = 0` and `isFree = true`.

### Edge Cases & Notes

- Period rollover while events are being written: no issue; `_creationTime` is authoritative for queries.
- Watermark toggled mid‑period: irrelevant; watermark freebies are lifetime per quiz and determined per lead at processing time. We only record the `isFree` outcome.
- Refunds: represent as a separate event with negative values (e.g., `aiCredits = -3` or `leads = -1`) if needed later.
- Missing `quizId` for `LEAD_CAPTURED`/`PREVIEW_RESULT`: treat as invalid input — reject in `consume()`.


## Testing Strategy

- Unit tests for `consume()` logic:
  - Idempotency: duplicate `idempotencyKey` returns existing spends.
  - Watermark freebies: first 100 lifetime leads for a quiz are free; 101st is charged.
  - Weekly preview freebies: first 30 in PST calendar week are free; 31st is charged.
  - Force‑free override for onboarding scenarios.

- Query tests:
  - `getPlanUsage()`: correct sums within the Stripe period; correct limits returned per plan.
  - `getQuizFreeLeadsRemaining()`: accurate lifetime remaining.
  - `getPreviewFreeRemaining()`: accurate remaining for PST windows across DST changes.

- Timezone correctness:
  - Validate `getPstWeekRange()` across DST boundaries, especially around 00:00 PST transitions.


## Future Work & Optional Enhancements

- Historical `billing_periods` table if we need immutable period snapshots, proration analysis, or multi‑subscription support.
- Denormalized `usage_aggregates` for fast dashboards if queries become hot; start with memoized queries first.
- Extend event catalog for future features (e.g., batch operations) without schema changes.
- Admin/ops tools to query a user’s recent events and manually issue refunds (negative deltas).


---

This document reflects the aligned architecture, special rules, and minimal API surface required for a correct event‑sourced billing usage system. It intentionally defers broad integration to subsequent work.


## Implementation Checklist (TDD-First)

Track progress using test-driven development: **write tests first, then implement code to make tests pass.** Items are ordered by dependency.

### Phase 1: Schema & Infrastructure Setup

- [x] Remove `billingUsage` table definition from `packages/backend/convex/schema.ts`
- [x] Add `usageEvents` table to `packages/backend/convex/schema.ts` with all fields and three indexes
- [x] Create directory `packages/backend/convex/billing/usage/`
- [x] Create `packages/backend/convex/billing/usage/types.ts` (types only, no logic)
- [x] Create `packages/backend/convex/billing/usage/config.ts` (config only)

### Phase 2: Utils (TDD)

- [x] Write tests: `packages/backend/convex/billing/usage/utils.test.ts`
  - Tests for `getCurrentPeriod()` with valid/missing period fields
  - Tests for `getPstWeekRange()` across week boundaries, DST transitions
- [x] Implement `packages/backend/convex/billing/usage/utils.ts` to pass all tests
- [x] Create `packages/backend/convex/lib/compute-hash.ts` (move from editor, no tests needed—already tested elsewhere)

### Phase 3: consume() Mutation (TDD) ✅ COMPLETE

- [x] Write tests: `packages/backend/convex/billing/usage/mutations.test.ts`
  - [x] Nominal cost application for all 7 event types (7 tests)
  - [x] Idempotency: duplicate `idempotencyKey` returns existing spends, no duplicate row (2 tests)
  - [x] `forceFree` override: sets `aiCredits = 0`, `leads = 0`, `isFree = true` (4 tests)
  - [x] Watermark freebies: first 100 `LEAD_CAPTURED` per quiz are free; 101st is charged (5 tests)
  - [x] Weekly preview freebies: first 30 `PREVIEW_RESULT` per PST week are free; 31st is charged (4 tests)
  - [x] Validation: handled via Zod discriminated union schema (compile-time safety)
  - **Total: 22 tests, all passing**
- [x] Implement `packages/backend/convex/billing/usage/mutations.ts` (`consume()`) to pass all tests
  - [x] Core mutation with idempotency check
  - [x] `shouldApplyWatermarkFreebie()` helper in utils.ts
  - [x] `shouldApplyWeeklyPreviewFreebie()` helper in utils.ts
- [x] Refactor schema to use discriminated union for type-safe validation
  - [x] Updated `ConsumeArgsSchema` with strict field requirements per event type
  - [x] Removed `releaseId` and `submissionId` fields (not needed for freebies)
  - [x] Made `idempotencyKey` required (non-nullable)

### Phase 4: Queries (TDD)

- [ ] Write tests: `packages/backend/convex/billing/usage/queries.test.ts`
  - `getPlanUsage()`: correct sums within period window, correct limits per plan
  - `getQuizFreeLeadsRemaining()`: accurate lifetime remaining calculation
  - `getPreviewFreeRemaining()`: accurate remaining for PST windows, returns correct metadata
- [ ] Implement `packages/backend/convex/billing/usage/queries.ts` to pass all tests

### Phase 5: Module Integration

- [ ] Create `packages/backend/convex/billing/usage/index.ts` (barrel export)
- [ ] Verify all tests still pass: `pnpm -F backend test`

### Phase 6: Build & Quality Checks

- [ ] Confirm build succeeds: `pnpm -w build`
- [ ] Confirm types pass: `pnpm -w types`
- [ ] Confirm linting passes: `pnpm -w lint`
- [ ] All tests passing: `pnpm -F backend test`

### Phase 7: Integration Readiness (Deferred)

- [ ] Do NOT integrate `consume()` into call sites in this phase (separate work)
- [ ] Document any breaking changes from removing `billingUsage` table (for future integration PR)
