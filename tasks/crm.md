# CRM Sync V1 — HubSpot

**Status**: Planned
**Created**: 2025-10-28
**Purpose**: Define a minimal, safe, and shippable V1 for syncing Aery leads to HubSpot, centered on our schema (PII, scoring, context), with clear idempotency and update rules. Real-time only.

---

## 📋 TODO CHECKLIST

### Setup
- [ ] Register HubSpot app and obtain OAuth creds
- [ ] Create HubSpot custom properties: `aery_lead_score_num`, `aery_lead_score_label`, `aery_last_quiz_title`, `aery_last_submission_id`, `aery_utm_source`, `aery_utm_medium`, `aery_utm_campaign`, `aery_utm_content`, `aery_utm_term`

### Backend (Convex)
- [ ] Add `integrations` table for HubSpot connections + settings (per Business Profile)
- [ ] Add per-lead `hubspotSync` envelope (or `leadSyncStates` table) to track sync status
- [ ] Implement utils: `domainFrom`, `isFreemail`, `hasBusinessEmail`
- [ ] Implement HubSpot contact upsert (dedupe by email); apply merge policy and `aery_*` fields
- [ ] Implement Company upsert by domain (+ derive `website`); associate Contact ↔ Company
- [ ] Implement Note creation and association to Contact (and Company when present)
- [ ] Implement idempotency check via `aery_last_submission_id`
- [ ] Wire real-time trigger after lead insert to schedule `_internalSyncLeadToHubspot(leadId)`
- [ ] Handle retries/backoff; record `lastError` on failure and set `status`

### Frontend/Admin
- [ ] Add HubSpot connect UI (OAuth) per Business Profile; show portal and scopes
- [ ] Add toggles: Create Company (default ON), Skip freemail (default ON)

### QA & Validation
- [ ] Verify Contact-only flows (no email → no sync; freemail/no companyName → Contact only)
- [ ] Verify Company creation rule (business email + companyName)
- [ ] Verify Note content template and associations
- [ ] Verify scoring fields exclusivity and clearing behavior
- [ ] Verify idempotency (unchanged `aery_last_submission_id` → no-op)
- [ ] Verify update policy (only overwrite `aery_*` + `aery_last_submission_id`)
- [ ] Sanity-check PII minimization (no answers/result in properties)

### Post‑V1 Next Step
- [ ] Connect to Pipedrive — big project; immediate next focus after V1 HubSpot (not a V1 requirement)

---

## Overview

Aery captures leads with PII and a lead score in `leads` and related context across `submissions` and `quizSessions`. V1 sync focuses on:
- Contact upsert with minimal core + high-signal custom fields.
- Conditional Company creation/association with strong heuristics.
- A Note per submission containing context for RevOps.
- Idempotency via `aery_last_submission_id` and a per-lead sync envelope.
- Real-time only; no GDPR/consent mapping in V1.

References:
- Backend schema: `packages/backend/convex/schema.ts`
- Lead creation flow: `packages/backend/convex/runtime/mutations.ts`
- Lead PII/score extraction: `packages/backend/convex/runtime/actions.ts`, `packages/backend/convex/runtime/types.ts`

---

## V1 Decisions (final)

### 1) When to create a Company

- Create Company IFF: `hasBusinessEmail(email) && hasCompanyName(companyName)`
  - `hasBusinessEmail = email && !isFreemail(domainFrom(email))`
  - `hasCompanyName = companyName?.trim().length > 0`
- Else: Contact-only (no Company search/create, no association attempt).

Why: near-zero orphan Companies; 90% correctness with simple rules.

### 2) Contact payload (minimal + high-signal)

- Core: `email, firstname, lastname, phone, address`
- Custom:
  - `aery_lead_score_num` OR `aery_lead_score_label` (populate exactly one)
  - `aery_last_quiz_title`
  - `aery_last_submission_id`
  - `aery_utm_source|medium|campaign|content|term`
- Notes: Sync `leads.notes` into a HubSpot Note (attach to Contact; if Company created, attach there too).
  - Note template:
    ```
    Quiz: <title>
    Score: <num|label>
    Notes: <leads.notes>
    UTM: <source|medium|campaign|content|term>
    SubmissionId: <id>
    ```

### 3) Companies (when rule passes)

- Upsert by domain (from email).
- Set: `name = companyName`, `domain = derived`, `website = https://<domain>` (best-effort).
- Associate Contact ↔ Company.
- No custom Company props in V1.

### 4) Idempotency & updates

- Skip if `aery_last_submission_id` unchanged.
- Merge policy: fill blanks; only overwrite `aery_*` fields and `aery_last_submission_id`.
- Track sync envelope on lead: `{status, contactId?, companyId?, lastSyncAt?, lastError?}`.

### 5) Consent/GDPR

- Omit entirely in V1 (no capture, no mapping, no mentions).

### 6) Settings (Aery → HubSpot UI)

- Toggle: Create Company (when business email + company name) — default ON.
- Toggle: Skip freemail domains — default ON (hard-required by rule anyway).

### 7) Real-time only

- Sync on lead insert. No backfill in V1.

---

## Data Mapping

