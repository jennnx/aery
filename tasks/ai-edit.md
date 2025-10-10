# Summary / Context

This v1 focuses on two AI edit entry points and a simple chat workbench:

- **Field Chip (one‑shot popover):** Inline, targeted edits for specific inputs or special choice rows. No conversation—generate → review → apply/reject. Uses shadcn `InputGroup` for inset chip and review styling.
- **Question‑Header Chip (one‑shot for whole question):** Same popover pattern, scoped to the entire question.
- **Workbench Panel (right drawer):** A basic, right‑side chat for broader edits with a top‑bar wand toggle, simple history, and a scope chooser (Current question / Whole file). Token‑aware generate button.

---

# Part 1 — Field Chip (one-shot popover)

**Scope**

- Ship on selected **inputs** (single-line and any designated "special choices" rows).
- No multi-turn, no suggestions.

**Placement & Visibility**

- Chip sits **inside** the field's bounds on the **trailing/right inset**.
- Size: **28–32px** pill/circle. Inset: **8px** from right, vertically centered.
- Input gets permanent **right padding 36–40px** so text/caret never sit under the chip.
- Show chip on **hover/focus** (desktop). Always visible at 50–60% opacity (touch).

**Trigger & Transitions**

- **Click chip** (or **⌘J** with the field focused) → open popover anchored to chip.
- Open anim: **140–180ms** scale(0.96→1) + fade in, ease-out.
- Close anim: **100–120ms** scale(1→0.98) + fade out, ease-in.
- Close via **×**, **Esc**, re-click chip, outside click, or after Apply/Reject.

**Popover Content**

- **Title:** `Editing {field}`.
- **Single input** with placeholder: _e.g. "Make this content more crisp"_.
- **Generate button** shows token label: **`0  [wand]`** (Field generation = 0 token).
- On click: run → enter **Review mode** (no conversation thread).

**Review Mode**

- Show result as a simple diff/preview.
- The **originating input field highlights** (distinct "review" border/background).
- Actions: **Apply** or **Reject** (popover closes on either).
- On Apply: update field + toast with **Undo**; on Reject: no changes.

**A11y & Details**

- Chip aria-label: "AI edit for {label}".
- Popover auto-focuses input; **Enter** = Generate, **Esc** = close.

**Special choices rows**

- Chip lives in the row's **trailing action cluster**, **left of** kebab/delete, 8px gap; same behavior as above.

**Tech note**

- Use **shadcn `InputGroup`** to host the inset chip button and system message states for the review highlight.

---

# Part 1.5 — Question-Header Chip (one-shot, whole-question)

**Placement**

- In the **question card header**, right-aligned with other header controls.

**Behavior**

- Same popover pattern as Field Chip, but scope = **entire question**.
- Title: `Editing {Question n}` (or the question title).
- Generate button shows **`1  [wand]`** (Question edit = 1 token).
- One-shot only; **Apply** applies all proposed changes to that question; **Reject** discards.

**Transitions/Shortcuts**

- Same timings as Field Chip.
- Keyboard: focus header → **⌘J** opens the popover; **Esc** closes.

---

# Part 2 — Workbench Panel (right drawer chat)

**Entry & Toggle**

- **Top-right wand icon** button in the floating bar (next to profile).
- One click **opens**, one click **closes**. **No collapsed/rail state**.
- Button shows **active color** when open.
- Keyboard: **⌘/** toggles open/close.

**Drawer**

- Right slide-over, width **420–480px** (fixed for v1).
- Open anim: **200–240ms** translateX(24→0) + fade, ease-out.
- Close anim: **160–200ms** translateX(0→24) + fade, ease-in.
- No background scrim; main canvas remains interactive.

**Header (Cursor-style)**

- **Title** (current chat name, inline-editable later).
- **Small "+"** button to start a **new chat**.
- **Rewind/Return** button → opens a **popover/flyout** with chat **history** (list of recent chats; select to switch).

**Context Chooser (below header)**

- Segmented control: **Current question** | **Whole file**.
- Default = **Current question**.
- If no question is selected/visible (e.g., Results view), **grey out** "Current question".
- No file attachments in v1.

**Chat Area**

- Simple back-and-forth thread.
- System **intelligently renders tool calls**/results inline (read-only).
- Input at bottom with **Generate button** that shows token cost:

  - **Current question:** **`1  [wand]`** per message.
  - **Whole file:** **`3  [wand]`** per message.

- Send on **Enter** (Shift+Enter = newline). **Esc** blurs input.

**Close**

- Click wand button again, or **Esc** (if input empty).
- If there's unsent text, show a tiny confirm ("Close and discard draft?").

**A11y**

- Drawer gets `aria-modal="false"` (non-blocking), labelled by header title.
- History popover is keyboard-navigable; focus returns to the input on close.

---

---

# V2 — Workbench AI Agent with Tools

## Context & Problem Statement

The workbench UI is fully implemented with chat interface, context scope selector, and streaming responses. However, the assistant currently has **no tools** to actually edit the quiz—it can only chat.

### What's Missing

1. **No context is passed to backend**: The context scope (`current` vs `entire`) and selection state (question/welcome/tab) are tracked in frontend stores but never sent to the backend
2. **No tools for the assistant**: The LLM can stream responses but cannot read quiz state or make edits
3. **Context management problem**: We need fresh context without bloating every message with thousands of tokens

### Architecture Decision: Two Separate Systems

We're implementing **two completely different approaches** depending on scope:

**For Scoped Contexts** (scope = 'question' | 'welcome' | 'results' | 'leads') (e.g. the first tab in the context selector):
- **Hash-Based Eager Context Injection**
- Context injected directly into prompts (~300-500 tokens total)
- No read tools (context is always present)
- Simple edit tools with hash invalidation
- Optimized for small, focused editing tasks

**For Entire Quiz** (scope = 'all', 'Entire Quiz'):
- **Tool-Based On-Demand Context**
- No context injection (too large, >2000 tokens)
- Read tools for fetching context as needed
- Edit tools + bulk edit tools for sweeping changes
- Optimized for large-scale restructuring

---

---

# PART A — Scoped Context System (Hash-Based Injection)

