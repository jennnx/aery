# Summary / Context

This v1 focuses on two AI edit entry points and a simple chat workbench:

- **Field Chip (one‑shot popover):** Inline, targeted edits for specific inputs or special choice rows. No conversation—generate → review → apply/reject. Uses shadcn `InputGroup` for inset chip and review styling.
- **Question‑Header Chip (one‑shot for whole question):** Same popover pattern, scoped to the entire question.
- **Workbench Panel (right drawer):** A basic, right‑side chat for broader edits with a top‑bar wand toggle, simple history, and a scope chooser (Current question / Whole file). Token‑aware generate button.

---

# Definition of Done (checklist)

**1. Field Chip**

- [ ] 1.1 Chip appears on hover/focus for target inputs and special choice rows.
- [ ] 1.2 Inset placement (right, 8px); inputs have 36–40px right padding; 28–32px hit target.
- [ ] 1.3 Popover opens with title `Editing {field}`; contains single prompt input + **`0 [wand]`** button.
- [ ] 1.4 Generate → Review mode with field highlight; **Apply** updates, **Reject** discards; Undo toast on Apply.
- [ ] 1.5 Animations and shortcuts: open (140–180ms), close (100–120ms), **⌘J**, **Esc**, Enter.
- [ ] 1.6 A11y labels present; outside click and × close.

**2. Question-Header Chip**

- [ ] 2.1 Chip in question header, right-aligned with controls.
- [ ] 2.2 Popover mirrors Field Chip but token shows **`1 [wand]`**; applies to entire question.
- [ ] 2.3 Same transitions/shortcuts.

**3. Workbench Panel**

- [x] 3.1 Wand button next to profile toggles drawer; active state while open; **⌘/** works.
- [x] 3.2 Drawer opens right, 420–480px; open/close animations as specified; no scrim.
- [x] 3.3 Header: title, small **+** (new chat), rewind (history popover).
- [x] 3.4 Context chooser: **Current context** (default) / **Whole file**
  - Logic Explained: There are four tab modes: Build, Design, Results, and Leads. "Welcome" should be treated as a substate of "Build".
  - When mode is Build or Design, the context chooser should show between "Current Question" "Entire Quiz". (When in welcome, it shuold show "Welcome Screen" and "Entire Quiz")
  - When mode is Results, the context chooser should show between "Results" and "Entire Quiz"
  - When mode is Leads, the context chooser should show between "Leads" and "Entire Quiz"
- [ ] 3.5 Basic chat thread; tool output renders inline (read-only).
- [ ] 3.6 Input send with tokenized button: **`1 [wand]`** for context scope, **`3 [wand]`** for whole file.
- [ ] 3.7 Esc closes (confirm if draft present). A11y labels set.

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
