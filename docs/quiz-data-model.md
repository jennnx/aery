# Quiz Data Model (v0)

Source of truth for payloads, validation, and runtime behavior. Linear quizzes only (no branching) with three result strategies: **Static-Predefined**, **AI-Predefined**, **AI-Generated**.

---

## Lifecycle

- **Draft** (mutable): editor auto-saves a monolithic payload `{ Q, L, C, results?, products?, sources? }`.
- **Publish** (verb): snapshot Draft → **Release** (immutable, versioned).
- **Activate** (verb): set the quiz’s `activeReleaseId` that the runtime serves.
- **Runtime** reads the **Active Release** only.

Notes (v0):

- A single Draft exists per quiz (one-to-one). Draft is created automatically when a quiz is created.
- Default Draft result mode is `ai-predefined`.

---

## Release Payload Shape

Top-level (conceptual) structure:

```json
{
  "Q": [ /* ordered questions */ ],
  "L": {
    "results": { "mode": "static-predefined" | "ai-predefined" | "ai-generated" },
    "scoring": { "mode": "majority" | "points" },
    "eligibility": {
      "logic": "AND" | "OR",
      "rules": [
        { "questionId": "q5", "op": ">=", "value": 18 },
        { "questionId": "q7", "op": "in", "value": ["US", "CA"] }
      ]
    }
  },
  "C": {
    "brandColor": "#4F46E5",
    "welcome": { "title": "Welcome!", "bodyMarkdown": "..." },
    "leadGate": {
      "enabled": true,
      "required": false,
      "fields": ["email", "name"],
      "leadGateShowBeforeIndex": 2,
      "marketingConsent": { "label": "I agree to receive updates", "required": false },
      "privacyLink": "https://example.com/privacy"
    },
    "loading": { "aiCopy": "Cooking up your personalized result…" }
  },
  "results": {
    "outcomes": [
      { "id": "o1", "title": "Starter Plan", "markdownBody": "..." },
      { "id": "o2", "title": "Pro Plan",     "markdownBody": "..." }
    ],
    "ineligible": { "title": "Sorry…", "markdownBody": "You don't qualify because…" },
    "aiPredefined": { "routerPrompt": "Given answers and outcomes, pick the best…" },
    "aiGenerated": {
      "prompt": {
        "system": "You are an expert advisor...",
        "userTemplate": "Using {answers}, {businessProfile}, and {goal}, write a report..."
      }
    }
  },
  "products": [],
  "sources": [
    { "url": "https://...", "why": "…", "title": "Mayo Clinic", "snippet": "…" }
  ],
  "metadata": {
    "version": 3,
    "publishedAt": 1733702400000,
    "publishedBy": "user_123",
    "goal": "generate-leads" // one of: generate-leads | match-product | generate-buzz | determine-eligibility
  }
}
```

> **Notes**
>
> - `results.outcomes[]` exists for **Static-Predefined** and **AI-Predefined**.
> - `results.aiGenerated.prompt` exists for **AI-Generated**.
> - `results.ineligible` is **required** whenever any eligibility rules are configured.
> - `scoring` is required only when `results.mode = "static-predefined"` and MUST NOT be present for AI modes.
> - `results.outcomes[]` MUST NOT be defined for `results.mode = "ai-generated"`.
> - `metadata.goal` must be one of: `generate-leads`, `match-product`, `generate-buzz`, `determine-eligibility`.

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

### Result mode

```json
{ "results": { "mode": "static-predefined" | "ai-predefined" | "ai-generated" } }
```

### Scoring (Static-Predefined only)

```json
{ "scoring": { "mode": "majority" | "points" } }
```

- **majority**: count selected options’ `outcomeId` hits; highest wins
- **points**: sum `points[outcomeId]` across selected options; highest wins
- **Ties**: first by author order in `results.outcomes[]`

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

