# Summary / Context

This v1 focuses on two AI edit entry points and a simple chat workbench:

- **Field Chip (one‑shot popover):** Inline, targeted edits for specific inputs or special choice rows. No conversation—generate → review → apply/reject. Uses shadcn `InputGroup` for inset chip and review styling.
- **Question‑Header Chip (one‑shot for whole question):** Same popover pattern, scoped to the entire question.
- **Workbench Panel (right drawer):** A basic, right‑side chat for broader edits with a top‑bar wand toggle, simple history, and a scope chooser (Current question / Whole file). Token‑aware generate button.

---

# Definition of Done (checklist)

**1. Field Chip**

- [x] 1.1 Chip appears on hover/focus for target inputs and special choice rows.
- [x] 1.2 Inset placement (right, 8px); inputs have 36–40px right padding; 28–32px hit target.
- [x] 1.3 Popover opens with title `Editing {field}`; contains single prompt input + **`0 [wand]`** button.
- [x] 1.4 Generate → Review mode with field highlight; **Apply** updates, **Reject** discards; Undo toast on Apply.
- [x] 1.5 Animations and shortcuts: open (140–180ms), close (100–120ms), **⌘J**, **Esc**, Enter.
- [x] 1.6 A11y labels present; outside click and × close.

**2. Question-Header Chip**

- [x] 2.1 Chip in question header, right-aligned with controls.
  -> This lives in the <SectionHeader> component.
- [x] 2.2 Popover mirrors Field Chip but token shows **`1 [wand]`**; applies to entire question.
- [x] 2.3 Same transitions

**3. Workbench Panel**

