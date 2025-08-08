Love the formalism. Here’s the **clear-English glossary** for your variables, plus a clean taxonomy to un-muddy “results mode.” This is short enough to drop into `glossary.txt` later.

# Core objects

**Q — Question Set**
The ordered list of questions in a quiz: `Q = {q₁, q₂, …, qₙ}`.
Each `qᵢ` includes the **prompt** (question text), the **answer model** (e.g., single-select, multi-select, likert, short-text), and—for select types—its **options**. In short: it’s the UI + allowed answers + validation for the *i*th step.

**A — Answers (per respondent)**
The ordered list of a single respondent’s answers: `A = {a₁, a₂, …, aₙ}` where each `aᵢ` matches the type of `qᵢ` (e.g., an option id, an array of ids, a number 1–5, or a string). *(We can index by respondent `j` later if needed.)*

**L — Logic Layer**
All rules and prompts used to turn answers into a result. This includes:

* **Scoring rules** (e.g., majority vs points), tie-break policy
* **Eligibility rules** (hard lines; optional AI check on free-text)
* **Selection policy** (how we pick a result when outcomes are predefined)
* **Generation prompt(s)** for the LLM when producing or elaborating content

**O — Output (Result)**
What the respondent sees at the end. It’s the rendered result document (usually Markdown), optionally with structured bits (e.g., CTAs). Formally: `O = f(A, L)`.

**C — Configuration (Presentation)**
Non-logic settings for the experience: brand color/theme, title/welcome content, lead-capture fields/consent/privacy link, and other runtime display preferences.

**R — Renderer (Runtime)**
The interactive web app that executes a quiz. Given `{Q, L, C}` from a specific release, it collects `A`, applies `L`, and renders `O`. In shorthand:
`R(Q, L, C) + A ⇒ O`.

**V — Release (Version Snapshot)**
An immutable snapshot of the quiz at a point in time: `V = {Q, L, C, metadata}`. Each embed/render uses a specific `Vᵢ`.

* **Publish** (verb) creates a new **Release** (noun).
* Exactly one **Active Release** per quiz in v0; older releases remain for rollback.

*(Operationally we also have a **Draft**: the mutable, auto-saved working copy that you Publish into a Release.)*

---

# Result strategies (disambiguating “static vs dynamic”)

Think of results along **two orthogonal axes**:

1. **Selection method** — how we *choose* a result:

* **Deterministic**: pure rules/points (no AI)
* **AI routing**: a model chooses among predefined outcomes
* **None**: no choosing step (we’ll generate free-form directly)

2. **Output form** — what we *show*:

* **Predefined**: choose one of a fixed set of **Outcomes** (templates)
* **Generated**: produce a free-form document (Markdown), optionally using context like answers and business profile

This yields four clear modes (we can store them as a pair or a single enum if you want):

1. **Static-Predefined** *(Deterministic × Predefined)*
   Rules/points pick one of N outcomes; show its template.

2. **AI-Predefined (aka Dynamic-Predefined)** *(AI routing × Predefined)*
   A model assigns the respondent to one of N outcomes (e.g., “Plan A/B/C”).

3. **Templated-Generated** *(Deterministic × Generated)*
   No LLM; we assemble a generated doc from deterministic templates/partials (future nice-to-have).

4. **AI-Generated (aka Dynamic-Free-Form)** *(None/AI × Generated)*
   No preset outcomes; the LLM produces a tailored report from prompts + answers.

In our v0, we support **Static-Predefined** and **AI-Generated**, and we’ve agreed **AI-Predefined** is desirable (cheap router to pick 1 of N). “Templated-Generated” can come later.

---

# Relationships at runtime (end-to-end)

1. Editor auto-saves **Draft** → you **Publish** → new **Release Vᵢ**.
2. **R** loads **Vᵢ** `{Q, L, C}`, collects **A**, applies **L** to compute **O**.
3. Lead gate (if enabled) runs just before **O** is shown.
4. We persist the submission (answers, eligibility decision, chosen outcome or generated body, basic metrics).

If this reads clean, I’ll mirror these definitions in the model names and comments when I draft the interfaces next.