**Applies to:** scope = 'question' | 'welcome' | 'results' | 'leads'
In the UI: First tab in the context selector

## Overview

For scoped contexts, we inject full context directly into the user prompt. Context is small (~300-500 tokens total), so injection is cheap and reliable.

### Key Principle

For each scope `s` and draft state `d`, there exists a deterministic function `c(s, d)` that produces a stable context string. We track hashes of injected context to avoid redundant injections.

### How It Works

1. **Context is injected directly**: Universal context (business summary, quiz purpose, questions outline) + scope-specific context (question details, welcome config, etc.) are concatenated into the user message
2. **Hash tracking prevents redundancy**: `contextHashes: string[]` tracks what's been sent
3. **Automatic invalidation**: Assistant calls an edit tool -> Remove related field from hash history to invalidate
4. **No read tools needed**: LLM always has current context

---

## Implementation (Scoped Contexts)

### 1. Context Payload Type

**File**: `packages/backend/convex/quizzes/editor/types.ts`

```typescript
export type EditorContextPayload =
  | { scope: 'all' }
  | { scope: 'question'; questionId: string }
  | { scope: 'welcome' }
  | { scope: 'results' }
  | { scope: 'leads' };
```

### 2. Frontend Context Builder

**File**: `apps/web/src/feature/quizzes/editor/lib/build-context.ts`

```typescript
export function buildContext(): EditorContextPayload {
  const scopeMode = useContextScope.getState().contextScope; // 'current' | 'entire'
  const tab = useEditorStore.getState().activeTab;
  const questionId = useEditorStore.getState().selectedQuestionId;
  const welcome = useEditorStore.getState().selectedWelcome;

  // Handle 'entire' scope
  if (scopeMode === 'entire') {
    return { scope: 'all' };
  }

  // Handle 'current' scope based on what's selected
  if (tab === 'build' || tab === 'design') {
    if (welcome) {
      return { scope: 'welcome' };
    }
    if (questionId) {
      return { scope: 'question', questionId };
    }
  }

  if (tab === 'results') {
    return { scope: 'results' };
  }

  if (tab === 'leads') {
    return { scope: 'leads' };
  }

  // Fallback to 'all' if unclear
  return { scope: 'all' };
}
```

### 3. Schema Changes

**File**: `packages/backend/convex/schema.ts`

Add to `quizEditChats` table:
```typescript
quizEditChats: defineTable({
  // ... existing fields
  // - Remove individual hash fields
  contextHashes: v.array(v.string()), // Unified hash tracking
})
```

### 4. Context Injection Query

**File**: `packages/backend/convex/quizzes/editor/queries.ts`

**Important**: This query computes and returns `updatedHashes`, but does NOT persist them to the database. The HTTP endpoint will only persist hashes in the `onFinish` callback after the stream completes successfully. This prevents polluting the hash cache on errors/failures.

```typescript
export const injectContextIfNeeded = internalQuery({
  args: {
    chatId: v.id('quizEditChats'),
    userContent: v.string(),
    context: EditorContextPayloadValidator,
  },
  returns: v.object({
    combinedMessage: v.string(),
    updatedHashes: v.union(v.array(v.string()), v.null()),
    scopedContextHash: v.string(), // The hash of the scope-specific context (e.g. quesiton details)
                             // This is used to invalidate the cache for successful tool calls.
  }),
  handler: async (ctx, args) => {
    // Skip injection for scope='all'
    // Big TODO step — how do we invalidate when we use `all`? We'll get to that later, I guess.
    // Likely we just nuke the whole array. CLAUDE IF YOU READ THIS PLEASE REMIND ME LATER BEFORE I COMMIT
    if (args.context.scope === 'all') {
      return { combinedMessage: args.userContent, updatedHashes: null, scopedContextHash: null };
    }

   // Get quiz, chat, and check permissions

    // Compute context pieces and their hashes
    const universalPieces = await buildUniversalPieces(ctx, quiz); // Implement this
    const scopeContextPiece = await buildScopedContextPiece(ctx, quiz, args.context); // Implement this
    const cachedHashes = new Set(chat.contextHashes);

    let injectedContext = '';
    const newHashes = [...chat.contextHashes];
    let hasChanges = false;

    for (const piece of [...universalPieces, scopedContextPiece]) {
      const hash = await computeHash(piece.content);
      if (!cachedHashes.has(hash)) {
        injectedContext += `\n\n<${piece.label}>\n${piece.content}\n</${piece.label}>`;
        newHashes.push(hash);
        hasChanges = true;
      }
    }

    // Inefficient, but negligible.
    const scopedContextHash = computeHash(scopedContextPiece.content)

    if (!hasChanges) {
      return { combinedMessage: args.userContent, updatedHashes: null, scopedContextHash };
    }

    const combinedMessage = `${packageSystemPrompt(injectedContext)}\n${args.userContent}`;
    return { combinedMessage, updatedHashes: newHashes, scopedContextHash };
  },
});
```

### 5. Edit Tools (Simple, No Staleness Checks)

Edit tools for scoped contexts are simple: apply edit → invalidate hash → done.

```typescript
export const proposeEditField = tool({
  description: "Propose an edit for a single field in the quiz. The user will see your recommended changes on their screen.",
  parameters: z.object({
    target: fieldEditTargetSchema,
    newValue: z.string()
  }),
  execute: async ({ target, newValue }, ctx) => {
    // Validate the edit
    const { valid, message } = await validateFieldEdit(ctx, target, newValue); // implement this

    if (!valid) {
      // If invalid, return to assistant
      return { status: 'error', message };
    }

    return {
      status: 'success',
      message: `Successfully validated your changes to ${target.field}. End your conversation turn to display your changes to the user.`,
    };
  }
});
```

**Available edit tools:**
- `proposeEditField({ target, newValue })` - Propose edit for single field
- `proposeEditPage({ questionId, changes })` - Propose multi-field edit plan for question
- `proposeEditWelcomePage({ changes })` - Propose multi-field edit plan for welcome screen

### 6. Hash Invalidation

**File**: `packages/backend/convex/quizzes/editor/http.ts`

