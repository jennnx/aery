# Quiz Data Model (v0)

Source of truth for payloads, validation, and runtime behavior. Linear quizzes with six discriminated quiz types. Results are always computed by an LLM at runtime from the full answer set (legacy result modes/scoring removed).

---

## Lifecycle

- **Draft** (mutable): editor auto-saves a monolithic payload `{ Q, L, C, sources? }`.
- **Publish** (verb): snapshot Draft → **Release** (immutable, versioned).
- **Activate** (verb): set the quiz’s `activeReleaseId` that the runtime serves.
- **Runtime** reads the **Active Release** only.

Notes (v0):

- A single Draft exists per quiz (one-to-one). Draft is created automatically when a quiz is created.
- Result computation is always LLM‑based at runtime.

---

## Release Payload Shape

Top-level (conceptual) structure:

```json
{
  "Q": [
    /* ordered questions */
  ],
  "L": {
    "quizType": "product-plan-matcher",
    "products": [
      {
        "id": "p1",
        "name": "Pro Plan",
        "description": "Advanced features",
        "url": "https://...",
        "imageUrl": "https://..."
      }
    ]
  },
  "C": {
    "brandColor": "#4F46E5",
    "welcome": { "title": "Welcome!", "bodyMarkdown": "..." },
    "leadGate": {
      "enabled": true,
      "required": false,
      "fields": ["email", "name"],
      "leadGateShowBeforeIndex": 2,
      "marketingConsent": {
        "label": "I agree to receive updates",
        "required": false
      },
      "privacyLink": "https://example.com/privacy"
    },
    "loading": { "aiCopy": "Cooking up your personalized result…" }
  },
  "sources": [
    { "url": "https://...", "why": "…", "title": "Mayo Clinic", "snippet": "…" }
  ]
}
```

> **Notes**
>
> - `L.quizType` defines the quiz category. Supported types: `assessment-benchmark`, `diagnostic`, `product-plan-matcher`, `eligibility`, `personality-quiz`, `calculator-estimator` (MVP: all except `personality-quiz` and `calculator-estimator` are enabled).
> - Results are dynamic at runtime; legacy `results.*` fields are removed.

---

## Questions (`Q`)

Types supported: **single**, **multi**, **likert** (1–5), **shortText**. Every question has `required: boolean`, optional `hintText?: string`. The `validation` object is optional and type-specific (defaults apply when omitted).

### Common fields

```json
{
  "id": "q1",
  "type": "single" | "multi" | "likert" | "shortText",
  "prompt": "Question text…",
  "required": true,
  // validation is optional and type-specific; defaults apply when omitted
  "validation": {}
}
```

### Select questions (single / multi)

```json
{
  "id": "q2",
  "type": "single",
  "prompt": "Pick one:",
  "hintText": "Choose the best option",
  "required": true,

  "options": [
    { "id": "opt_a", "label": "A", "outcomeId": "o1", "points": { "o1": 2 } },
    { "id": "opt_b", "label": "B", "outcomeId": "o2", "points": { "o2": 1 } }
  ]
}
```

```json
{
  "id": "q3",
  "type": "multi",
  "prompt": "Pick all that apply:",
  "hintText": "Select up to three",
  "required": false,
  "validation": { "minSelections": 0, "maxSelections": 3 },
  "options": [
    { "id": "opt_1", "label": "One", "outcomeId": "o1" },
    { "id": "opt_2", "label": "Two", "points": { "o2": 3 } }
  ]
}
```

### Likert (1–5)

```json
{
  "id": "q4",
  "type": "likert",
  "prompt": "Rate your experience:",
  "hintText": "1 = poor, 5 = excellent",
  "required": true,
  "validation": { "min": 1, "max": 5 }
}
```

### Short text

