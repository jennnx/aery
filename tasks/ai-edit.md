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

## Architecture: Single Declarative Write Tool

### Core Philosophy

The LLM editing system uses **one write tool with no scope parameter**. The tool accepts a declarative description of the desired final state. Only changed sections need to be specified—everything else is implicitly preserved.

**Key Principles:**
- **Minimize LLM decision surface**: One tool, one pattern, no ambiguity
- **Declarative over imperative**: Describe desired end state, not operations
- **Implicit preservation**: Unchanged data is automatically kept
- **Token efficiency**: Only send what changes

### The Single Write Tool: `proposeQuizEdit`

The LLM provides a partial quiz structure containing only the changes it wants to make. The tool accepts three optional top-level keys that mirror the quiz draft structure:

- **Q**: Question array changes (updates, deletes, inserts, reorders)
- **C**: Config changes (welcome screen, theme, lead collection, etc.)
- **results**: Results configuration changes

All three are optional. At least one must be provided.

### How Changes Work

**For Questions (Q array):**
- Questions are identified by their `id` field
- LLM includes only questions that need changes
- Four types of changes are expressed through special markers:
  1. **Delete**: Include question ID + `_delete: true` marker
  2. **Update**: Include question ID + fields to change (all other fields preserved)
  3. **Reorder**: Include question ID + `_newIndex` marker (can combine with field updates)
  4. **Insert**: Include new question with placeholder ID + `_insertAfter` marker (values: existing question ID, placeholder ID from earlier in array, `"start"`, or `"end"`)