```typescript
  ///
  const { combinedMessages, updatedHashes, scopedContextHash } = await injectContextIfNeeded(...);
  ///

  const responseStream = streamText({
    model: ai.defaultModel(),
    messages: convertToModelMessages(messages),
    ...,
    onFinish: async ({ staticToolResults }) => {
      if (finishReason === 'stop' || finishReason === 'length' || finishReason === 'toolCall') {
        const hadProposedEdit = staticToolResults?.some(result =>
          result?.toolName?.startsWith('proposeEdit')
        );

        // Case 1: Context changed (updatedHashes has values)
        if (updatedHashes) {
          // If an edit happened, remove scopedContextHash before persisting
          const finalHashes = hadProposedEdit
            ? updatedHashes.filter(h => h !== scopedContextHash)
            : updatedHashes;

          // Overwrite the entire hash history
          await ctx.runMutation(internal.quizzes.editor.mutations.updateContextHashes, {
            chatId,
            contextHashes: finalHashes
          });
        }
        // Case 2: Context unchanged (updatedHashes is null), but edit happened
        else if (hadProposedEdit) {
          // Remove just the scopedContextHash from existing history
          await ctx.runMutation(internal.quizzes.editor.mutations.removeHashFromHistory, {
            chatId,
            hash: scopedContextHash
          });
        }
        // Case 3: Nothing changed, nothing edited → no-op
      }
    },
  })
```

---

## Hash-Based Context Injection (Detailed Examples)

### Core Mechanism

**Formula**: User prompt `P = f(S, c, m, universal)` where:
- `S` = static system prompt
- `c` = scope-specific context
- `m` = user's message
- `universal` = universal context (business summary, quiz purpose, questions outline)

---

## Test-Driven Development (Scoped Contexts)

### Core Functions to Test

**Context Building:**
- `buildUniversalPieces(ctx, quiz)` - Returns array of context pieces: business summary, quiz purpose, questions outline
- `buildScopedContextPiece(ctx, quiz, context)` - Returns scope-specific context piece (question details, welcome config, etc.)
- `packageSystemPrompt(injectedContext)` - Wraps injected context in system message format

**Hashing:**
- `computeHash(content)` - Deterministic SHA-256 hash of content string

**Validation:**
- `validateFieldEdit(ctx, target, newValue)` - Returns `{ valid: boolean, message?: string }`

**Integration:**
- `injectContextIfNeeded()` - Core query that handles hash comparison and context injection

---

## Definition of Done (Scoped Contexts)

**1. Type Definitions & Schema:**
- [x] 1.1 Define `EditorContextPayload` discriminated union in `packages/backend/convex/quizzes/editor/types.ts`
- [x] 1.2 Export type via `packages/backend/convex/types.ts`
- [x] 1.3 Add `contextHashes: v.array(v.string())` to `quizEditChats` table in `schema.ts`
- [x] 1.4 Remove any old individual hash fields from schema

**2. Frontend Context Builder:**
- [x] 2.1 Create `apps/web/src/feature/quizzes/editor/lib/build-context.ts`
- [x] 2.2 Implement `buildContext()` that reads from stores and returns `EditorContextPayload`
- [x] 2.3 Write tests for all scope combinations (TDD)
- [x] 2.4 Update `workbench-chat.tsx` to call `buildContext()` and pass in message body

**3. Backend Context Helpers:**
- [x] 3.1 Implement `computeHash(content: string): Promise<string>` using SHA-256
  - [x] 3.1a Write failing tests for deterministic hashing (RED)
  - [x] 3.1b Implement hash function (GREEN)
- [x] 3.2 Implement `buildUniversalPieces(ctx, quiz)` helper
  - [x] 3.2a **RED**: Write failing tests in `packages/backend/convex/quizzes/editor/context-helpers.test.ts`
    - [x] Test 1: Returns array with 3 pieces (business summary, quiz purpose, questions outline)
    - [x] Test 2: Each piece has `label` and `content` properties
    - [x] Test 3: Questions outline includes all question IDs and titles
    - [x] Test 4: Output is deterministic (same input → same output)
    - [x] **VERIFY**: Run `pnpm --filter @repo/backend test context-helpers.test.ts`
    - [x] **VERIFY**: Count failing tests (expect 4 failures). Do not proceed until you see them fail.
  - [x] 3.2b **GREEN**: Implement `buildUniversalPieces()` in `packages/backend/convex/quizzes/editor/context-helpers.ts`
    - [x] Returns array of `{ label: string, content: string }` objects
    - [x] Include: business summary, quiz purpose, questions outline
    - [x] **VERIFY**: Run `pnpm --filter @repo/backend test context-helpers.test.ts`
    - [x] **VERIFY**: All 4 tests now pass. If any fail, fix implementation before proceeding.
- [x] 3.3 Implement `buildScopedContextPiece(ctx, quiz, context: EditorContextPayload)` helper
  - [x] 3.3a **RED**: Write failing tests in `packages/backend/convex/quizzes/editor/context-helpers.test.ts`
    - [x] Test 1: Returns single object with `label` and `content`
    - [x] Test 2: For scope='question', includes full question details (prompt, type, options, validation)
    - [x] Test 3: For scope='welcome', includes welcome config (title, subtitle, ctaLabel)
    - [x] Test 4: For scope='results', includes results config (stub for now)
    - [x] Test 5: For scope='leads', includes leads config (stub for now)
    - [x] Test 6: Content is deterministic for same input
    - [x] **VERIFY**: Run `pnpm --filter @repo/backend test context-helpers.test.ts`
    - [x] **VERIFY**: Count failing tests (expect 6 new failures, 4 passing from 3.2). Do not proceed until verified.
  - [x] 3.3b **GREEN**: Implement `buildScopedContextPiece()` in `packages/backend/convex/quizzes/editor/context-helpers.ts`
    - [x] Switch on `context.scope` to build appropriate context
    - [x] For 'question': full question details
    - [x] For 'welcome': welcome screen config
    - [x] For 'results': results config (stub for now)
    - [x] For 'leads': leads config (stub for now)
    - [x] Returns single `{ label: string, content: string }` object
    - [x] **VERIFY**: Run `pnpm --filter @repo/backend test context-helpers.test.ts`
    - [x] **VERIFY**: All 10 tests now pass (4 from 3.2 + 6 from 3.3). If any fail, fix before proceeding.
