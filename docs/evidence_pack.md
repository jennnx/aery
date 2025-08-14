# Evidence Pack (EP) — v3.1 (finalized)

## Purpose

A compact, human-readable research dossier the **researcher** produces for a given context. It gives strong, specific evidence and examples without prescribing the final quiz. The **thinker** will later consume it (out of scope here).

---

## File shape

- **Front matter:** tiny, structured.
- **Body:** Markdown sections in plain English with lightweight anchor IDs the UI (and thinker) can reference.

We’ll store one EP per `(Vertical × Business model)`

---

## Front matter (required)

Plain text values; single line each.

- **Vertical:** e.g., `Beauty / Skincare`
- **Business model:** e.g., `DTC E-commerce`
- **CompiledAt:** YYYY-MM-DD

> Front matter will be injected verbatim into prompts/UI.

---

## Body sections (Markdown)

### 1) Quick take (≤ 200 words)

A concise, opinionated summary of what **tends to work and why** in this context. At the end, include the caveat:

> “Best available research; may not fit every business.”

---

### 2) Top quiz patterns (aim for 3; allow 1–7)

A series of **mini-briefs**. Do not force a fixed count—the researcher uses judgment.

Each mini-brief uses a _light_ structure and local ID:

- **PAT-NN — Name** (Example: `PAT-01 — Night Routine Finder`)
- **Why it often works:** 2–4 bullets, niche-specific.
- **When it fits / When it fails:** plain English signals (no hard rules).
- **Shape notes:** target question count, answer format mix, tone (in prose).
- **Example Questions:** 3-5 example questions that might be used in this pattern..
- **Refs:** inline anchors like `[C-03, C-07; COMP-12]`.

---

### 3) Competitor snapshots (3–7; 80–120 words each)

Short paragraphs the model can reason over. Each gets a stable local ID.

Format:

- **COMP-NN — Brand — “Quiz Title”** (Example: `COMP-01 — Ulta Beauty — “Find your perfect shade”`)
  Hook; rough Q count; notable answer formats; notable **question primitives**;
  public outcome(s) if available;
  **1–2 lines on why it likely works.**

_(URLs allowed in parentheses; keep them short and only when useful.)_

---

### 4) Claims & stats (8–12 bullets; ≤25 words each)

Atomized facts we can cite. Each item includes recency and confidence in plain English.

- **C-NN** short statement _(source, year, confidence)_

Examples:

- **C-03** 7–10 question match quizzes complete best in DTC bedding _(platform report, 2024, medium)_
- **C-07** Image answers lift clicks in consumer quizzes _(vendor aggregate, 2023, medium)_

---

### 5) Question primitives (4–8 bullets)

List core building blocks commonly used in this ICP. **One line each.**
No options, no “image recommended” flags—keep it high-signal.

Example bullets:

- Skin type
- Primary concern
- Budget tier
- Routine effort
- Sensitivity flag

---

### 6) Audience language & hooks (6–10 bullets)

Vernacular phrases, do/don’t wording notes, and a few proven hooks/titles from the space.

Example bullets:

- “gentle,” “fragrance-free,” “routine,” “glow”
- Hooks: “Build your 3-step routine,” “What does your skin actually need?”

---

### (Optional) Edge adaptations (only if truly non-obvious)

One-liners for special cases that **aren’t** obvious (e.g., “Single-SKU luxury: consider ‘values/persona’ angle over match-product.”). Omit if you have nothing genuinely insightful.

---

## Anchor ID conventions

Local to each EP; simple and human:

- **Patterns:** `PAT-01…PAT-99`
- **Competitors:** `COMP-01…COMP-99`
- **Claims:** `C-01…C-99`

These IDs are referenced inline in the text (e.g., `Refs: [C-03; COMP-12]`) so downstream systems can surface “receipts.”

---

## Editorial standards

- **Tone:** neutral, evidence-first. No vendor hype.
- **Specificity:** prefer concrete phrases over abstract generalities.
- **Brevity:** remove fluff; use bullets liberally.
- **No prescriptions:** never say “must.” Frame as “often works,” “tends to fail when…”
- **Dates & confidence:** include year and a **confidence** tag _(low / medium / high)_ for any metric/claim.
- **No guardrail policy prose here:** we’ll handle compliance elsewhere later.

---

## Size & hygiene targets (to keep it pass-all)

- Total EP: **≤ \~4.5k tokens**
- Patterns: **\~120–180 words** each
- Competitors: **80–120 words** each (5–10 items)
- Claims: **8–12 items**, **≤25 words** **each**

---

## Minimal skeleton (copy/paste starter)

```
Vertical: <…>
Business model: <…>
Funnel goal: <…>
CompiledAt: <YYYY-MM-DDThh:mm:ssZ>
Region: <…|omit>

## Quick take
<≤150 words. Include “may not fit every business.”>

## Top quiz patterns
### PAT-01 — <Pattern name> (taxonomy)
**Why it often works**
- …
- …
**When it fits / When it fails**
- Fits: …
- Fails: …
**Shape notes**
- Aim <X–Y> questions; <format mix>; tone <…>.
**Refs** [C-.., C-..; COMP-..]

### PAT-02 — …

## Competitor snapshots
**COMP-01 — Brand — "Quiz Title" (taxonomy)**
Hook: …
~Q count; formats; notable primitives; lead timing.
Reported: <metric> (<source, year, confidence>).
Why it likely works: …

**COMP-02 — …**

## Claims & stats
**C-01** <≤25 words> *(source, year, confidence)*
**C-02** …

## Question primitives
- …
- …

## Audience language & hooks
- …
- …

## Edge adaptations (optional)
- …
```
