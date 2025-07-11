# Authentication Overview

**Summary:** We integrate WorkOS SSO with our own application database and use an HTTP-only session cookie (`wos-session`) to secure API routes. All `/api/*` endpoints are protected by `authGuard`, which validates or refreshes the WorkOS session and ensures an active business profile per user. The Vue client leverages a Pinia store (`useAuth`) to manage authentication state and delegates login/logout redirects to the server’s `/auth/*` routes.

## Server-Side Flow

### Auth Endpoints (Unauthenticated)

- **GET /auth/login?redirect_uri=…**: Redirects the browser to WorkOS SSO.
- **GET /auth/callback**: Exchanges the code for a sealed session, upserts or creates a `User` in the database, initializes a business profile if missing, sets the `wos-session` cookie, then redirects back to the app.
- **GET /auth/logout**: Revokes the WorkOS session, clears the `wos-session` cookie, clears the active business profile entry in Redis, and redirects to WorkOS’s global logout page.

### authGuard Middleware

- Applied globally to all routes under `/api/*`.
- Reads the `wos-session` cookie and loads it via the WorkOS SDK.
- Calls `authenticate()` (with a silent `refresh()` on expiration) or throws an `AuthError` (and clears the cookie) on failure.
- Fetches our local `User` record by `workosId` and sets in Hono context:
  - `user`: the Prisma user model
  - `sessionId`: the WorkOS session ID
- Calls `ensureActiveBusinessProfileId()`, which:
  - Checks Redis for an existing active profile key scoped to `sessionId`.
  - If missing, invokes `BusinessProfileService.findOrCreateForUser()`, then caches the result in Redis.
  - Guarantees every authenticated request has an `activeBusinessProfileId` for data scoping.

### Context Injection

- `contextMiddleware` runs before auth, injecting shared bindings:
  - `prisma`, `redis`, `logger`, `env`, `cron`, `worker`, `llms`
  - A unique `requestId` per request

## Client-Side Flow

### Initialization

- In `main.ts`, before mounting, the app calls `useAuth().initialize()`.
- A custom fetch wrapper intercepts any `401 Unauthorized` response, clears the Pinia auth store, and triggers a redirect to login.

### Auth Store (`useAuth`)

- **State:**
  - `user`, `sessionId`, `businessProfiles`, `activeBusinessProfileId`, `isInitialized`
- **Getters:**
  - `isAuthenticated` ⇒ `user !== null`
  - `activeBusinessProfile` ⇒ lookup in `businessProfiles` by ID
- **Actions:**
  - `redirectToLogin(redirectPath?)` ⇒ Builds a URL via `client.auth.login.$url()` (adds `redirect_uri`) and sets `window.location.href`.
  - `initialize()` ⇒ Calls `client.api.me.$get()`, populates state on success or redirects on failure.
  - `logOut()` ⇒ Redirects browser to `client.auth.logout.$url()`, which logs out on the server and redirects via WorkOS.
  - `setActiveBusinessProfile(id)` ⇒ `POST /api/business-profile/:id/set-active`, updates the local store, and invalidates all queries for the new context.

### API Client Endpoints

- `client.api.me.$get()` ⇒ Retrieves `{ user, sessionId, activeBusinessProfileId, businessProfiles }`.
- `client.auth.login.$url()` ⇒ Generates `GET /auth/login` URL.
- `client.auth.logout.$url()` ⇒ Generates `GET /auth/logout` URL.