- [x] 3.4 Implement `packageSystemPrompt(injectedContext: string): string`
  - [x] 3.4a **RED**: Write failing tests in `packages/backend/convex/quizzes/editor/context-helpers.test.ts`
    - [x] Test 1: Wraps context in XML tags
    - [x] Test 2: Returns correctly formatted system message
    - [x] Test 3: Handles empty string input
    - [x] **VERIFY**: Run `pnpm --filter @repo/backend test context-helpers.test.ts`
    - [x] **VERIFY**: Count failing tests (expect 3 new failures, 10 passing from previous). Do not proceed until verified.
  - [x] 3.4b **GREEN**: Implement `packageSystemPrompt()` in `packages/backend/convex/quizzes/editor/context-helpers.ts`
    - [x] Wraps context in appropriate XML tags or format
    - [x] **VERIFY**: Run `pnpm --filter @repo/backend test context-helpers.test.ts`
    - [x] **VERIFY**: All 13 tests pass (10 previous + 3 new). If any fail, fix before proceeding.

**4. Context Injection Query:**
- [ ] 4.1 **RED**: Write failing tests for `injectContextIfNeeded` in `packages/backend/convex/quizzes/editor/queries.test.ts`
  - [ ] Test 1: scope='all' returns early with no injection (combinedMessage = userContent, updatedHashes = null)
  - [ ] Test 2: First call with scope='question' injects all context (universal + scoped)
  - [ ] Test 3: Second call with same state returns null updatedHashes (cache hit)
  - [ ] Test 4: Quiz purpose change triggers universal context re-injection
  - [ ] Test 5: Question prompt change triggers scoped context re-injection
  - [ ] Test 6: Returns correct `scopedContextHash` for invalidation
  - [ ] Test 7: Verifies quiz access and chat ownership (throws if unauthorized)
  - [ ] Test 8: Handles missing question ID gracefully
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test queries.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 8 failures). Do not proceed until you see them fail in terminal.
- [ ] 4.2 **GREEN**: Implement `injectContextIfNeeded` internal query in `packages/backend/convex/quizzes/editor/queries.ts`
  - [ ] 4.2a Verify quiz access and chat ownership
  - [ ] 4.2b Handle `scope='all'` case (early return with no injection)
  - [ ] 4.2c Call `buildUniversalPieces()` and `buildScopedContextPiece()`
  - [ ] 4.2d Compute hashes for each piece using `computeHash()`
  - [ ] 4.2e Compare against `chat.contextHashes` array
  - [ ] 4.2f Build `injectedContext` string from new pieces only (skip if hash exists)
  - [ ] 4.2g Compute `scopedContextHash` from scoped piece
  - [ ] 4.2h Return `{ combinedMessage, updatedHashes, scopedContextHash }`
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test queries.test.ts`
  - [ ] **VERIFY**: All 8 tests now pass. If any fail, debug and fix implementation before proceeding.

**5. Edit Tools:**
- [ ] 5.1 **RED**: Write failing tests for `validateFieldEdit` in `packages/backend/convex/quizzes/editor/validation.test.ts`
  - [ ] Test 1: Returns `{ valid: true }` for valid question prompt edit
  - [ ] Test 2: Returns `{ valid: false, message }` for empty required field
  - [ ] Test 3: Returns `{ valid: false, message }` for non-existent field
  - [ ] Test 4: Returns `{ valid: false, message }` for non-editable field (e.g., internal IDs)
  - [ ] Test 5: Validates choice option text length
  - [ ] Test 6: Validates welcome screen fields
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test validation.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 6 failures). Do not proceed until you see them fail.
- [ ] 5.2 **GREEN**: Implement `validateFieldEdit` in `packages/backend/convex/quizzes/editor/validation.ts`
  - [ ] 5.2a Check field exists and is editable
  - [ ] 5.2b Validate value against field constraints (required, length, format)
  - [ ] 5.2c Return `{ valid: boolean, message?: string }`
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test validation.test.ts`
  - [ ] **VERIFY**: All 6 tests now pass. If any fail, fix implementation before proceeding.
- [ ] 5.3 **RED**: Write failing tests for `proposeEditField` tool in `packages/backend/convex/quizzes/editor/tools.test.ts`
  - [ ] Test 1: Calls `validateFieldEdit` and returns success message for valid edit
  - [ ] Test 2: Returns error message for invalid edit
  - [ ] Test 3: Handles question field targets correctly
  - [ ] Test 4: Handles welcome screen field targets correctly
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test tools.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 4 failures). Do not proceed until verified.
- [ ] 5.4 **GREEN**: Implement `proposeEditField` tool in `packages/backend/convex/quizzes/editor/tools.ts`
  - [ ] 5.4a Define tool with description and zod schema for `target` and `newValue`
  - [ ] 5.4b Call `validateFieldEdit()` helper
  - [ ] 5.4c Return success/error message to LLM
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test tools.test.ts`
  - [ ] **VERIFY**: All 4 tests now pass. If any fail, fix before proceeding.
- [ ] 5.5 **RED**: Write failing tests for `proposeEditPage` tool in `packages/backend/convex/quizzes/editor/tools.test.ts`
  - [ ] Test 1: Validates multiple field edits for a question
  - [ ] Test 2: Returns aggregated success message for all valid edits
  - [ ] Test 3: Returns partial failure message if some fields invalid
  - [ ] Test 4: Requires at least one field change
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test tools.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 4 new failures, 4 passing from 5.4). Do not proceed until verified.
- [ ] 5.6 **GREEN**: Implement `proposeEditPage` tool in `packages/backend/convex/quizzes/editor/tools.ts`
  - [ ] 5.6a Define tool for multi-field question edits
  - [ ] 5.6b Validate all fields in the change set using `validateFieldEdit`
  - [ ] 5.6c Return aggregated validation results
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test tools.test.ts`
  - [ ] **VERIFY**: All 8 tests now pass (4 from 5.4 + 4 from 5.6). If any fail, fix before proceeding.
