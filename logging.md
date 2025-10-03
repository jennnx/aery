## Aery logging plan (PostHog)

Microscopic, app-specific events for Aery. No orgs; WorkOS handles auth emails; Stripe handles billing emails. This plan focuses on quiz creation (editor), publishing, and runtime (respondent) flows.

### Principles

- **Privacy-first**: avoid PII in event properties; use internal IDs and hashes.
- **Actionable**: events answer concrete questions about quiz creation quality and runtime conversion.
- **Consistent naming**: events in past tense with `quiz` context or `runtime` prefix.
- **Traceability**: include `quiz_id`, `release_id`, `slug`, and `runtime_session_id` where relevant.

### Base context (attach when available)

- `user_id` (string) – WorkOS id for creators; omit for anonymous respondents
- `quiz_id` (string|null)
- `release_id` (string|null)
- `slug` (string|null)
- `environment` (production|staging|development)
- `app_version` (string)
- `feature_flags` (object)
- `runtime_session_id` (string|null) – client runtime session key

### Editor and creation flow

- **Quiz Creation Started**
  - When: creator initiates quiz creation (begin flow, `beginQuizCreation`)
  - Properties: `input_kind` (noIdea|yesIdea)
- **Quiz Created Minimal**
  - When: `createMinimalQuiz` succeeds
  - Properties: `quiz_id`, `slug`
- **Quiz Generation Scheduled**
  - When: job scheduled (`runQuizGeneration` or `generateQuizFromPrompt`)
  - Properties: `job_id`
- **Quiz Generation Completed**
  - When: `finalizeQuizGeneration` writes questions
  - Properties: `n_questions`, `has_welcome` (bool), if possible, the amount of time it took, tokens used

### Publishing flow

- **Publish Attempted**
  - When: user clicks publish
  - Properties: `expected_updated_at`
- **Publish Succeeded**
  - When: `publishDraft` returns ok
  - Properties: `version`, `release_id`
- **Publish Failed**
  - When: `publishDraft` returns error
  - Properties: `code` (VALIDATION_ERROR|NO_CHANGES|STALE_DRAFT|UNAUTHORIZED|OTHER), `error_count`
- **Quiz Deactivated**
  - When: `deactivateQuiz` ok
  - Properties: none

### Hosted runtime (respondent) flow

- **Runtime Page Viewed**
  - When: hosted page loads with valid active release
  - Properties: `slug`
- **Runtime Initialized**
  - When: payload loaded and store initialized
  - Properties: `runtime_session_id`, `has_welcome` (bool), `n_questions`
- **Runtime Started**
  - When: user advances from welcome to first question (or auto-start)
  - Properties: `runtime_session_id`
- **Question Shown**
  - When: specific question becomes active
  - Properties: `runtime_session_id`, `index`, `question_id`, `type`
- **Answer Picked** (single)
  - When: user picks an option
  - Properties: `runtime_session_id`, `index`, `question_id`, `option_id`, `source` (option|custom)
- **Answer Toggled** (multi)
  - When: user toggles an option
  - Properties: `runtime_session_id`, `index`, `question_id`, `option_id`, `selected` (bool)
- **Answer Submitted** (text|number|likert|multi)
  - When: validation passes and value is set
  - Properties: `runtime_session_id`, `index`, `question_id`, `value_kind` (text|number|likert|multi|null)
- **Question Skipped**
  - When: skip allowed and used
  - Properties: `runtime_session_id`, `index`, `question_id`
- **Runtime Back Navigated**
  - When: back action used
  - Properties: `runtime_session_id`, `from_index`, `to_index`
- **Runtime Completed**
  - When: final question advanced to result phase
  - Properties: `runtime_session_id`, `n_answered`, `duration_ms`
- **Submission Persisted** (server)
  - When: submission row written
  - Properties: `submission_id`, `answers_hash`, `n_answered`, `duration_ms`
- **Result Generated** (server)
  - When: generated result exists
  - Properties: `gen_model`, `gen_latency_ms`, `cache_hit` (bool)

### Errors and guardrails

- **Draft Validation Error**
  - When: `upsertDraft` rejects payload
  - Properties: `issue_paths` (array), `issue_count`
- **Runtime Client Error**
  - When: unhandled client exception in hosted runtime
  - Properties: `name`, `message_hash`, `filename`
- **Runtime Not Published**
  - When: slug has no active release
  - Properties: `slug`

### Property conventions

- Do not send raw free-text answers to PostHog; use shape-only markers (`value_kind`, counts) and persist details in Convex.
- Include `runtime_session_id` on all respondent-side events to build funnels.
- Use enums for event codes and types to avoid high cardinality.

### Sampling and retention

- Do not sample runtime step events during experiments; revisit after establishing baseline. Consider 50% sampling for `Question Shown` if volume grows large.
- Retain `Publish Succeeded`, `Submission Persisted`, and `Result Generated` for maximum window.