```json
{
  "id": "q5",
  "type": "shortText",
  "subtype": "text", // or "number"
  "prompt": "Describe your goal:",
  "hintText": "A short sentence is fine",
  "required": false,
  "validation": {
    // when subtype==="text"
    "minLength": 0,
    "maxLength": 280,
    "pattern": ".*"
    // when subtype==="number": use numeric bounds (e.g., minValue/maxValue, integer)
  },
  "placeholder": "e.g., …"
}
```

**Scoring fields (optional for v0):**

- `option.outcomeId?` — used in **majority** scoring
- `option.points?: Record<outcomeId, number>` — used in **points** scoring

(These exist to avoid a future remodel; they can be unused in a given quiz.)

---

## Logic (`L`)

The Logic layer is a discriminated union by `quizType` defining per‑type constraints and fields. Supported types: `product-plan-matcher`, `assessment-benchmark`, `diagnostic`, `eligibility`, `personality-quiz`, `calculator-estimator`.

- `product-plan-matcher`: inline `products[]`; runtime LLM selects the best product and a short “why”.
- `assessment-benchmark`: defines benchmarks, synthesis prompt, and output template. Runtime LLM synthesizes a scorecard‑style result.
- `diagnostic`: free‑form analysis; runtime LLM outputs prioritized problems and recommendations.
- `eligibility`: supports programmatic rules and optional AI checks; may short‑circuit to ineligible.
- `personality-quiz`, `calculator-estimator`: defined in schema for future; disabled in MVP.

### Eligibility (programmatic + AI)

```json
{
  "eligibility": {
    "logic": "AND",
    "rules": [
      { "questionId": "q1", "op": ">=", "value": 18 },
      { "questionId": "q2", "op": "in", "value": ["pro", "business"] }
    ],
    "aiChecks": [
      {
        "questionId": "q5",
        "prompt": "Evaluate if this person's situation qualifies. Return 'eligible', 'ineligible' with a user-friendly reason, or 'null' if unclear.",
        "model": "gpt-4o-mini"
      }
    ]
  }
}
```

Supported ops: `=`, `!=`, `>`, `>=`, `<`, `<=`, `in` (membership for select answers), `contains` (substring for shortText).

AI checks are only allowed for `shortText` questions. Each AI check must reference a valid `questionId` and include both `prompt` and `model`.

If eligibility is configured, authoring should provide ineligible copy for the runtime render. When AI marks a respondent as ineligible, surface a concise reason.

---

## Configuration (`C`)

```json
{
  "brandColor": "#4F46E5",
  "welcome": { "title": "Welcome!", "bodyMarkdown": "Short intro…" },
  "leadGate": {
    "enabled": true,
    "required": false,
    "fields": ["email", "name", "phone"],
    "marketingConsent": {
      "label": "I agree to receive updates",
      "required": false
    },
    "privacyLink": "https://example.com/privacy"
  },
  "loading": { "aiCopy": "Generating your personalized result…" },
  "leadScoring": {
    "enabled": true,
    "scale": { "min": 1, "max": 10 },
    "prompt": {
      "system": "You are an expert SDR who scores purchase intent succinctly.",
      "userTemplate": "Given {answers}, {goal}, and {result}, return an integer score {min}-{max} and a short reason."
    },
    "model": "gpt-4o-mini"
  }
}
```

Notes:

- Lead gate placement: `leadGate.leadGateShowBeforeIndex: number | null` controls where the capture form appears in the flow.
  - Zero-based index; shown before `Q[index]` when a finite integer is provided.
  - `null` (default) means after the final question (i.e., before results).
  - Publish-time validation: when `leadGate.enabled` is true, the index must be either an integer within `[0, Q.length - 1]` or `null`.
- Minimal theming (brand color only) in v0.
- Lead scoring configuration lives in the immutable Release payload (`V.C.leadScoring`). The runtime may compute and persist a score after a submission is finalized; schema storage is out of scope for v0 and may be added later.

---

## Result Content