- Contact (core): `email`, `firstname`, `lastname`, `phone`, `address`.
- Contact (custom):
  - `aery_lead_score_num` (number) OR `aery_lead_score_label` (string)
  - `aery_last_quiz_title` (string)
  - `aery_last_submission_id` (string)
  - `aery_utm_source|medium|campaign|content|term` (strings)
- Company (when rules pass): upsert by domain; set `name`, `domain`, `website`.
- Note: attach to Contact (and Company if created) with the template above.

PII minimization:
- Send only fields present in `leads.pii`.
- Do not send `answers` or `markdownResult` as properties; keep context in Note body.

---

## Util Contracts (90% good enough)

```ts
export function domainFrom(email: string | null | undefined): string | null {
  if (!email) return null;
  const m = email.toLowerCase().match(/^[^@]+@([^@]+\.[^@]+)$/);
  return m ? m[1] : null;
}

const FREEMAIL = new Set([
  'gmail.com','yahoo.com','outlook.com','hotmail.com','icloud.com',
  'aol.com','proton.me','protonmail.com','yandex.com','mail.com','zoho.com'
]);

export function isFreemail(domain: string | null | undefined): boolean {
  if (!domain) return true;
  return FREEMAIL.has(domain);
}

export function hasBusinessEmail(email?: string | null): boolean {
  const d = domainFrom(email || '');
  return !!email && !!d && !isFreemail(d);
}
```

---

## Architecture & Flow (V1)

- Connection storage (per Business Profile): HubSpot OAuth tokens + settings.
- Lead insert hook: after `leads` row is created, schedule `_internalSyncLeadToHubspot(leadId)`.
- `_internalSyncLeadToHubspot`:
  1) Load `lead`, `quiz`, `submission`, and session attribution (UTM, referrer, embedHost).
  2) Decide Company rule via `hasBusinessEmail` + `companyName`.
  3) Upsert Contact (dedupe by email when present); populate core + `aery_*` fields.
  4) If rule true, upsert Company by domain and associate.
  5) Create Note; associate to Contact (and Company if created).
  6) Update per-lead `hubspotSync` envelope (status/ids/timestamps/errors).

Real-time only; retries/backoff for transient failures; idempotency using `aery_last_submission_id`.

---

## Minimal Data Structures to Add

- Per-lead sync envelope (extend `leads` or create a separate `leadSyncStates` table):
  ```ts
  hubspotSync?: {
    status: 'pending' | 'ok' | 'error';
    contactId?: string;
    companyId?: string;
    lastSyncAt?: number;
    lastError?: string;
  };
  ```
- Per-profile connection (new `integrations` table):
  ```ts
  { businessProfileId, provider: 'hubspot', portalId, accessToken, refreshToken, expiresAt,
    scopes, createdByUserId, settings: { createCompanyOnBusinessEmail: boolean, skipFreemail: boolean } }
  ```

---

## Implementation Plan

### Backend (Convex)
- Add `integrations` table for HubSpot connections + settings.
- Add `hubspotSync` envelope to `leads` (or a separate `leadSyncStates` table) to track per-lead sync state.
- Create `integrations/hubspot` module:
  - Actions: contact upsert, company upsert (by domain), associations, note create, robust merge policy.
  - Utilities: mapping builders; dedupe search; property update rules; idempotency check using `aery_last_submission_id`.
- Wire sync trigger after lead insertion in `runtime/mutations.ts` (real-time only).
- Add util functions: `domainFrom`, `isFreemail`, `hasBusinessEmail`.

### Frontend/Admin
- Settings UI per Business Profile:
  - Connect HubSpot (OAuth), display portal and scopes.
  - Toggles: Create Company (default ON), Skip freemail (default ON).

### Testing
- Unit-test utils and mapping functions.
- Sandbox against a HubSpot test portal; verify idempotency and merge policy.
- Tabletop test edge cases (no email, freemail, no company name, letter-grade scores).

---

## Acceptance Criteria (engineering)

1. Contact-only: If `!email` → do not sync. If freemail or no companyName → upsert Contact only.
2. Company creation: Only when `hasBusinessEmail(email) && hasCompanyName(companyName)` → upsert Company by domain; associate.
3. Notes: Create a HubSpot Note per submission with `leads.notes` and context; associate to Contact (and Company if created).
4. Scoring fields (mutually exclusive): numeric → set `aery_lead_score_num` (clear label). Else → set `aery_lead_score_label` (clear num).
5. Idempotency: If Contact has `aery_last_submission_id === submissionId` → no-op.
6. Update policy: Never overwrite non-empty HubSpot core fields except `aery_*` and `aery_last_submission_id`.
7. Sync state updated on success/error; PII stays in `leads.pii`.

---

## Out of Scope (V1)

- Backfill jobs; historical sync.
- Consent/GDPR capture and mapping.
- Custom timeline events; advanced reporting.
- Delete/RTBF automation.
- Non-HubSpot CRMs.

---

## Next Steps

- Backfill batch sync (historical leads) with rate-limit aware batching and retries.
- Consent capture and GDPR mapping to HubSpot legal basis fields.
- Custom timeline events for richer analytics in HubSpot.
- Extend freemail list, heuristics, and company matching.
- Connect to Pipedrive — big project; immediate next focus after V1 HubSpot. Not a V1 requirement.