If any eligibility (programmatic or AI) is configured, `results.ineligible` must be present. When AI marks a respondent as ineligible, the reason should be surfaced via templating in the ineligible result.

---

## Configuration (`C`)

```json
{
  "brandColor": "#4F46E5",
  "welcome": { "title": "Welcome!", "bodyMarkdown": "Short intro…" },
  "leadGate": {
    "enabled": true,
    "required": false,
    "fields": ["email", "name"],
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

## Results Content (`results`)

### Outcomes (Predefined modes)

```json
{
  "outcomes": [
    { "id": "o1", "title": "Starter", "markdownBody": "…" },
    { "id": "o2", "title": "Pro", "markdownBody": "…" }
  ]
}
```

### Ineligible result

```json
{
  "ineligible": {
    "title": "Sorry…",
    "markdownBody": "You don't qualify because…"
  }
}
```

### AI-Predefined (router)

```json
{
  "aiPredefined": {
    "routerPrompt": "Given answers and outcomes, choose the best…"
  }
}
```

Fallback: If routing fails or is low-confidence, select the first outcome.

### AI-Generated (free-form)

```json
{
  "aiGenerated": {
    "prompt": {
      "system": "You are an expert advisor…",
      "userTemplate": "Using {answers}, {businessProfile}, and {goal}, write a report…"
    }
  }
}
```

Token placeholders allowed in `userTemplate`: `{answers}`, `{businessProfile}`, `{goal}`, `{products}`, `{eligibilityRules}`. Any placeholder outside this allowlist MUST cause publish to fail and report which token is invalid, e.g., `Unsupported placeholder '{foo}' in userTemplate`.

---

## Products (optional, inline; v0 TBD)

For product-match goals, we **inline** a lightweight list (cap \~50). Shape is intentionally flexible for v0. Products help generate an outcome `O`. For predefined modes, authors may also provide per-product output templates.

```json
{
  "products": [
    {
      "id": "p1",
      "name": "Pro Plan",
      "shortDescription": "Advanced features",
      "price": 49,
      "billingCycle": "monthly",
      "ctaUrl": ""
    }
  ]
}
```

In **AI-Predefined** or **AI-Generated**, the model can pick a single best product and produce a short “why”. For **Static-Predefined** or **AI-Predefined**, authors may also define per-product output templates used to render result Markdown.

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

## Result Modes: Type Definitions

Define all possible result payloads explicitly as a discriminated union by `mode`.

Conceptual TypeScript (documentation-only; implementation may vary):

```ts
type BaseResult = {
  renderedMarkdown: string;
  cacheHit?: boolean;
};

type StaticPredefinedResult = BaseResult & {
  mode: "static-predefined";
  outcomeId: string;
  outcomeTitle: string;
  scoringDetails?: {
    mode: "majority" | "points";
    scores: Record<string, number>;
  };
};

type AIPredefinedResult = BaseResult & {
  mode: "ai-predefined";
  outcomeId: string;
  outcomeTitle: string;
  routerModel: string;
  routerLatencyMs: number;
  promptHash: string;
  routerTokenUsage: { inputTokens: number; outputTokens: number };
};

type AIGeneratedResult = BaseResult & {
  mode: "ai-generated";
  genModel: string;
  genLatencyMs: number;
  promptHash: string;
  tokenUsage: { inputTokens: number; outputTokens: number };
  productPick?: { productId: string; why: string };
};

type QuizResult =
  | StaticPredefinedResult
  | AIPredefinedResult
  | AIGeneratedResult;