- [x] 3.1 Wand button next to profile toggles drawer; active state while open; **⌘/** works.
- [x] 3.2 Drawer opens right, 420–480px; open/close animations as specified; no scrim.
- [x] 3.3 Header: title, small **+** (new chat), rewind (history popover).
- [x] 3.4 Context chooser: **Current context** (default) / **Whole file**
  - Logic Explained: There are four tab modes: Build, Design, Results, and Leads. "Welcome" should be treated as a substate of "Build".
  - When mode is Build or Design, the context chooser should show between "Current Question" "Entire Quiz". (When in welcome, it shuold show "Welcome Screen" and "Entire Quiz")
  - When mode is Results, the context chooser should show between "Results" and "Entire Quiz"
  - When mode is Leads, the context chooser should show between "Leads" and "Entire Quiz"
- [x] 3.5 Basic chat thread; tool output renders inline (read-only).
- [x] 3.6 Input send with tokenized button: **`1 [wand]`** for context scope, **`3 [wand]`** for whole file.

---

# Part 1 — Field Chip (one-shot popover)

**Scope**

- Ship on selected **inputs** (single-line and any designated “special choices” rows).
- No multi-turn, no suggestions.

**Placement & Visibility**

- Chip sits **inside** the field’s bounds on the **trailing/right inset**.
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
- **Single input** with placeholder: _e.g. “Make this content more crisp”_.
- **Generate button** shows token label: **`0  [wand]`** (Field generation = 0 token).
- On click: run → enter **Review mode** (no conversation thread).

**Review Mode**

- Show result as a simple diff/preview.
- The **originating input field highlights** (distinct “review” border/background).
- Actions: **Apply** or **Reject** (popover closes on either).
- On Apply: update field + toast with **Undo**; on Reject: no changes.

**A11y & Details**

- Chip aria-label: “AI edit for {label}”.
- Popover auto-focuses input; **Enter** = Generate, **Esc** = close.

**Special choices rows**

- Chip lives in the row’s **trailing action cluster**, **left of** kebab/delete, 8px gap; same behavior as above.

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
- **Small “+”** button to start a **new chat**.
- **Rewind/Return** button → opens a **popover/flyout** with chat **history** (list of recent chats; select to switch).

**Context Chooser (below header)**

- Segmented control: **Current question** | **Whole file**.
- Default = **Current question**.
- If no question is selected/visible (e.g., Results view), **grey out** “Current question”.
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
- If there’s unsent text, show a tiny confirm (“Close and discard draft?”).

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

### Architecture Decision: Tool-Based Context with Smart Invalidation

We're implementing a **hybrid approach**:

1. **Universal context in system prompt** (cheap, rarely changes):
   - Business summary (~200 tokens)
   - Quiz purpose (~50 tokens)
   - Questions outline (~200 tokens for 10 questions)
   - Tracked with separate hashes for granular invalidation

2. **On-demand context via tools** (expensive, only when needed):
   - Assistant calls tools like `readQuestion()` or `readWelcomeScreen()` to fetch details
   - Tools return only editable fields (future-proof: excludes design/styling not yet editable by AI)

3. **Automatic staleness detection**:
   - Edit tools include built-in pre-flight checks
   - If data is stale, tool returns `status: 'stale_data'` with fresh context
   - Forces LLM to review current state before retrying edit

---

## Implementation Overview

### 1. Context Payload Type

**File**: `packages/backend/convex/quizzes/editor/types.ts`

Use a **discriminated union** for type safety:

```typescript
export type EditorContextPayload =
  | { scope: 'all' }
  | { scope: 'question'; questionId: string }
  | { scope: 'welcome' }
  | { scope: 'results' }
  | { scope: 'leads' };
```

**Rationale**: The discriminated union makes it impossible to pass invalid combinations (e.g., `scope: 'welcome'` with a `questionId`). The backend can exhaustively match on scope and TypeScript ensures all fields are present.

**Exported** in `packages/backend/convex/types.ts` for frontend consumption.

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

**Test this function** (see TDD section below).

### 3. Universal Context Tracking

**Schema changes** (`packages/backend/convex/schema.ts`):

Add to `quizEditChats` table:
```typescript
quizEditChats: defineTable({
  // ... existing fields
  lastBusinessSummaryHash: v.union(v.string(), v.null()),
  lastQuizPurposeHash: v.union(v.string(), v.null()),
  lastQuestionsOutlineHash: v.union(v.string(), v.null()),
})
```

**Logic**: On each message, compute current hashes and compare. If changed, inject context update message before user message.

### 4. Read Tools (Non-Mutating)

These tools fetch context on-demand:

- `readQuizOutline()` - Cheap: Question titles/types only
- `readQuestion({ questionId })` - Full detail of one question (editable fields only)
- `readWelcomeScreen()` - Welcome title/subtitle/CTA
- `readResultsConfig()` - Results page settings (future)
- `readLeadsConfig()` - Lead form settings (future)

**Tool filtering**: Each tool returns only fields currently editable by AI (excludes design, images, etc.)

### 5. Edit Tools (Mutating with Pre-Flight)

Edit tools include automatic staleness detection:

```typescript
export const editField = tool({
  description: "Edit a single field. System verifies you have current data.",
  parameters: z.object({
    target: fieldEditTargetSchema,
    newValue: z.string()
  }),
  execute: async ({ target, newValue }, ctx) => {
    // 1. Get current value
    const current = await getCurrentFieldValue(ctx, target);

    // 2. Check staleness: Did LLM see this target recently?
    const lastSeen = findLastToolCallForTarget(ctx.messages, target);
    const questionHash = await getQuestionHash(ctx, target.questionId);

    // 3. If stale, REJECT and force refresh
    if (!lastSeen || lastSeen.questionHash !== questionHash) {
      return {
        status: 'stale_data',
        message: 'The target has changed since you last read it.',
        currentState: await readFullContext(ctx, target),
        currentHash: questionHash,
        instruction: 'Please review current state above, then retry edit if appropriate.'
      };
    }

    // 4. If fresh, proceed
    await applyFieldEdit(ctx, target, newValue);
    return {
      status: 'success',
      previous: current,
      applied: newValue
    };
  }
});
```

**Key insight**: By returning `stale_data` status, we force the LLM to see fresh context in the tool result. This works around LLMs' "happy path bias" where they won't self-correct.

Edit tools include:

**Granular (for targeted edits):**
- `editField({ target, newValue })` - Edit single field
- `applyPagePlan({ questionId, changes })` - Apply multi-field plan to question
- `applyWelcomePlan({ changes })` - Apply multi-field plan to welcome screen

**Bulk (for sweeping changes, scope='all' only):**
- `prepareBulkEdit({ purpose?, title?, questions?, welcome? })` - Preview bulk changes
- `applyBulkEdit({ transactionId })` - Apply prepared bulk changes atomically

### 6. Scope-Based Tool Selection

Tools available depend on `EditorContextPayload.scope`. **scope='all' is a superset** of all other scopes.

**scope: 'question'**
- Read: `readQuestion({ questionId })`
- Edit: `editField()`, `applyPagePlan()`

**scope: 'welcome'**
- Read: `readWelcomeScreen()`
- Edit: `editField()`, `applyWelcomePlan()`

**scope: 'results'**
- Read: `readResultsConfig()` (future)
- Edit: Results-specific tools (future)

**scope: 'leads'**
- Read: `readLeadsConfig()` (future)
- Edit: Leads-specific tools (future)

**scope: 'all'** (superset of all scopes)
- Read: `readQuizOutline()` + all scoped read tools
- Edit: All granular edit tools + `prepareBulkEdit()`, `applyBulkEdit()`
- Rationale: LLM chooses appropriate tool based on change size (small = granular, large = bulk)

---

## HTTP Endpoint Changes

**File**: `packages/backend/convex/quizzes/editor/http.ts`

Update to receive context payload:

```typescript
const body = await request.json() as {
  messages: EditorUIMessage[];
  chatId: Id<'quizEditChats'>;
  context: EditorContextPayload; // NEW
};

// Get the latest user message
const lastUserMessage = body.messages[body.messages.length - 1];
if (!lastUserMessage || lastUserMessage.role !== 'user') {
  throw new Error('Last message must be from user');
}

// Check for universal context changes and prepend system message if needed
const { combinedMessage, newHashes } = await ctx.runMutation(
  internal.quizzes.editor.mutations.prependSystemMessageToUserMessage,
  {
    chatId: body.chatId,
    userContent: lastUserMessage.parts[0].text, // Assuming single text part
    context: body.context,
  }
);

// Replace last user message with combined message
const messagesWithContext = [
  ...body.messages.slice(0, -1),
  {
    ...lastUserMessage,
    parts: [{ type: 'text', text: combinedMessage }],
  },
];

// If context changed, commit the new hashes to the chat record
if (newHashes) {
  await ctx.runMutation(internal.quizzes.editor.mutations.updateChatHashes, {
    chatId: body.chatId,
    hashes: newHashes,
  });
}

// Select tools based on scope
const tools = selectToolsForScope(body.context.scope);

const responseStream = streamText({
  model: ai.defaultModel(),
  messages: convertToModelMessages(messagesWithContext),
  tools,
  // ...
});
```

---

## Bulk Edit Tool Design (scope='all' only)

### Problem Statement

When users request sweeping changes (e.g., "Change the purpose, delete all questions, and add 5 new ones"), granular tools require many sequential round-trips. We need a **bulk tool** that can apply multiple changes atomically.

### Two-Phase Commit Pattern

**Phase 1: Prepare (Preview)**
```typescript
prepareBulkEdit({
  purpose?: string;
  title?: string;
  questions?: Array<
    | { id: string }  // Shorthand: keep existing question as-is (no changes)
    | {               // Full spec: update existing (if id matches) or create new
        id?: string;
        type: 'single' | 'multi' | 'text' | 'number' | 'likert';
        prompt: string;
        options?: string[];
        hintText?: string;
        // ... full question spec
      }
  >;
  welcome?: {
    title?: string;
    subtitle?: string;
    ctaLabel?: string;
  };
})
```

**Returns:**
```json
{
  "status": "ready",
  "transactionId": "abc123",
  "preview": {
    "purpose": { "from": "...", "to": "..." },
    "questions": {
      "delete": ["q2", "q3"],
      "update": [{ "id": "q1", "fields": ["prompt"] }],
      "create": 2,
      "reorder": true
    }
  },
  "instruction": "Call applyBulkEdit({ transactionId: 'abc123' }) to apply."
}
```

**Phase 2: Apply (Commit)**
```typescript
applyBulkEdit({ transactionId: string })
```

Verifies transaction is still valid (draft unchanged since prepare), then applies all changes atomically.

**Returns:**
```json
{
  "status": "success",
  "applied": { /* summary of what changed */ }
}
```

Or if stale:
```json
{
  "status": "stale",
  "message": "Draft changed since prepare. Please review and retry.",
  "currentState": { /* latest draft */ }
}
```

### Declarative Semantics

The `questions` array is **declarative** (describes desired end state):

- **Keep unchanged**: `{ id: 'q1' }` (shorthand)
- **Update existing**: `{ id: 'q1', prompt: '...', options: [...] }` (full spec)
- **Create new**: `{ type: '...', prompt: '...' }` (no id or new id)
- **Delete**: Omit from array (existing question not listed = delete)
- **Reorder**: Array order = final display order

**Backend diffing logic:**
```typescript
const currentIds = new Set(currentQuestions.map(q => q.id));
const newIds = new Set(newQuestions.map(q => q.id).filter(Boolean));