**Processing Order (DURI):**
Operations are always processed in this specific order, regardless of their position in the array:
1. **Delete** - Remove questions first (prevents invalid references)
2. **Update** - Apply field changes to existing questions (doesn't affect positioning)
3. **Reorder** - Rearrange remaining questions (establishes final ordering)
4. **Insert** - Add new questions at specified positions (after final ordering is clear)

This order ensures `_insertAfter` references work on the reordered state, and prevents operations like "insert after deleted question."

**For Config (C) and Results:**
- Deep merge behavior: only changed fields need to be specified
- Nested objects are merged, not replaced
- Example: Changing just welcome title doesn't require sending entire welcome config

### Placeholder IDs and Server-Side Generation

The LLM uses human-readable placeholder IDs (like `"q_new_budget"` or `"opt_1"`) for new questions and options. The server:
1. Generates cryptographically secure IDs for all placeholders
2. Builds a mapping of placeholder → real ID
3. Replaces all references throughout the proposal (including `_insertAfter` chains)

This applies to:
- New questions
- New options in new questions
- New options in existing questions (when options array is modified)

### Multiple Insertions Pattern

When adding multiple questions, LLM chains them using `_insertAfter`:
- First question: `_insertAfter: "end"` (or existing question ID)
- Second question: `_insertAfter: "q_new_first"` (references placeholder from earlier in array)
- Third question: `_insertAfter: "q_new_second"` (continues chain)

Sequential processing ensures later questions can reference earlier placeholders.

### Hash-Based Freshness Tracking

Each chat maintains a context hash registry tracking what the LLM has read. Before accepting a write, the system validates:
- If editing questions → requires valid hash from `readQuestions()` or `readQuestion()`
- If editing welcome screen → requires valid hash from `readWelcomeScreen()`
- If editing results → requires valid hash from `readResults()`
- Hash mismatches reject the edit with instructions to re-read

Hashes are computed and stored when read tools execute. They automatically invalidate when the underlying data changes.

### Read Tools (On-Demand Context Fetching)

The LLM fetches context only when needed using these tools:
- `readQuestions()` - Most common, returns all questions
- `readQuestion(id)` - Single question (more efficient for targeted edits)
- `readWelcomeScreen()` - Welcome configuration
- `readResults()` - Results configuration
- `readTheme()` - Theme configuration
- `readLeadConfig()` - Lead collection configuration
- `readEntireQuiz()` - Full payload (use sparingly, high token cost)

Each tool updates the hash registry upon execution.

### Eager System Prompt Updates

Certain high-level context (business summary, quiz title/purpose, question count) is **eagerly injected** into user messages when changes are detected. This happens automatically between LLM responses—no read tool call needed.

### Validation and Error Handling

The system validates:
- **Freshness**: Hash matches current state
- **No conflicting operations**: Can't delete and update same question
- **No invalid references**: Can't insert after deleted questions
- **No forward references**: Placeholder IDs in `_insertAfter` must appear earlier in array
- **Schema compliance**: Final structure must satisfy quiz draft schema
- **Option ID handling**: Server regenerates IDs for new options in both new and existing questions

Errors guide the LLM to fix issues (e.g., "Stale data, call readQuestions() first").

---

## Definition of Done

High-level implementation checklist:

1. [x] **Hash tracking infrastructure**: Add hash registry to chat schema, implement hash computation and storage
2. [x] **Read tools implementation**: Create all read tools with hash storage
3. [x] **Write tool schema and validation**: Define tool schema, implement freshness validation and conflict detection
4. [x] **Proposal processing logic**: Build edit application engine (merge, delete, insert, reorder)
5. [x] **Server-side ID generation**: Implement placeholder detection and secure ID replacement for questions and options
6. [x] **Eager context injection**: Build system to detect and inject high-level context changes between messages
7. [ ] **Frontend proposal UI**: Create diff preview and apply/reject interface
8. [ ] **LLM system prompt**: Write comprehensive tool usage instructions for the assistant

---

### DoD #1: Hash Tracking Infrastructure ✅ COMPLETE

**Implementation Summary:**
- Added `contextHashes` field to `quizEditChats` schema in `packages/backend/convex/schema.ts`
- Field structure supports all hash types: `businessSummary`, `quizSummary`, `entireQuiz`, `questions`, `questionById`, `welcomeScreen`, `results`, `theme`, `leadConfig`
- Created three internal mutations in `packages/backend/convex/quizzes/editor/mutations.ts`:
  - `updateContextHash`: Update top-level hash entries (questions, welcomeScreen, results, theme, leadConfig, entireQuiz)
  - `updateQuestionHash`: Update per-question hashes in `questionById` registry
  - `clearContextHashes`: Clear all or specific hash entries
- Uses existing `computeHash()` function from `lib.ts` for SHA-256 hash computation
- Created `getChat` internal query in `queries.ts` to retrieve chat with contextHashes
- All mutations tested with comprehensive test suite in `mutations.test.ts`

**Files Modified:**
- `packages/backend/convex/schema.ts` - Added contextHashes field
- `packages/backend/convex/quizzes/editor/mutations.ts` - Added 3 hash mutations
- `packages/backend/convex/quizzes/editor/queries.ts` - Added getChat query

---

### DoD #2: Read Tools Implementation ✅ COMPLETE

**Implementation Summary:**
- Created 7 read tools as internal mutations in `packages/backend/convex/quizzes/editor/read_tools.ts`:
  - `readQuestions()` - Returns all questions, stores hash in `questions` key
  - `readQuestion(id)` - Returns single question, stores hash in `questionById[id]` registry
  - `readWelcomeScreen()` - Returns welcome config, stores hash in `welcomeScreen` key
  - `readResults()` - Returns results config, stores hash in `results` key
  - `readTheme()` - Returns theme config, stores hash in `theme` key
  - `readLeadConfig()` - Returns lead collection config, stores hash in `leadConfig` key
  - `readEntireQuiz()` - Returns complete payload, stores hash in `entireQuiz` key (token-expensive)
- Each tool:
  - Fetches data directly from `quizDrafts` table via `ctx.db`
  - Computes SHA-256 hash of JSON-stringified data
  - Updates chat's contextHashes registry via `ctx.db.patch`
  - Returns both data and computed hash
- All tools are internal mutations (no auth - caller must validate)
- Comprehensive test suite in `read_tools.test.ts` with 7 tests covering all tools

**Files Created:**
- `packages/backend/convex/quizzes/editor/read_tools.ts` - Read tools implementation
- `packages/backend/convex/quizzes/editor/read_tools.test.ts` - Test suite (7 tests, all passing)

**Files Modified:**
- `packages/backend/convex/quizzes/editor/queries.ts` - Added `getDraft` internal query

---

### DoD #3: Write Tool Schema and Validation ✅ COMPLETE

**Implementation Summary:**
- Created type definitions in `packages/backend/convex/quizzes/editor/write_tool_types.ts`:
  - Question operation validators: `questionUpdateValidator`, `questionDeleteValidator`, `questionReorderValidator`, `questionInsertValidator`
  - Union type `questionOperationValidator` combining all operation types
  - Full proposal schema `quizEditProposalValidator` with optional Q, C, and results
  - Arguments schema `proposeQuizEditArgsValidator` including freshness hashes
  - TypeScript type `ParsedQuestionOperations` for classified operations
- Implemented `proposeQuizEdit` internal mutation in `packages/backend/convex/quizzes/editor/write_tool.ts`:
  - Validates at least one section (Q, C, or results) is being edited
  - Implements `validateFreshness()` function that checks provided hashes against:
    - Stored hashes in chat's contextHashes registry
    - Current data hashes computed from draft payload
  - Returns descriptive error messages guiding LLM to re-read data if stale
  - Validates freshness separately for questions, config, and results sections
- Conflict detection validates no duplicate or conflicting operations

**Files Created:**
- `packages/backend/convex/quizzes/editor/write_tool_types.ts` - Type definitions
- `packages/backend/convex/quizzes/editor/write_tool.ts` - Write tool implementation (partial - see DoD #4)

---

### DoD #4: Proposal Processing Logic ✅ COMPLETE

**Implementation Summary:**
- Implemented DURI processing in `processQuestionOperations()` function:
  1. **Delete**: Removes questions by filtering out IDs
  2. **Update**: Applies field changes via Object.assign, preserving other fields
  3. **Reorder**: Moves questions to specified indices, can combine with field updates
  4. **Insert**: Adds new questions at calculated positions based on `_insertAfter`
- Operations classified via `classifyQuestionOperations()`:
  - Examines special markers: `_delete`, `_insertAfter`, `_newIndex`
  - Separates operations into `deletes`, `updates`, `reorders`, `inserts` arrays
  - Remaining operations without markers are treated as updates
- Conflict validation via `validateNoConflicts()`:
  - Prevents duplicate operations on same question
  - Prevents conflicting operations (e.g., delete + update same question)
  - Returns descriptive error messages
- Deep merge implementation for C and results sections:
  - `deepMerge()` function recursively merges nested objects
  - Arrays are replaced, not merged
  - Preserves unchanged fields automatically
- Hash invalidation after successful edit:
  - Clears relevant hashes based on which sections were edited
  - Editing Q clears: questions, questionById, entireQuiz
  - Editing C clears: welcomeScreen, theme, leadConfig, entireQuiz
  - Editing results clears: results, entireQuiz

**Test Coverage:**
- Comprehensive test suite in `write_tool.test.ts` with 7 tests:
  - Freshness validation (reject stale, accept fresh)
  - Operation classification (delete, update, insert, reorder)
  - DURI processing order verification
- All tests passing

---

### DoD #5: Server-Side ID Generation ✅ COMPLETE

**Implementation Summary:**
- Implemented in insert processing step of `processQuestionOperations()`:
  - `generateSecureId()`: Uses `crypto.getRandomValues()` to generate 32-char hex IDs
  - `isPlaceholderId()`: Detects placeholder IDs (non-hex patterns like "q_new_budget")
  - Builds `placeholderMap` tracking placeholder → real ID mappings
- ID replacement process:
  1. For each insert operation:
     - Generate secure ID for question's placeholder
     - Store mapping in placeholderMap
     - Replace question's ID with real ID
     - Scan question's options array
     - Replace any placeholder option IDs with new secure IDs
  2. Resolve `_insertAfter` references:
     - Check placeholderMap for translated IDs
     - Fall back to original ID if not in map (existing question reference)
     - Calculate insertion index based on resolved reference
- Supports chained insertions:
  - First insert: `_insertAfter: "end"` or existing question ID
  - Second insert: `_insertAfter: "q_new_first"` (references earlier placeholder)
  - Third insert: `_insertAfter: "q_new_second"` (continues chain)
- Sequential processing ensures placeholders are resolved before being referenced

**Test Coverage:**
- Insert operation test verifies:
  - New question is inserted at correct position
  - Placeholder ID is replaced with cryptographically secure ID (not the placeholder)
  - Final ID doesn't match the original placeholder

---

### DoD #6: Eager Context Injection ✅ COMPLETE

**Implementation Summary:**
- Integrated into `packages/backend/convex/quizzes/editor/http.ts`:
  - Fetches chat via `getChat` internal query to get quizId
  - Fetches quiz via new `getQuizForContext` internal query to get businessProfileId
  - Calls `prepareUserMessageWithUniversalContext` internal query (from DoD #1) with:
    - chatId, quizId, businessProfileId, userMessage content
  - Receives modified message with injected context (if any changed)
  - Replaces user message in messages array with injected version
  - Sends modified messages to LLM via `streamText`
  - Saves original (non-injected) user message to database
- Created `getQuizForContext` internal query in `queries.ts`:
  - Returns quiz._id, businessProfileId, title, purpose
  - No auth (caller must validate)
- `prepareUserMessageWithUniversalContext` (implemented in previous session):
  - Compares current businessSummary hash to stored hash
  - Compares current quizSummary hash to stored hash
  - Injects changed contexts with `<business_summary>` or `<quiz_summary>` tags
  - Uses `createUserMsgStringWithSystemPrompt` to wrap injected content
  - Returns modified message and array of injected data with new hashes
  - Stores new hashes in chat's contextHashes registry

**Files Modified:**
- `packages/backend/convex/quizzes/editor/http.ts` - Integrated context injection
- `packages/backend/convex/quizzes/editor/queries.ts` - Added `getQuizForContext` query
- `packages/backend/convex/quizzes/editor/context_injection.ts` - Already implemented (from previous session)

**Test Coverage:**
- Context injection tests in `context_injection.test.ts`:
  - Inject both contexts when no hashes exist
  - Don't inject when hashes match (no changes)
  - Inject only businessSummary when it changed
  - Inject only quizSummary when it changed
  - Compute correct hashes in injectedData
- All tests passing

---

### DoD #7: Frontend Proposal UI ⏳ TODO

**Remaining Work:**
- Create diff preview component for showing proposed changes
- Implement Apply/Reject interface
- Handle proposal submission to backend
- Show loading states during proposal processing
- Display error messages from validation failures
- Integration with Field Chip, Question-Header Chip, and Workbench Panel

---

### DoD #8: LLM System Prompt ⏳ TODO

**Remaining Work:**
- Write comprehensive instructions for using read tools
- Document write tool usage patterns
- Explain DURI operation order
- Provide examples of common edit patterns
- Document error handling and recovery
- Integration with AI SDK tool definitions