```

Publish-time invariants by mode:

- `static-predefined`: `outcomeId`, `outcomeTitle`, `renderedMarkdown` required; no router/gen metadata allowed.
- `ai-predefined`: `outcomeId`, `outcomeTitle`, `renderedMarkdown`, `routerModel`, `routerLatencyMs`, `promptHash`, `routerTokenUsage` required; no `genModel` fields.
- `ai-generated`: `renderedMarkdown`, `genModel`, `genLatencyMs`, `promptHash`, `tokenUsage` required; must NOT include `outcomeId`/`outcomeTitle`.

#### Examples

1. Static-Predefined

Release (excerpt):

```json
{
  "L": {
    "results": { "mode": "static-predefined" },
    "scoring": { "mode": "majority" }
  },
  "results": {
    "outcomes": [
      { "id": "o1", "title": "Starter", "markdownBody": "…" },
      { "id": "o2", "title": "Pro", "markdownBody": "…" }
    ]
  }
}
```

Submission `result` (shape):

```json
{
  "mode": "static-predefined",
  "outcomeId": "o2",
  "outcomeTitle": "Pro",
  "renderedMarkdown": "## You are Pro…"
}
```

2. AI-Predefined

Release (excerpt):

```json
{
  "L": { "results": { "mode": "ai-predefined" } },
  "results": {
    "outcomes": [
      { "id": "o1", "title": "Starter", "markdownBody": "…" },
      { "id": "o2", "title": "Pro", "markdownBody": "…" }
    ],
    "aiPredefined": {
      "routerPrompt": "Given answers and outcomes, choose the best…"
    }
  }
}
```

Submission `result` (shape):

```json
{
  "mode": "ai-predefined",
  "outcomeId": "o2",
  "outcomeTitle": "Pro",
  "renderedMarkdown": "## You are Pro…",
  "routerModel": "gpt-xyz",
  "routerLatencyMs": 820,
  "promptHash": "sha256:…",
  "routerTokenUsage": { "inputTokens": 1234, "outputTokens": 456 }
}
```

3. AI-Generated

Release (excerpt):

```json
{
  "L": { "results": { "mode": "ai-generated" } },
  "results": {
    "aiGenerated": {
      "prompt": {
        "system": "You are an expert advisor…",
        "userTemplate": "Using {answers} and {goal}, write a report…"
      }
    }
  }
}
```

Submission `result` (shape):

```json
{
  "mode": "ai-generated",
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
    "mode": "ai-predefined",
    "outcomeId": "o2",
    "outcomeTitle": "Pro Plan",
    "renderedMarkdown": "## You are Pro…",
    "routerModel": "gpt-xyz",
    "routerLatencyMs": 820,
    "cacheHit": true,
    "promptHash": "sha256:…",
    "routerTokenUsage": { "inputTokens": 1234, "outputTokens": 456 }
  },
  "productPick": { "productId": "p1", "why": "Best fit for teams" },
  "metrics": {
    "startedAt": 1733702100000,
    "completedAt": 1733702400000,
    "durationMs": 300000,
    "nQuestionsAnswered": 5
  }
}
```

- **Static-Predefined**: must include `mode: "static-predefined"`, `outcomeId`, `outcomeTitle`, `renderedMarkdown`.
- **AI-Predefined**: must include `mode: "ai-predefined"`, `outcomeId`, `outcomeTitle`, `renderedMarkdown` plus router metadata (`routerModel`, `routerLatencyMs`, `promptHash`, `routerTokenUsage`).
- **AI-Generated**: must include `mode: "ai-generated"`, `renderedMarkdown` plus generation metadata (`genModel`, `genLatencyMs`, `promptHash`, `tokenUsage`); no `outcomeId`.

Notes:

- `result.mode` is a required discriminator on every submission; other fields are populated per mode.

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

- Allowed fields are limited to `{ email, name, phone }` in v0.
- `name` is free-form in v0; if structured names are needed later, optional `firstName`/`lastName`/`fullName` fields can be added without breaking changes.
- `marketingConsent` is required boolean; `privacyLink` optional.
- `consentAt` is an epoch ms timestamp when consent was given.
- Every Lead must reference a `submissionId`.

---

## Publish-Time Validator Checklist

Publishing must **fail** unless all applicable checks pass:

- Results mode

  - `results.mode` ∈ { `static-predefined`, `ai-predefined`, `ai-generated` }
  - If `static-predefined` ⇒ `scoring.mode` present (`majority` | `points`)

- Outcomes & prompts

  - `static-predefined` ⇒ `results.outcomes.length > 0`
  - `ai-predefined` ⇒ `results.outcomes.length > 0` AND `results.aiPredefined.routerPrompt` present
  - `ai-generated` ⇒ `results.aiGenerated.prompt` present
  - Allowed placeholders only in prompts: `{answers}`, `{businessProfile}`, `{goal}`, `{products}`, `{eligibilityRules}`
  - Prompt character length ≤ configured max (e.g., 20k chars)
  - Mode/result shape alignment:
    - `static-predefined`: submission `result.mode` is `static-predefined`; must NOT include router/gen fields
    - `ai-predefined`: submission `result.mode` is `ai-predefined`; must include router fields
    - `ai-generated`: submission `result.mode` is `ai-generated`; must NOT include `outcomeId`/`outcomeTitle`
  - Scoring constraints:
    - `static-predefined`: `scoring.mode` is required
    - `ai-predefined`, `ai-generated`: `scoring` MUST NOT be present
  - Outcomes constraints:
    - `ai-generated`: `results.outcomes` MUST NOT be defined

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

  - If any `eligibility.rules` present ⇒ `results.ineligible` must be present
  - All `rules[].op` ∈ { `=`, `!=`, `>`, `>=`, `<`, `<=`, `in`, `contains` }
  - If any `eligibility.aiChecks` present ⇒ each item references a `shortText` question, and includes `prompt` + `model`

- Lead gate

  - `leadGate.fields` ⊆ { `email`, `name`, `phone` }
  - `marketingConsent` is boolean; `privacyLink` optional
  - If `enabled` ⇒ `fields.length > 0`
  - If `enabled` ⇒ `leadGateShowBeforeIndex` ∈ `[0, Q.length - 1]` or `null` (for “after last”)
  - Email/phone formats validated (RFC 5322-lite / E.164-lite)

- Metadata

  - `metadata.goal` ∈ { `generate-leads`, `match-product`, `generate-buzz`, `determine-eligibility` }

- Products (optional)

  - If present ⇒ every product has `{ id, name }`

- Sources (optional)
  - If present ⇒ every source has `url` and `why`

## Runtime UX Decisions (v0)

- **No** progress “x of n” label.
- **Back** button enabled; optional questions can be skipped if validation permits.
- AI modes show a **fun loading screen**.
- Results render as **Markdown** (nice default typography; no structured blocks yet).
  - Rendered Markdown must be sanitized/allowlisted before display (HTML disabled) to prevent XSS, especially for AI-generated content.

---

## Analytics (PostHog)

- Helper initializes `posthog-js`, with `capture`, `identify(email)`, `setContext`, and `debug` (dev only).
- Events (no PII in props; email only used inside `identify`):

  - `aery_quiz_started` (quizId, releaseId, slug, nQuestions)
  - `aery_question_answered` (questionId, index, type, timeSinceStartMs) — **exactly once per question**
  - `aery_lead_submitted` (fieldsCollected\[], required, consentGiven, resultType) + `identify(email)`
  - `aery_quiz_completed` (completionMs, leadCaptured, resultType, outcomeId?, eligible)

- `VITE_DISABLE_ANALYTICS=1` disables analytics in tests/dev.

---

## Practical Limits (v0)

- \~20 questions, \~10 outcomes, \~50 inline products (soft caps).
- Keep Release JSON lean; store heavy assets externally.

---

## Deprecations / Migration Notes

- Existing fields on `quizzes` (`questions`, `resultType`, `capture*`) remain for now to avoid breaking older flows.
- Runtime should switch to **Releases** as soon as the editor supports Draft → Publish → Activate.
