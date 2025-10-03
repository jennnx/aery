## Backend Permissions

This repo uses a simple, lightweight authorization model that is easy to reason about and apply consistently across Convex queries, mutations, actions, and HTTP endpoints.

### Industry models (overview)

- **ACL (Access Control Lists)**: Per-resource lists of principals allowed to perform operations. Fine-grained but heavy to maintain.
- **RBAC (Role-Based Access Control)**: Users are assigned roles (e.g., admin, editor); permissions granted to roles. Simple for coarse policies.
- **ABAC (Attribute-Based Access Control)**: Policies based on attributes of user, resource, and context. Flexible but complex.
- **ReBAC (Relationship-Based Access Control)**: Permissions based on graph relationships (e.g., owner, member of group). Powerful, higher complexity.
- **Capability-based**: Bearer tokens grant specific capabilities. Great for delegation; requires careful token lifecycle.
- **Owner-based**: Resource stores an `ownerId` and only the owner (or admins) can access. Very simple.

### Our choice: Owner-based with admin override

- Each business object stores `userId` as the canonical owner (WorkOS subject, e.g. `workos:...`).
- Default policy: only the owner can read/update their resources.
- Admin override: users whose email is found in `ADMIN_EMAILS` env (comma‑separated) are treated as admins and bypass owner checks.

This is “good enough” for our app today and keeps server functions short and predictable. If we need richer policies later, we can evolve to scoped roles per resource.

### Implementation

Helpers live in `packages/backend/convex/users/`:

- `ownership.ts`:

  - `ensureBusinessProfileOwnedBy(ctx, businessProfileId, ownerId)`
  - `ensureQuizOwnedBy(ctx, quizId, ownerId)`
  - `getOwnedBusinessProfileOrNull(ctx, businessProfileId, ownerId)`
  - `getOwnedQuizOrNull(ctx, quizId, ownerId)`

- `permissions.ts`:
  - `isAdmin(user)` and `requireAdmin(ctx)`
  - `requireOwnerOrAdminForQuiz(ctx, quizId)`
  - `requireOwnerOrAdminForBusinessProfile(ctx, businessProfileId)`
  - `getHttpUserOrNull(ctx)` for HTTP routes

Environment variable for admin override:

- `ADMIN_EMAILS="alice@example.com,bob@example.com"`

### How to use in server code

- Queries/Mutations:

  - Call `requireAuth(ctx)` to load the user.
  - Use `getOwned...OrNull` to gate and return `null` on unauthorized, or `ensure...OwnedBy` to throw.
  - For superusers, use `requireOwnerOrAdminFor...` to allow admins.

- Actions:

  - Actions don’t have DB access; call internal queries/mutations which already use the helpers above.

- HTTP endpoints:
  - Use `getHttpUserOrNull(ctx)` at the top; return `401` if unauthenticated.

### Examples

Check ownership and return `null` when unauthorized:

```ts
const user = await requireAuth(ctx);
const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
if (!quiz) return null;
```

Allow owner or admin:

```ts
await requireOwnerOrAdminForQuiz(ctx, args.quizId);
```

HTTP route with auth:

```ts
const user = await getHttpUserOrNull(ctx);
if (!user) return new Response('Unauthorized', { status: 401 });
```

### Notes

- Use WorkOS subject (`workosUserId`) as canonical owner id.
- Keep checks in the same server function as the data access.
- Prefer indexes over filters for DB queries, per Convex best practices.
