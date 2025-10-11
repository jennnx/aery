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

1. [ ] **Hash tracking infrastructure**: Add hash registry to chat schema, implement hash computation and storage
2. [ ] **Read tools implementation**: Create all read tools with hash storage
3. [ ] **Write tool schema and validation**: Define tool schema, implement freshness validation and conflict detection
4. [ ] **Proposal processing logic**: Build edit application engine (merge, delete, insert, reorder)
5. [ ] **Server-side ID generation**: Implement placeholder detection and secure ID replacement for questions and options
6. [ ] **Eager context injection**: Build system to detect and inject high-level context changes between messages
7. [ ] **Frontend proposal UI**: Create diff preview and apply/reject interface
8. [ ] **LLM system prompt**: Write comprehensive tool usage instructions for the assistant

---

### DoD #1: Hash Tracking Infrastructure

Subtasks for implementing hash tracking system:

- [ ] Add `contextHashes` field to `quizEditChats` table schema with all required hash keys
- [ ] Create hash computation utility function (uses existing `computeHash` from lib.ts)
- [ ] Create mutation to update individual hash entries in the registry
- [ ] Create mutation to clear/invalidate specific hashes when quiz data changes
- [ ] Create query to retrieve hash registry for a given chat
- [ ] Add hash storage logic to existing system prompt injection flow