const toDelete = [...currentIds].filter(id => !newIds.has(id));
const toCreate = newQuestions.filter(q => !q.id || !currentIds.has(q.id));
const toUpdate = newQuestions.filter(q => q.id && currentIds.has(q.id) && !isIdOnlyShorthand(q));
```

### Example: "Remove questions 2 and 3"

**LLM flow:**
1. Call `readQuizOutline()` → sees q1, q2, q3, q4, q5
2. Call `prepareBulkEdit({ questions: [{ id: 'q1' }, { id: 'q4' }, { id: 'q5' }] })`
3. Backend diffs → `{ delete: ['q2', 'q3'] }`
4. LLM sees preview, calls `applyBulkEdit({ transactionId: '...' })`

**Result:** Clean deletion, no ambiguity.

### UI Confirmation

When assistant calls `applyBulkEdit()`:
1. Show modal with preview from prepare step
2. "Apply [N] changes" button
3. "Cancel" button
4. On Apply: confirm to backend, execute transaction
5. Show undo toast for 10 seconds

### When to Use Bulk vs Granular

**System prompt guidance:**
```
For small changes (1-2 fields): Use editField() or applyPagePlan()
For sweeping changes (4+ questions, structure changes): Use prepareBulkEdit()
When in doubt: Start granular, escalate to bulk if needed
```

**LLM decision tree:**
- 1 field → `editField()`
- 1 question, multi-field → `applyPagePlan()`
- 2-3 questions, same change → Multiple granular calls
- 4+ questions OR add/remove/reorder → `prepareBulkEdit()`

---

## Test-Driven Development (TDD)

For deterministic, pure functions, we use **Red-Green-Refactor**:

1. **Red**: Write failing tests first
2. **Green**: Implement minimal code to pass
3. **Refactor**: Clean up while keeping tests green

### Functions to Test First (Pure/Deterministic)

- `buildContext()` - Pure function mapping UI state → context payload
- `computeHash()` - Deterministic hashing for context invalidation
- `findLastToolCallForTarget()` - Search message history for tool calls
- `getQuestionHash()` - Hash serialized question for staleness detection
- `handleContextInvalidation()` - Compare hashes and detect changes
- `diffQuestionsArray()` - Compute create/update/delete/reorder from questions arrays
- `checkTransactionStaleness()` - Compare transaction draft hash vs current draft hash
- `selectToolsForScope()` - Map scope to tool set

### Test Files

- `apps/web/src/feature/quizzes/editor/lib/build-context.test.ts`
- `packages/backend/convex/quizzes/editor/lib.test.ts` (for hash/staleness helpers)

**Note: Critical Importance in TDD**: Run `pnpm test` and see failing test output. You MUST run the `pnpm test` in the terminal and output your number of failing tests, and count them manually. Failure to do so will count as the task being incomplete, requiring a reattempt.

---

## Definition of Done

- [x] 1. Define `EditorContextPayload` type in backend and export to frontend
  - [x] 1.1 Create discriminated union in `types.ts`
  - [x] 1.2 Export in `convex/types.ts`
- [x] 2. Create `buildContext()` utility in frontend (DONE - needs tests)
  - [x] 2.1 Write failing tests for all scope combinations (RED)
    - [x] Run `pnpm test [filename]` and visually confirm that the red tests are failing. Count the number of failing and passing tests and verbally confirm in the chat this is what you expected to see, or not.
  - [x] 2.2 Verify implementation passes tests (GREEN)
  - [x] 2.3 Refactor if needed while keeping tests green
- [x] 3. Add hash tracking fields to `quizEditChats` schema
- [x] 4. Update `workbench-chat.tsx` to pass context in message body
- [x] 5. Implement `prependSystemMessageToUserMessage()` to detect and embed context updates (TDD)
  - [x] 5.1 Write failing tests for hash comparison logic (RED)
    - [x] Run `pnpm test [filename]` and visually confirm that the red tests are failing. Count the number of failing and passing tests and verbally confirm in the chat this is what you expected to see, or not.
  - [x] 5.2 Implement hash comparison and diff detection (GREEN)
  - [x] 5.3 Test context message embedding (returns `{ combinedMessage, newHashes? }`)
  - [x] 6. Create quiz queries and read tools:
    - [x] 6.1 create getQuizOutline() convex query
    - [x] 6.2 create getQuestion({ questionId }) convex query
    - [x] 6.3 create getWelcomeScreen() convex query
    - [x] 6.4 create getResultsConfig() convex query
    - [x] 6.5 create getLeadsConfig() convex query
    - [x] 6.6 create getDesignConfig() convex query
    - [x] 6.7 `readQuizOutline()`
    - [x] 6.8 `readQuestion({ questionId })`
    - [x] 6.9 `readWelcomeScreen()`
    - [x] 6.10 `readResultsConfig()` (stub for future)
    - [x] 6.11 `readLeadsConfig()` (stub for future)
    - [x] 6.12 `readDesignConfig()` (stub for future)
- [ ] 7. Create edit tools with staleness detection:
  - [ ] 7.1 `editField({ target, newValue })` (granular)
  - [ ] 7.2 `applyPagePlan({ questionId, changes })` (granular)
  - [ ] 7.3 `applyWelcomePlan({ changes })` (granular)
  - [ ] 7.4 `prepareBulkEdit({ purpose?, title?, questions?, welcome? })` (bulk, scope='all' only)
    - [ ] 7.4.1 Implement diffing logic (TDD)
      - [ ] 7.4.1a Write failing tests for diffing (RED): create, update, delete, reorder cases
        - [ ] Run `pnpm test [filename]` and visually confirm that the red tests are failing. Count the number of failing and passing tests and verbally confirm in the chat this is what you expected to see, or not.
      - [ ] 7.4.1b Implement diffing logic (GREEN)
    - [ ] 7.4.2 Generate preview object
    - [ ] 7.4.3 Store transaction state with transactionId
  - [ ] 7.5 `applyBulkEdit({ transactionId })` (bulk, scope='all' only)
    - [ ] 7.5.1 Verify transaction exists and is valid
    - [ ] 7.5.2 Check draft hasn't changed since prepare (staleness, TDD)
      - [ ] 7.5.2a Write failing tests for staleness detection (RED)
        - [ ] Run `pnpm test [filename]` and visually confirm that the red tests are failing. Count the number of failing and passing tests and verbally confirm in the chat this is what you expected to see, or not.
      - [ ] 7.5.2b Implement draft hash comparison (GREEN)
    - [ ] 7.5.3 Apply all changes atomically via store actions
- [ ] 8. Implement hash and staleness helpers (TDD)
  - [x] 8.1 Write failing tests for `computeHash()` (RED)
    - [x] Run `pnpm test [filename]` and visually confirm that the red tests are failing. Count the number of failing and passing tests and verbally confirm in the chat this is what you expected to see, or not.
  - [x] 8.2 Implement `computeHash()` (GREEN)
  - [ ] 8.3 Write failing tests for `getQuestionHash()` (RED)
    - [ ] Run `pnpm test [filename]` and visually confirm that the red tests are failing. Count the number of failing and passing tests and verbally confirm in the chat this is what you expected to see, or not.
  - [ ] 8.4 Implement `getQuestionHash()` (GREEN)
  - [ ] 8.5 Write failing tests for `findLastToolCallForTarget()` (RED)
    - [ ] Run `pnpm test [filename]` and visually confirm that the red tests are failing. Count the number of failing and passing tests and verbally confirm in the chat this is what you expected to see, or not.
  - [ ] 8.6 Implement `findLastToolCallForTarget()` (GREEN)
- [ ] 9. Create `selectToolsForScope()` helper
  - [ ] 9.1 Map each scope to its tool set (scope='all' includes all tools)
  - [ ] 9.2 Write tests for tool selection logic
- [ ] 10. Update HTTP endpoint to:
  - [ ] 10.1 Accept `context` in request body
  - [ ] 10.2 Call `prependSystemMessageToUserMessage()` and get `{ combinedMessage, newHashes? }`
  - [ ] 10.3 Replace last user message with `combinedMessage`
  - [ ] 10.4 If `newHashes` present, commit them via `updateChatHashes()` mutation (new helper to create)
    - Create an internal mutation that accepts a chat ID and hash object (businessSummary, quizPurpose, questionsOutline)
    - Patches the chat record to update lastBusinessSummaryHash, lastQuizPurposeHash, and lastQuestionsOutlineHash fields
    - This separates the read-only context checking from the database write operation
  - [ ] 10.5 Select appropriate tools via `selectToolsForScope(context.scope)`
  - [ ] 10.6 Pass tools and updated messages to `streamText()`
- [ ] 11. Create system prompts for scope-based editing
  - [ ] 11.1 Base system prompt (universal context, tool usage guidance)
  - [ ] 11.2 Scope-specific instructions (when to use granular vs bulk)
  - [ ] 11.3 Tool decision tree ("1 field → editField, 4+ questions → prepareBulkEdit")
- [ ] 12. Test staleness detection:
  - [ ] 12.1 Edit question outside chat, then ask assistant to edit it
  - [ ] 12.2 Verify tool returns `stale_data` status
  - [ ] 12.3 Verify LLM sees fresh context and retries
- [ ] 13. Test context invalidation:
  - [ ] 13.1 Add new question, verify outline updates in chat
  - [ ] 13.2 Edit quiz purpose, verify purpose updates in chat
  - [ ] 13.3 Verify only changed context is re-sent (not all three)
- [ ] 14. UI refinements:
  - [ ] 14.1 Render tool calls in chat conversation
  - [ ] 14.2 Show "Reading question 2..." states
  - [ ] 14.3 Show "Applying changes..." states
  - [ ] 14.4 Bulk edit confirmation modal (show preview, Apply/Cancel buttons)
  - [ ] 14.5 Undo toast after bulk edits (10-second window)
- [ ] 15. Store transaction state for bulk edits
  - [ ] 15.1 Add `bulkEditTransactions` table to schema (transactionId, chatId, payload, createdAt)
  - [ ] 15.2 Create mutation to store transaction after prepare (with tests)
  - [ ] 15.3 Create mutation to retrieve and delete transaction after apply (with tests)
  - [ ] 15.4 Add TTL/cleanup for stale transactions (>1 hour old, with tests)

---

---

## How It All Comes Together

### Request Flow

1. **User sends message** in workbench
2. **Frontend calls `buildContext()`** → produces `EditorContextPayload`
3. **Frontend sends** `{ messages, chatId, context }` to HTTP endpoint
4. **Backend checks universal context and prepends if needed**:
   - Call `prependSystemMessageToUserMessage(ctx, chatId, userContent, context)`
   - Returns `{ combinedMessage, newHashes? }`
   - If context changed, `combinedMessage` contains user message with embedded system update
   - If no changes, `combinedMessage` is the original user message unchanged
   - `newHashes` present only when changes detected (used for subsequent commits)
5. **Backend selects tools** via `selectToolsForScope(context.scope)`
6. **Backend streams response** with tools enabled
7. **If LLM calls tool**:
   - Read tools: Fetch and return current state
   - Edit tools: Check staleness, apply or return `stale_data`
   - Bulk tools: Prepare preview or apply transaction atomically
8. **Frontend renders** tool calls and results in chat
9. **If bulk edit**, show confirmation modal before applying

### Context Management Strategy

**Universal context (system prompt, rarely changes):**
- Business summary (~200 tokens)
- Quiz purpose (~50 tokens)
- Questions outline (~200 tokens)
- Tracked with separate hashes (granular invalidation)
- Re-sent only when changed

**On-demand context (tools, only when needed):**
- Question details (via `readQuestion`)
- Welcome screen (via `readWelcomeScreen`)
- Full quiz state (via `readQuizOutline` + multiple `readQuestion` calls)

**Staleness protection:**
- Edit tools check if target changed since last read
- Return `stale_data` status with fresh context if stale
- Forces LLM to review before retrying

### Scope-Based Behavior

| Scope | Context Passed | Tools Available | Use Case |
|-------|----------------|-----------------|----------|
| `question` | Selected question ID | `readQuestion`, `editField`, `applyPagePlan` | "Make question 3 friendlier" |
| `welcome` | Welcome flag | `readWelcomeScreen`, `editField`, `applyWelcomePlan` | "Change welcome title" |
| `results` | Results flag | `readResultsConfig` (future) | "Adjust results logic" |
| `leads` | Leads flag | `readLeadsConfig` (future) | "Add phone field to form" |
| `all` | Nothing (uses tools) | All tools + `prepareBulkEdit`, `applyBulkEdit` | "Redesign entire quiz" |

### Example: Bulk Edit Flow

**User (scope='all'):** "Change this to a productivity quiz with 4 new questions"

**Turn 1:**
- LLM calls `readQuizOutline()` → sees current questions
- LLM calls `prepareBulkEdit({ purpose: '...', questions: [4 new questions] })`
- Backend diffs → `{ delete: [all current], create: 4, updatePurpose: true }`
- Returns `{ status: 'ready', transactionId: 'abc', preview: {...} }`

**Turn 2:**
- LLM sees preview, calls `applyBulkEdit({ transactionId: 'abc' })`
- Backend verifies draft unchanged, applies atomically
- Returns `{ status: 'success' }`

**UI:**
- Shows confirmation modal: "Apply 5 changes?"
- User confirms → backend applies
- Shows undo toast for 10 seconds

---

## Future Enhancements

- Support design theme editing once design system is AI-editable
- Add `readAllQuestions()` for entire-scope deep dives (if token cost acceptable)
- Implement token-based rate limiting (track per chat or per user)
- Add full undo/redo stack for entire conversation (not just last change)
- Explore transaction chaining: "Prepare A, prepare B, apply both atomically"
