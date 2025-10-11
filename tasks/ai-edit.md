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

The workbench UI is fully implemented with chat interface and streaming responses. However, the assistant currently has **no tools** to actually edit the quiz—it can only chat.

### What's Missing

1. **No tools for the assistant**: The LLM can stream responses but cannot read quiz state or make edits
2. **Context management problem**: We need fresh context without bloating every message with thousands of tokens

### Architecture Decision: Tool-Based On-Demand Context

We're implementing a **tool-based approach** where the LLM fetches context on-demand:

- **No context injection**: Context is too large (>2000 tokens for 10 questions) to inject eagerly
- **Read tools for fetching context**: LLM calls tools to get specific quiz details as needed
- **Edit tools + bulk edit tools**: For both small changes and large-scale restructuring
- **No hash tracking**: Tools always fetch fresh data from database

---

# Entire Quiz System (Tool-Based Context)

## Overview

Context is too large (>2000 tokens for 10 questions) to inject eagerly. Instead, we provide read tools for the LLM to fetch context on-demand.

### Key Features

- **No context injection**: No question/welcome details injected into prompts
- **Read tools available**: LLM calls tools to fetch specific context
- **Bulk edit tools**: Two-phase commit pattern for large-scale changes
- **No hash tracking**: Tools always fetch fresh data from database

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

Edit tools that work with fresh data from the database (no caching).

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