- [ ] 5.7 **RED**: Write failing tests for `proposeEditWelcomePage` tool in `packages/backend/convex/quizzes/editor/tools.test.ts`
  - [ ] Test 1: Validates welcome screen field edits
  - [ ] Test 2: Returns success for valid welcome edits
  - [ ] Test 3: Returns error for invalid fields
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test tools.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 3 new failures, 8 passing from previous). Do not proceed until verified.
- [ ] 5.8 **GREEN**: Implement `proposeEditWelcomePage` tool in `packages/backend/convex/quizzes/editor/tools.ts`
  - [ ] 5.8a Define tool for welcome screen edits
  - [ ] 5.8b Validate welcome screen fields
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test tools.test.ts`
  - [ ] **VERIFY**: All 11 tests now pass (8 previous + 3 new). If any fail, fix before proceeding.

**6. Hash Persistence Mutations:**
- [ ] 6.1 **RED**: Write failing tests for `updateContextHashes` in `packages/backend/convex/quizzes/editor/mutations.test.ts`
  - [ ] Test 1: Overwrites entire `contextHashes` array with new array
  - [ ] Test 2: Handles empty array correctly (clears all hashes)
  - [ ] Test 3: Preserves other chat fields (messages, etc.)
  - [ ] Test 4: Throws error if chat doesn't exist
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test mutations.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 4 failures). Do not proceed until you see them fail.
- [ ] 6.2 **GREEN**: Implement `updateContextHashes` internal mutation in `packages/backend/convex/quizzes/editor/mutations.ts`
  - [ ] 6.2a Takes `chatId: Id<'quizEditChats'>` and `contextHashes: string[]`
  - [ ] 6.2b Patch chat document with new `contextHashes` array (overwrites completely)
  - [ ] 6.2c Verify chat exists before updating
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test mutations.test.ts`
  - [ ] **VERIFY**: All 4 tests now pass. If any fail, fix implementation before proceeding.
- [ ] 6.3 **RED**: Write failing tests for `removeHashFromHistory` in `packages/backend/convex/quizzes/editor/mutations.test.ts`
  - [ ] Test 1: Removes specified hash from contextHashes array
  - [ ] Test 2: Does nothing if hash doesn't exist in array
  - [ ] Test 3: Handles multiple occurrences (removes all instances)
  - [ ] Test 4: Preserves order of remaining hashes
  - [ ] Test 5: Throws error if chat doesn't exist
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test mutations.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 5 new failures, 4 passing from 6.2). Do not proceed until verified.
- [ ] 6.4 **GREEN**: Implement `removeHashFromHistory` internal mutation in `packages/backend/convex/quizzes/editor/mutations.ts`
  - [ ] 6.4a Takes `chatId: Id<'quizEditChats'>` and `hash: string`
  - [ ] 6.4b Fetch current `contextHashes` array
  - [ ] 6.4c Filter out all instances of specified hash
  - [ ] 6.4d Patch chat with filtered array
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test mutations.test.ts`
  - [ ] **VERIFY**: All 9 tests now pass (4 from 6.2 + 5 from 6.4). If any fail, fix before proceeding.

**7. HTTP Endpoint Integration:**
- [ ] 7.1 **RED**: Write failing integration tests for HTTP endpoint in `packages/backend/convex/quizzes/editor/http.test.ts`
  - [ ] Test 1: scope='all' skips injection, uses tools
  - [ ] Test 2: scope='question' injects context on first message
  - [ ] Test 3: Hash persistence - context injected AND no edit → persists full `updatedHashes`
  - [ ] Test 4: Hash persistence - context injected AND edit happened → persists `updatedHashes` minus `scopedContextHash`
  - [ ] Test 5: Hash persistence - no context injected (cache hit) AND edit happened → removes `scopedContextHash` only
  - [ ] Test 6: Hash persistence - no context injected AND no edit → no mutation called
  - [ ] Test 7: Hash persistence - error during stream → no hashes persisted
  - [ ] Test 8: Passes correct tools based on scope
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test http.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 8 failures). Do not proceed until you see them fail in terminal.
- [ ] 7.2 **GREEN**: Implement HTTP endpoint logic in `packages/backend/convex/quizzes/editor/http.ts`
  - [ ] 7.2a Parse `context: EditorContextPayload` from request body
  - [ ] 7.2b For scoped contexts (scope !== 'all'): Call `injectContextIfNeeded()` query
  - [ ] 7.2c Store `updatedHashes` and `scopedContextHash` in closure variables (do NOT persist yet)
  - [ ] 7.2d Replace last user message content with `combinedMessage` from injection result
  - [ ] 7.2e For scope='all': Skip injection, keep original message
  - [ ] 7.2f Select appropriate tools using `selectToolsForScope(context.scope)` helper
  - [ ] 7.2g In `streamText` `onFinish` callback, implement hash persistence logic:
    - [ ] 7.2g-i Check `finishReason` is 'stop', 'length', or 'toolCall'
    - [ ] 7.2g-ii Detect if any tool call name starts with 'proposeEdit'
    - [ ] 7.2g-iii **Case 1**: `updatedHashes !== null` AND `hadProposedEdit === true` → filter out `scopedContextHash`, call `updateContextHashes(chatId, filtered)`
    - [ ] 7.2g-iv **Case 2**: `updatedHashes !== null` AND `hadProposedEdit === false` → call `updateContextHashes(chatId, updatedHashes)`
    - [ ] 7.2g-v **Case 3**: `updatedHashes === null` AND `hadProposedEdit === true` → call `removeHashFromHistory(chatId, scopedContextHash)`
    - [ ] 7.2g-vi **Case 4**: `updatedHashes === null` AND `hadProposedEdit === false` → no-op
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test http.test.ts`
  - [ ] **VERIFY**: All 8 tests now pass. If any fail, debug and fix implementation before proceeding.
- [ ] 7.3 Implement `selectToolsForScope()` helper
  - [ ] 7.3a For scope='all': return read tools + edit tools + bulk tools (future)
  - [ ] 7.3b For other scopes: return edit tools only (no read tools)
  - [ ] 7.3c Write unit tests for tool selection logic

