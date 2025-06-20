# Business Profile Preview Feature

## CRITICAL REMINDERS (READ EVERY TIME)

- NEVER use `any` type - ask for help if stuck
- Use `safe()` function for error handling
- Follow app conventions (aery(), dependency injection, etc.)
- Keep files lean and share reusable logic
- Run `pnpm check:fix` and `pnpm typecheck` often
- DO NOT guess if <85% sure - ASK FOR HELP
- Update this TODO.md after EVERY step

## CRITICAL TECHNICAL DEBT

- **URGENT**: Fix `zod-prisma-types` generator bug in `src/generated/prisma/zod/index.ts`
  - Currently manually patching `Prisma.NullTypes.DbNull` to `typeof Prisma.NullTypes.DbNull`
  - This gets overwritten on every `pnpm db:generate`
  - This is the likely cause of the type errors in the test factories.

## The Problem

Users fill out business profiles but see a boring edit form. They can't quickly tell if we "get" their business. This sucks.

## The Solution

A beautiful summary card that makes users go "oh wow, they really understand my business!"

## Implementation Checklist

### 1. Code Health & Types (Immediate Priority)

- [x] **Fix Test Factory:** ~~The `apps/server/test/factories/business-profile.factory.ts` has type errors due to the known `zod-prisma-types` bug. Apply a temporary, reliable fix (like manually providing a valid summary object) so tests can be written and the build can pass.~~ The issue was actually unrelated to the `zod-prisma-types` bug. We manually fixed it. It actually seemed like a bug with how Prisma typed their internal generated types. We circumvented it by using a different method.
- [x] **Fix Type-checking Workflow:** The root `typecheck` script is incomplete. Update the script in the root `package.json` to be `pnpm -r typecheck && pnpm -r build:types` to ensure the server's RPC types are generated before the client consumes them.
- [x] **Update Server Tests:** The server tests are failing. Investigate the errors and update mock definitions to align with recent changes, particularly the new `summary` field.

### 2. Backend Tasks

- [x] Add `summary` JSON field to BusinessProfile model in Prisma
- [x] Create `BusinessProfileSummarySchema` with Zod
- [x] Run `pnpm db:push`
- [x] Create prompt for Gemini to generate summaries
- [x] Add `generateSummary` method to `AIBusinessProfilingService`
- [x] Add summary generation to the existing profiling job
- [x] Update job progress tracking
- [x] Add `summary` field to `BusinessProfileResponse` type
- [x] Update `BusinessProfileService.enrich` to parse summary JSON
- [x] Create `POST /api/business-profile/:id/regenerate-summary` endpoint
- [x] **Implement Change Detection:** The `shouldRegenerateSummary` logic in `BusinessProfileService` is implemented but not fully wired up in the main `update` method. Connect it to trigger async summary regeneration when key fields change.

### 3. Frontend Tasks (Using Pinia Colada)

- [x] Create `BusinessProfileSummaryCard.vue` component
- [x] Design the card layout
- [x] Update `/business-profile` page to show summary by default
- [x] Add view mode state (`isEditMode`)
- [x] Create edit mode toggle button
- [x] Keep existing `BusinessProfileForm` as the edit view
- [x] Handle profiles without summaries (show edit form)
- [x] **Create Composable:** Refactor summary-related logic from `BusinessProfile.vue` into a new `useBusinessProfileSummary` composable. This composable must use **Pinia Colada** for data fetching and state management.
- [x] **Add Loading State:** Using the state from the new composable (e.g., `asyncStatus`), show a "Regenerating summary..." indicator on the summary card when a regeneration is in progress.
- [x] **Add Animations:** Implement smooth transitions (e.g., using `<Transition>`) for the card's entrance and when switching between the summary and edit views.

### Fields That Trigger Summary Regeneration

- `businessOverview` (always)
- `category` (always)
- `idealCustomerProfile` (always)
- `productAndPricingSummary` (always)
- `brandVoiceTone` (always)
- `name` (only if significantly different)

### Nice-to-haves

- [ ] Subtle hover effects on summary sections
- [ ] Typewriter animation for elevator pitch on first load
- [ ] Copy-to-clipboard for elevator pitch
- [ ] "Something wrong?" feedback link
