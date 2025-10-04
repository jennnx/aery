# Signup Plan Prefill Follow-up

## Immediate TODOs

1. **Set the shared create-account URL**
   - Populate `VITE_AERYS_CREATE_ACCOUNT_URL` in every environment (local `.env`, Vercel for `apps/marketing` and `apps/web`, and Turbo global env) so the marketing CTAs resolve to the correct WorkOS-powered signup page instead of falling back to `NEXT_PUBLIC_APP_URL`.
2. **Verify marketing CTA permutations**
   - Confirm that each pricing tier uses the correct `plan` slug (`launch`, `pro`, `scale`) and that both monthly (`month`) and yearly (`year`) intervals reach the create-account page with the right query params from `getCreateAccountUrl`.
3. **End-to-end test the onboarding shortcut**
   - Click each pricing CTA, ensure WorkOS auth kicks in, and observe that the callback page immediately creates a checkout session via `createCheckoutSession` when `planTier` is unset, skipping `/pricing` when the selection is present.
4. **Capture analytics/source attribution**
   - If marketing needs source tracking, pass `source` into `getCreateAccountUrl` so downstream onboarding can distinguish signup funnels using the preserved query param.

## WorkOS Dashboard Changes

No dashboard configuration changes are required. The existing WorkOS project already handles the `state` payload sent via `signIn({ state })`, and the SPA persists the plan selection in `sessionStorage` during the redirect loop. Just ensure the existing redirect URI remains registered so AuthKit can deliver the callback.