**8. End-to-End Testing:**
- [ ] 8.1 **RED**: Write end-to-end integration tests in `packages/backend/convex/quizzes/editor/e2e.test.ts`
  - [ ] Test 1: Complete flow - First message with scope='question' injects all context (universal + scoped)
  - [ ] Test 2: Cache hit - Second message with same scope and unchanged quiz returns null updatedHashes
  - [ ] Test 3: Hash invalidation - Message with edit tool call removes scopedContextHash from history
  - [ ] Test 4: Re-injection after edit - Third message after edit re-injects scoped context (cache miss)
  - [ ] Test 5: Scope switching - Chat switches from scope='question' to scope='welcome', maintains separate hash tracking
  - [ ] Test 6: Universal context change - Quiz purpose edit triggers re-injection of universal pieces only
  - [ ] Test 7: Error handling - Stream error/cancellation doesn't persist any hashes
  - [ ] Test 8: Multiple edits - Sequential edit tool calls all properly invalidate and re-inject
  - [ ] Test 9: Mixed tools - Non-edit tool calls don't trigger hash invalidation
  - [ ] Test 10: Context ordering - Injected context appears before user message in combined prompt
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test e2e.test.ts`
  - [ ] **VERIFY**: Count failing tests (expect 10 failures). Do not proceed until you see them all fail in terminal.
- [ ] 8.2 **GREEN**: Ensure all components work together to pass e2e tests
  - [ ] 8.2a Debug and fix any integration issues between components
  - [ ] 8.2b Verify hash tracking works across multiple conversation turns
  - [ ] 8.2c Verify context injection only happens when needed
  - [ ] 8.2d Verify hash invalidation properly triggers re-injection
  - [ ] **VERIFY**: Run `pnpm --filter @repo/backend test e2e.test.ts`
  - [ ] **VERIFY**: All 10 tests now pass. If any fail, debug the full flow before proceeding.
- [ ] 8.3 **VERIFY**: Run full test suite to ensure no regressions
  - [ ] Run `pnpm --filter @repo/backend test`
  - [ ] Count total passing tests (should be: 13 context-helpers + 8 queries + 6 validation + 11 tools + 9 mutations + 8 http + 10 e2e = 65 tests)
  - [ ] Ensure all tests pass before considering implementation complete

---

---

# PART B — Entire Quiz System (Tool-Based Context)

**Applies to:** scope = 'all'

## Overview

For scope='all', context is too large (>2000 tokens for 10 questions) to inject eagerly. Instead, we provide read tools for the LLM to fetch context on-demand.

### Key Differences from Scoped System

- **No context injection**: Universal context still injected, but no question/welcome details
- **Read tools available**: LLM calls tools to fetch specific context
- **Bulk edit tools**: Two-phase commit pattern for large-scale changes
- **No hash invalidation**: Tools always fetch fresh data from database

---

## Implementation (Entire Quiz)

### 1. Read Tools

**File**: `packages/backend/convex/quizzes/editor/tools.ts`

```typescript
export const readQuizOutline = tool({
  description: "Get a high-level overview of all questions (titles and types only).",
  parameters: z.object({}),
  execute: async (params, ctx) => {
    const outline = await ctx.runQuery(api.quizzes.queries.getQuizOutline, {
      quizId: ctx.quizId,
    });
    return {
      title: outline.title,
      purpose: outline.purpose,
      questions: outline.questions.map(q => ({
        id: q.id,
        index: q.index,
        prompt: q.prompt,
        type: q.type,
      })),
    };
  },
});

export const readQuestion = tool({
  description: "Get full details for a specific question by ID.",
  parameters: z.object({
    questionId: z.string(),
  }),
  execute: async ({ questionId }, ctx) => {
    const question = await ctx.runQuery(api.quizzes.queries.getQuestion, {
      quizId: ctx.quizId,
      questionId,
    });
    return question; // Full question details (editable fields only)
  },
});

