# Auth Architecture (WorkOS AuthKit + Convex + App User)

This document explains our new authentication flow, the separation of concerns, and how to integrate it in the app.

## Summary

We explicitly separate three concerns:

1. WorkOS user (AuthKit) — “Is there a WorkOS user?”
2. Convex auth — “Is the Convex backend currently authenticated with a valid token?”
3. App user — “Does our `users` table contain a row and an active business profile for this user?”

The client uses Convex’s auth state as the source of truth for when to mount protected queries. Provisioning of our app user and active profile is idempotent and handled server‑side.

## WorkOS/AuthKit specifics

- For SPAs without a custom AuthKit API domain, use `devMode={true}` on `AuthKitProvider` so refresh tokens are stored in localStorage (less secure, but required to enable refresh without a custom domain).
- In production, the recommended secure setup is a custom AuthKit API domain (`apiHostname` prop) so the HttpOnly refresh cookie works cross‑origin.
- We set `onRefreshFailure` to trigger `signIn()` automatically to avoid hanging UIs after idle.

Provider snippet (apps/web/src/main.tsx):

```tsx
<AuthKitProvider
  clientId={import.meta.env.VITE_WORKOS_CLIENT_ID}
  redirectUri={import.meta.env.VITE_WORKOS_REDIRECT_URI}
  devMode={true}
  onRefreshFailure={({ signIn }) => { void signIn(); }}
>
  <ConvexProviderWithAuthKit client={convex} useAuth={useAuth}>
    {/* app */}
  </ConvexProviderWithAuthKit>
</AuthKitProvider>
```

## Backend design

Helpers (operate on `MutationCtx`, not nested mutation calls):

- `ensureAppUser(ctx)` — Idempotently create our `users` row for the current WorkOS identity; returns `{ convexUserId, isOnboarded }`.
- `ensureActiveBusinessProfileFor(ctx, { user? })` — Idempotently ensure the user has a non‑deleted active business profile; returns `activeBusinessProfileId`.

Bootstrap mutation:

- `bootstrapAuth` — Calls both helpers in one transaction; returns `{ convexUserId, activeBusinessProfileId, isOnboarded }`.

Read query:

- `authState` — Read‑only aggregator returning `{ convexUserId, activeBusinessProfileId, activeBusinessProfile, planTier, subscriptionStatus, isOnboarded } | null`. Returns `null` if Convex isn’t authenticated or the app user doesn’t exist yet.

Files:

- `packages/backend/convex/users/utils.ts`: `ensureAppUser`, `ensureActiveBusinessProfileFor`
- `packages/backend/convex/users/mutations.ts`: `bootstrapAuth`, (legacy `syncUser` retained for compatibility)
- `packages/backend/convex/users/queries.ts`: `authState`

## Frontend design

Orchestrator hook:

- `useAppAuth()` (apps/web/src/hooks/use-app-auth.ts) — Computes a simple state machine and calls `bootstrapAuth()` exactly once when Convex is authenticated and `authState` is `null`.

States:

- `loading` — Waiting for WorkOS/Convex or pending bootstrap
- `unauthenticated` — Convex not authenticated
- `onboarding` — App user exists but not onboarded
- `no-plan` — App user exists, no active plan
- `authenticated-and-ready` — App user exists, onboarded, and has a plan

Custom gates:

- `apps/web/src/routes/auth-gates.tsx` — `<Unauthenticated>`, `<Loading>`, `<Onboarding>`, `<NoPlan>`, `<Ready>` render children only when the orchestrator reports the corresponding state.

Example usage in a route component:

```tsx
import { Loading, Unauthenticated, Onboarding, NoPlan, Ready } from '@/routes/auth-gates';

export default function Page() {
  return (
    <>
      <Loading>{/* Spinner */}</Loading>
      <Unauthenticated>{/* Sign-in or splash */}</Unauthenticated>
      <Onboarding>{/* Onboarding flow */}</Onboarding>
      <NoPlan>{/* Pricing flow */}</NoPlan>
      <Ready>{/* Actual app content */}</Ready>
    </>
  );
}
```

Or with the hook directly:

```tsx
import { useAppAuth } from '@/hooks/use-app-auth';

const { status, convexUserId, activeBusinessProfileId } = useAppAuth();
if (status === 'loading') return <Spinner/>;
```

## Integration tips

- Keep `devMode={true}` until a custom AuthKit API domain is provisioned; add your app origins to the WorkOS Sessions CORS allowlist.
- Don’t call `syncUser` from the client. Rely on the `bootstrapAuth` pattern in the orchestrator.
- Avoid nested mutations. Use helpers that accept `MutationCtx` for any create/ensure logic.
- Prefer gating or “skip” queries until Convex is authenticated to prevent 401s.
- Legacy components can gradually migrate to the new gates/hooks; we don’t need to rewire every callsite immediately.

## Troubleshooting

- “Missing refresh token” in console: For SPAs without a custom AuthKit API domain, you must set `devMode={true}`. With a custom domain, set `apiHostname` so the HttpOnly refresh cookie can be set/sent. Also verify your CORS allowlist in the WorkOS dashboard.
- Idle return shows spinner forever: Ensure Convex is authenticated (via `useConvexAuth()`), then `useAppAuth` should bootstrap once; otherwise check `onRefreshFailure` is configured to re‑initiate sign‑in.