- Runtime generates sanitized Markdown based on quiz type rules/prompts.
- For `product-plan-matcher`, include `{ productId, why }` selection in result metadata.
- Token placeholders must be from scoped allowlists:
  - Result‑generation prompts: `{answers}`, `{businessProfile}`, `{goal}`, `{products}`, `{eligibilityRules}` (note: `{result}` is NOT allowed here to avoid circular dependencies).
  - Lead‑scoring prompts: `{answers}`, `{goal}`, `{result}`, `{min}`, `{max}`.

---

## PlanMatcher Products (inline in `L`; v0)

For Plan Matcher quizzes, authors define products inside the `L` logic block. Each quiz must include at least one product. Shape is intentionally flexible for v0.

```json
{
  "L": {
    "quizType": "product-plan-matcher",
    "products": [
      {
        "id": "p1",
        "name": "Pro Plan",
        "description": "Advanced features",
        "url": "https://example.com/pro",
        "imageUrl": "https://cdn.example.com/pro.png"
      }
    ]
  }
}
```

At runtime the model can pick a single best product and produce a short “why”. Future versions may add per-product output templates.

---

## Sources (optional)

Optional citations/rationale to power “we included this because…” UX later. `url` and `why` are required; `title` and `snippet` are optional.

```json
{
  "sources": [
    {
      "url": "https://…",
      "why": "Supports question Q3",
      "title": "Mayo Clinic",
      "snippet": "…"
    }
  ]
}
```

---

## SubmissionResult (conceptual)

```ts
type SubmissionResult = {
  renderedMarkdown: string;
  cacheHit?: boolean;
  genModel?: string;
  genLatencyMs?: number;
  promptHash?: string;
  tokenUsage?: { inputTokens: number; outputTokens: number };
  productPick?: { productId: string; why: string };
};
```

Example result fragment:

```json
{
  "renderedMarkdown": "## Your tailored plan…",
  "genModel": "gpt-xyz",
  "genLatencyMs": 930,
  "promptHash": "sha256:…",
  "tokenUsage": { "inputTokens": 987, "outputTokens": 321 },
  "productPick": { "productId": "p1", "why": "Best fit for teams" }
}
```

---

## Submissions (persisted per respondent)

Stored separately from the Release.

```json
{
  "quizId": "quiz_123",
  "releaseId": "rel_3",
  "createdAt": 1733702400000,
  "clientSessionId": "abc123",
  "answers": ["opt_a", ["opt_1", "opt_2"], 4, null],
  "answersHash": "sha256:…",
  "eligibility": { "pass": true, "reasons": [] },
  "result": {
    "renderedMarkdown": "## Your tailored recommendation…",
    "genModel": "gpt-xyz",
    "genLatencyMs": 820,
    "cacheHit": true,
    "promptHash": "sha256:…",
    "tokenUsage": { "inputTokens": 1234, "outputTokens": 456 },
    "productPick": { "productId": "p1", "why": "Best fit for teams" }
  },
  "metrics": {
    "startedAt": 1733702100000,
    "completedAt": 1733702400000,
    "durationMs": 300000,
    "nQuestionsAnswered": 5
  }
}
```

// Legacy result modes are removed. All submissions use the single SubmissionResult shape above.

### Cache-Key Computation

To ensure consistent cache lookups, compute `answersHash` and the cache key using canonical JSON and stable concatenation:

1. Canonicalize answers JSON (array form):

   - Answers is an array aligned 1:1 with `Q` by index; optional unanswered items are `null`
   - Preserve array order (no sorting)
   - Omit insignificant whitespace
   - Preserve exact JSON types (use `null` for skipped answers)
   - Encode as UTF-8

2. Build input string: `<releaseId>|<canonicalAnswersJSON>`

3. Compute `sha256` over the UTF-8 input string, output as lowercase hex

Example:

---

## Lead (persisted PII/consent)

Stored separately from the Submission.

```json
{
  "submissionId": "sub_abc123",
  "email": "user@example.com",
  "name": "Jane Doe",
  "phone": "+1-555-0100",
  "marketingConsent": true,
  "privacyLink": "https://example.com/privacy",
  "consentAt": 1733702400000
}
```