export const readWelcomeScreen = tool({
  description: "Get welcome screen configuration.",
  parameters: z.object({}),
  execute: async (params, ctx) => {
    const welcome = await ctx.runQuery(api.quizzes.queries.getWelcomeScreen, {
      quizId: ctx.quizId,
    });
    return welcome;
  },
});
```

**All read tools for scope='all':**
- `readQuizOutline()` - Question titles/types only
- `readQuestion({ questionId })` - Full question details
- `readWelcomeScreen()` - Welcome config
- `readResultsConfig()` - Results config (future)
- `readLeadsConfig()` - Leads config (future)

### 2. Granular Edit Tools

Same as scoped contexts, but no hash invalidation (data always fresh from DB).

```typescript
export const proposeEditField = tool({
  description: "Propose an edit for a single field in the quiz.",
  parameters: z.object({
    target: fieldEditTargetSchema,
    newValue: z.string()
  }),
  execute: async ({ target, newValue }, ctx) => {
    await applyFieldEdit(ctx, target, newValue);
    return { status: 'success' };
  }
});
```

**Available granular edit tools:**
- `proposeEditField({ target, newValue })`
- `proposeEditPage({ questionId, changes })`
- `proposeEditWelcomePage({ changes })`

### 3. Bulk Edit Tools

For sweeping changes (4+ questions, structure changes), use two-phase commit pattern.

#### Phase 1: Prepare (Preview)

```typescript
export const prepareBulkEdit = tool({
  description: "Preview bulk changes before applying. Returns a transaction ID.",
  parameters: z.object({
    purpose: z.string().optional(),
    title: z.string().optional(),
    questions: z.array(
      z.union([
        z.object({ id: z.string() }), // Shorthand: keep as-is
        z.object({
          id: z.string().optional(),
          type: z.enum(['single', 'multi', 'text', 'number', 'likert']),
          prompt: z.string(),
          options: z.array(z.string()).optional(),
          // ... full question spec
        }),
      ])
    ).optional(),
    welcome: z.object({
      title: z.string().optional(),
      subtitle: z.string().optional(),
      ctaLabel: z.string().optional(),
    }).optional(),
  }),
  execute: async (params, ctx) => {
    // 1. Compute diff
    const diff = await computeBulkEditDiff(ctx, params);

    // 2. Generate transaction ID
    const transactionId = generateId();

    // 3. Store transaction
    await ctx.runMutation(internal.quizzes.editor.mutations.storeBulkEditTransaction, {
      transactionId,
      chatId: ctx.chatId,
      payload: params,
      diff,
      draftHash: await getDraftHash(ctx),
    });

    // 4. Return preview
    return {
      status: 'ready',
      transactionId,
      preview: diff,
      instruction: `Call applyBulkEdit({ transactionId: '${transactionId}' }) to apply these changes.`,
    };
  },
});
```

#### Phase 2: Apply (Commit)

```typescript
export const applyBulkEdit = tool({
  description: "Apply a prepared bulk edit transaction.",
  parameters: z.object({
    transactionId: z.string(),
  }),
  execute: async ({ transactionId }, ctx) => {
    // 1. Retrieve transaction
    const txn = await ctx.runQuery(internal.quizzes.editor.queries.getBulkEditTransaction, {
      transactionId,
    });

    if (!txn) {
      return { status: 'error', message: 'Transaction not found or expired.' };
    }

    // 2. Check staleness
    const currentHash = await getDraftHash(ctx);
    if (currentHash !== txn.draftHash) {
      return {
        status: 'stale',
        message: 'Draft changed since prepare. Please review and retry.',
        currentState: await getCurrentDraftState(ctx),
      };
    }

    // 3. Apply changes atomically
    await applyBulkEditChanges(ctx, txn.payload);

    // 4. Clean up transaction
    await ctx.runMutation(internal.quizzes.editor.mutations.deleteBulkEditTransaction, {
      transactionId,
    });

    return {
      status: 'success',
      applied: txn.diff,
    };
  },
});
```

### 4. Diffing Logic (Declarative Questions Array)

```typescript
function computeBulkEditDiff(ctx, params) {
  const currentQuestions = await getCurrentQuestions(ctx);
  const newQuestions = params.questions || [];

  const currentIds = new Set(currentQuestions.map(q => q.id));
  const newIds = new Set(newQuestions.map(q => q.id).filter(Boolean));

  const toDelete = [...currentIds].filter(id => !newIds.has(id));
  const toCreate = newQuestions.filter(q => !q.id || !currentIds.has(q.id));
  const toUpdate = newQuestions.filter(q =>
    q.id && currentIds.has(q.id) && !isIdOnlyShorthand(q)
  );

  return {
    questions: {
      delete: toDelete,
      create: toCreate.length,
      update: toUpdate.map(q => ({ id: q.id, fields: Object.keys(q) })),
      reorder: doesReorderingOccur(currentQuestions, newQuestions),
    },
    purpose: params.purpose ? { from: current.purpose, to: params.purpose } : null,
    // ... other changes
  };
}
```

### 5. Transaction Storage

**Schema**: `packages/backend/convex/schema.ts`

```typescript
bulkEditTransactions: defineTable({
  transactionId: v.string(),
  chatId: v.id('quizEditChats'),
  payload: v.any(), // The bulk edit parameters
  diff: v.any(), // The computed diff/preview
  draftHash: v.string(), // For staleness detection
  createdAt: v.number(),
}).index('by_transaction_id', ['transactionId']),
```

### 6. Tool Selection

```typescript
function selectToolsForScope(scope: string) {
  if (scope === 'all') {
    return {
      read: [readQuizOutline, readQuestion, readWelcomeScreen],
      edit: [proposeEditField, proposeEditPage, proposeEditWelcomePage],
      bulk: [prepareBulkEdit, applyBulkEdit],
    };
  }
  // For scoped contexts, only edit tools (no read tools)
  return {
    edit: [proposeEditField, proposeEditPage, proposeEditWelcomePage],
  };
}
```

---

## Example: Bulk Edit Flow

```
User: "Change this to a productivity quiz with 4 new questions"

Turn 1:
  LLM calls readQuizOutline() → sees current questions
  LLM calls prepareBulkEdit({ purpose: '...', questions: [4 new] })
  Backend computes diff → { delete: [all current], create: 4, updatePurpose: true }
  Returns { status: 'ready', transactionId: 'abc', preview: {...} }

Turn 2:
  LLM sees preview, calls applyBulkEdit({ transactionId: 'abc' })
  Backend verifies draft unchanged, applies atomically
  Returns { status: 'success' }

UI:
  Shows confirmation modal: "Apply 5 changes?"
  User confirms → backend applies
  Shows undo toast for 10 seconds
```

---

## When to Use Bulk vs Granular

**System prompt guidance:**
```
- 1 field → proposeEditField()
- 1 question, multiple fields → proposeEditPage()
- 2-3 questions, same change → Multiple granular calls
- 4+ questions OR add/remove/reorder → prepareBulkEdit() + applyBulkEdit()
```

---

## Test-Driven Development (Entire Quiz)

### Functions to Test

- `computeBulkEditDiff()` - Compute create/update/delete/reorder from questions arrays
- `checkTransactionStaleness()` - Compare transaction draft hash vs current
- `selectToolsForScope()` - Map scope to tool set

### Test Files

- `packages/backend/convex/quizzes/editor/bulk-edit.test.ts`

---

## Definition of Done (Entire Quiz System)

**Read Tools:**
- [x] 1. Create quiz queries
  - [x] 1.1 `getQuizOutline()` convex query
  - [x] 1.2 `getQuestion({ questionId })` convex query
  - [x] 1.3 `getWelcomeScreen()` convex query
  - [x] 1.4 `getResultsConfig()` convex query (stub)
  - [x] 1.5 `getLeadsConfig()` convex query (stub)
- [x] 2. Create read tools
  - [x] 2.1 `readQuizOutline()`
  - [x] 2.2 `readQuestion({ questionId })`
  - [x] 2.3 `readWelcomeScreen()`
  - [x] 2.4 `readResultsConfig()` (stub)
  - [x] 2.5 `readLeadsConfig()` (stub)

**Bulk Edit System:**
- [ ] 3. Implement bulk edit diffing logic (TDD)
  - [ ] 3.1 Write failing tests for diffing (RED): create, update, delete, reorder
  - [ ] 3.2 Implement `computeBulkEditDiff()` (GREEN)
- [ ] 4. Implement `prepareBulkEdit()` tool
  - [ ] 4.1 Compute diff
  - [ ] 4.2 Generate preview object
  - [ ] 4.3 Store transaction state with transactionId
- [ ] 5. Implement `applyBulkEdit()` tool
  - [ ] 5.1 Verify transaction exists and is valid
  - [ ] 5.2 Check staleness (TDD)
    - [ ] 5.2a Write failing tests for staleness detection (RED)
    - [ ] 5.2b Implement draft hash comparison (GREEN)
  - [ ] 5.3 Apply all changes atomically
  - [ ] 5.4 Clean up transaction
- [ ] 6. Transaction storage
  - [ ] 6.1 Add `bulkEditTransactions` table to schema
  - [ ] 6.2 Create mutation to store transaction
  - [ ] 6.3 Create query to retrieve transaction
  - [ ] 6.4 Create mutation to delete transaction
  - [ ] 6.5 Add TTL/cleanup for stale transactions (>1 hour old)

**Integration:**
- [ ] 7. Update HTTP endpoint for scope='all'
  - [ ] 7.1 Skip injection for scope='all'
  - [ ] 7.2 Provide read tools + edit tools + bulk tools
- [ ] 8. Create `selectToolsForScope()` helper
  - [ ] 8.1 Map scope='all' to all tools
  - [ ] 8.2 Map other scopes to edit tools only
  - [ ] 8.3 Write tests

**UI:**
- [ ] 9. Bulk edit confirmation modal
  - [ ] 9.1 Show preview from prepareBulkEdit
  - [ ] 9.2 "Apply [N] changes" button
  - [ ] 9.3 "Cancel" button
  - [ ] 9.4 Undo toast after apply (10 seconds)

**Testing:**
- [ ] 10. Integration tests for bulk edits
  - [ ] 10.1 Test prepare → apply flow
  - [ ] 10.2 Test staleness detection (draft changed between prepare and apply)
  - [ ] 10.3 Test transaction expiry
  - [ ] 10.4 Test declarative questions array (create, update, delete, reorder)

---

---

# PART C — Shared Infrastructure

**Applies to both systems**

## HTTP Endpoint

**File**: `packages/backend/convex/quizzes/editor/http.ts`

```typescript
const body = await request.json() as {
  messages: EditorUIMessage[];
  chatId: Id<'quizEditChats'>;
  context: EditorContextPayload;
};

