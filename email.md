## Transactional email plan (Aery-specific)

Auth-related emails are sent by WorkOS. Subscription/billing emails are sent by Stripe. This plan specifies additional, Aery-only product emails layered on top, focused on quiz creation, publishing, and runtime outcomes.

### Principles

- Keep scope to Aery product moments; do not duplicate WorkOS/Stripe communications.
- Keep messages short, actionable, and timely. Always include a single primary CTA back to the app.
- Localize using the user’s preferred locale when available.

### Email matrix (Aery-only)

1. Onboarding nudges (Aery-only, not auth)

- **Complete Your First Publish** (nudge)
  - Trigger: quiz created but not published after N hours
  - Purpose: encourage first activation
  - Recipient: creator
  - Content: progress recap, CTA to editor
- **Embed Your Quiz** (nudge)
  - Trigger: published but zero runtime views after N hours
  - Purpose: prompt to share or embed
  - Recipient: creator
  - Content: hosted link, embed snippet/docs, CTA

2. Weekly Summaries

### Operational notes

- Respect notification preferences (toggle per email type). Critical failures may bypass preferences.
- Deduplicate on `email_type + quiz_id + release_id + submission_id` where relevant.
- Track `Email Sent` / `Email Suppressed` / `Email Failed` to PostHog with `email_type`, `recipient_user_id`, `quiz_id`, `release_id`, and provider message id.

### Infrastructure

- Provider: Resend (transactional).
- Environment variables: `RESEND_API_KEY` (Convex + local dev).
- Authenticated sender domain: `tryaery.con` (default from address: `Aery <notifications@tryaery.con>`).
