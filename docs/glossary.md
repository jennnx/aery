# Glossary (v0)

This glossary defines the core concepts we use across the editor, backend, and runtime.

---

## Q — Question Set

The ordered list of all quiz steps: `Q = {q₁, q₂, …, qₙ}`.  
Each `qᵢ` includes the **prompt**, optional `hintText`, **answer model** (single | multi | likert | shortText), **options** (for select types), `required: boolean`, and a **required** type-specific `validation` object.

## A — Answers (per respondent)

The ordered list of a single respondent’s answers: `A = {a₁, a₂, …, aₙ}`, aligned to `Q`.  
Each `aᵢ` matches the type of `qᵢ` (option id / id[] / number / string / `null` if optional & skipped).

## L — Logic Layer

All rules and prompts used to turn answers into a result. Includes:

- **Scoring** (majority | points) + tie-break policy
- **Eligibility** rules:
  - **Programmatic ops** (`=`, `!=`, `>`, `>=`, `<`, `<=`, `in`, `contains`) for deterministic checks (e.g., age)
  - **AI evaluation** for short-text questions (e.g., "describe your situation") — returns `eligible`, `ineligible` (with a user-friendly reason), or `null` (inconclusive)
- **Selection policy** (how we pick/produce a result)
- **LLM prompts** (for AI-generated or AI-predefined routing)
- **Products** (optional inline list used for product-match logic/presentation)
- **Sources** (optional citations/rationale available to logic/presentation)

Notes:

- If any eligibility is configured (programmatic and/or AI), an explicit `ineligible` result must be defined in `results`.

## O — Output (Result)

What the respondent sees at the end (usually Markdown). Formally: `O = f(A, L)`.

## C — Configuration (Presentation)

Non-logic presentation settings: brand color, welcome/title copy, **lead gate** config (fields, consent, privacy link), dynamic loading screen copy, and optional **lead scoring** configuration used post-submission to produce a lead score.

## R — Renderer (Runtime)

The interactive web app that executes a specific release.  
Given `{Q, L, C}`, it collects `A`, applies `L`, and renders `O`.  
**Shorthand:** `R(Q, L, C) + A ⇒ O`. The runtime reads the **Active Release** only.

Lead scoring (optional): When configured in `C.leadScoring`, the runtime can compute a score (e.g., 1–10) and store it alongside the lead/submission for analytics and prioritization.

## V — Release (Version Snapshot)

An **immutable snapshot**: `V = {Q, L, C, results?, products?, sources?, metadata}`.  
Exactly one **Active Release** is served in v0.

Release metadata includes a quiz goal, one of:

- `generate-leads` — capture contact info before/after result
- `match-product` — route to a best-fit product or plan
- `generate-buzz` — create shareable, viral experiences
- `determine-eligibility` — qualify respondents against hard lines and AI checks

## Draft (mutable)

The auto-saved working copy a user edits. Drafts are stored and updated frequently.
Exactly one Draft exists per quiz (created automatically with the quiz). Default result mode in Drafts is `ai-predefined`.

## Publish (verb)

The action that snapshots the current Draft into an **immutable** Release.

## Activate (verb)

Marks which Release is **live** for the runtime (one active release in v0). Activating one release implicitly deactivates all others.

See also: [Quiz Data Model](./quiz-data-model.md)

---

## Result Strategies (v0)

Two axes: **how we choose** and **what we show**.

- **Static-Predefined** — deterministic rules/points select one of N predefined outcomes; render its Markdown.
- **AI-Predefined** — a cheap model **routes** to one of N predefined outcomes; render its Markdown (fallback: first outcome).
- **AI-Generated** — no preset outcomes; LLM produces a tailored Markdown report from `{answers, businessProfile, goal, …}`.

---

## Runtime Flow (end-user)

**Welcome** → **Q₁…Qₙ** → (**Lead Gate?**) → **Result**  
Notes:

- Linear only (no branching) for v0
- **Back** button allowed; **no** “x of n” progress label
- AI modes show a **fun loading screen** before results