const lastUserMessage = body.messages[body.messages.length - 1];
if (!lastUserMessage || lastUserMessage.role !== 'user') {
  throw new Error('Last message must be from user');
}

// Branch based on scope
let combinedMessage = lastUserMessage.parts[0].text;
let updatedHashes: string[] | null = null;

if (body.context.scope !== 'all') {
  // SCOPED: Use hash-based injection
  const result = await ctx.runQuery(
    internal.quizzes.editor.queries.injectContextIfNeeded,
    {
      chatId: body.chatId,
      userContent: combinedMessage,
      context: body.context,
    }
  );
  combinedMessage = result.combinedMessage;
  updatedHashes = result.updatedHashes;
} else {
  // ENTIRE QUIZ: Skip injection, use tools instead
  // (Universal context still injected via normal system prompt)
}

// Replace last user message
const messagesWithContext = [
  ...body.messages.slice(0, -1),
  {
    ...lastUserMessage,
    parts: [{ type: 'text', text: combinedMessage }],
  },
];

// Select tools based on scope
const tools = selectToolsForScope(body.context.scope);

const responseStream = streamText({
  model: ai.defaultModel(),
  messages: convertToModelMessages(messagesWithContext),
  tools,
  onFinish: async (result) => {
    // Only commit hashes if the stream completed successfully
    // This prevents polluting the hash cache on errors/failures
    if (result.finishReason === 'stop' && updatedHashes) {
      await ctx.runMutation(internal.quizzes.editor.mutations.updateContextHashes, {
        chatId: body.chatId,
        contextHashes: updatedHashes,
      });
    }
  },
  // ...
});
```

---

## System Prompts

### Base System Prompt (All Scopes)

```
You are an AI assistant for editing quiz content. You help users create engaging,
high-quality quiz questions and content.

Guidelines:
- Be concise and professional
- Follow quiz best practices (clear questions, distinct options, appropriate validation)
- Always confirm before making destructive changes
```

### Scope-Specific Prompts

**For scope='question' | 'welcome' | 'results' | 'leads':**
```
Context: You have full details about the current {scope} in your context.
You do NOT need to call read tools - all information is already provided.

Available tools:
- proposeEditField() - Propose edit for a single field
- proposeEditPage() - Propose multiple changes to the current page

After any edit, the system will automatically provide you with fresh context
on your next message.
```

**For scope='all':**
```
Context: You have access to read tools to fetch quiz details on-demand.

Tool usage guidelines:
- Start with readQuizOutline() to see all questions
- Use readQuestion() to get details for specific questions
- For small changes (1-2 fields): Use proposeEditField()
- For large changes (4+ questions, structure): Use prepareBulkEdit() then applyBulkEdit()

Always fetch fresh data with read tools before making edits.
```

---

## UI Refinements

**Tool call rendering:**
- Show "Reading question 2..." for read tool calls
- Show "Applying changes..." for edit tool calls
- Show preview modal for bulk edit confirmation

**Token indicators:**
- Scoped contexts: `1 [wand]` (constant, ~500 tokens max)
- Entire quiz: `3 [wand]` (variable, depends on tool usage)

---

## Summary: Scoped vs Entire Quiz

| Aspect | Scoped Contexts | Entire Quiz |
|--------|-----------------|-------------|
| **Scopes** | question, welcome, results, leads | all |
| **Context Size** | ~300-500 tokens | >2000 tokens |
| **Context Delivery** | Eager injection via hash tracking | On-demand via read tools |
| **Hash Tracking** | Yes (`contextHashes[]`) | No (tools always fetch fresh) |
| **Read Tools** | None (context always present) | Yes (readQuizOutline, readQuestion, etc.) |
| **Edit Tools** | Simple (editField, applyPagePlan) | Simple + Bulk (prepareBulkEdit, applyBulkEdit) |
| **Staleness Detection** | Hash invalidation after edits | Draft hash comparison for bulk edits |
| **Use Case** | Focused editing of specific sections | Large-scale restructuring |

---

## Future Enhancements

- Support design theme editing once AI-editable
- Implement token-based rate limiting
- Add full undo/redo stack for entire conversation
- Explore transaction chaining for bulk edits