Notes:

- Allowed fields in v0: `{ email, name, phone }`.
- `name` is free-form in v0; if structured names are needed later, optional `firstName`/`lastName`/`fullName` fields can be added without breaking changes.
- `marketingConsent` is required boolean; `privacyLink` optional.
- `consentAt` is an epoch ms timestamp when consent was given.
- Every Lead must reference a `submissionId`.

---

## Publish-Time Validator Checklist

Publishing must **fail** unless all applicable checks pass:

- `L.quizType` is required and determines authoring/runtime flows.

- Outcomes & prompts

  - Legacy result-mode specific constraints removed.
  - Prompt character length ≤ configured max (e.g., 20k chars)
  - Logic/result alignment is governed by `quizType`; no legacy result modes or router fields.

- Questions

  - Every question has `required: boolean`
  - If present, `validation` must be valid for the question type; when absent, runtime defaults apply
  - `single`/`multi` have `options[]` non-empty; `multi.validation.maxSelections` ≥ `minSelections`
  - If provided, `likert.validation.min` ≤ `likert.validation.max` and within [1,5] (defaults: 1–5)
  - `shortText.validation.maxLength` ≥ `minLength`
  - All `question.id` values are unique; all `option.id` values are unique within their question
  - If `multi.required` is true ⇒ `minSelections >= 1`
  - All select `option.label` values must be at least 1 character

- Eligibility

  - If any `eligibility.rules` present ⇒ Authors should provide clear ineligible UX copy in their dynamic result template (implementation detail TBD).
  - All `rules[].op` ∈ { `=`, `!=`, `>`, `>=`, `<`, `<=`, `in`, `contains` }
  - If any `eligibility.aiChecks` present ⇒ each item references a `shortText` question, and includes `prompt` + `model`

- Lead gate

  - `leadGate.fields` ⊆ { `email`, `name`, `phone` } // v0
  - `marketingConsent` is boolean; `privacyLink` optional
  - If `enabled` ⇒ `fields.length > 0`
  - If `enabled` ⇒ `leadGateShowBeforeIndex` ∈ `[0, Q.length - 1]` or `null` (for “after last”)
  - Email/phone formats validated (RFC 5322-lite / E.164-lite)

- Quiz goal must be one of: `generate-leads`, `match-product`, `generate-buzz`, `determine-eligibility`

- Products (optional)

  - If present ⇒ every product has `{ id, name }`

- Sources (optional)
  - If present ⇒ every source has `url` and `why`

## Runtime UX Decisions (v0)

- Chat‑based interface: AI poses questions; users reply with bubbles for select questions or free‑text if enabled.
- Back button enabled; optional questions can be skipped if validation permits.
- Fun loading screen while LLM computes.
- Results render as Markdown; sanitized/allowlisted (HTML disabled) to prevent XSS.

---

## Analytics (PostHog)

- Helper initializes `posthog-js`, with `capture`, `identify(email)`, `setContext`, and `debug` (dev only).
- Events (no PII in props; email only used inside `identify`):

  - `aery_quiz_started` (quizId, releaseId, slug, nQuestions)
  - `aery_question_answered` (questionId, index, type, timeSinceStartMs) — **exactly once per question**
  - `aery_lead_submitted` (fieldsCollected\[], required, consentGiven, quizType, hasProductPick) + `identify(email)`
  - `aery_quiz_completed` (completionMs, leadCaptured, quizType, productId?, eligible)

- `VITE_DISABLE_ANALYTICS=1` disables analytics in tests/dev.

---

## Practical Limits (v0)

- \~20 questions, \~10 outcomes, \~50 inline products (soft caps).
- Keep Release JSON lean; store heavy assets externally.

---

## Deprecations / Migration Notes

- Existing fields on `quizzes` (`questions`, `resultType`, `capture*`) remain for now to avoid breaking older flows.
- Runtime should switch to **Releases** as soon as the editor supports Draft → Publish → Activate.
