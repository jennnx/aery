# Backend Notes: Publish-Time Validation

We enforce publish-time checks against the shared `@aery/types` validators before writing any immutable Release to the `quizReleases` table.

- Import from `@aery/types`:
  - `validateReleasePayload(payload)` returns `{ ok: true } | { ok: false; errors: string[] }`.
  - `validateSubmissionResult(result)` for runtime submission result validation.

Recommended usage:

Use the Draft lifecycle + publish/activate APIs under `quizzes/`:

```ts
import { api } from './_generated/api';

// Queries
const draft = await ctx.runQuery(api.quizzes.queries.getDraft, { quizId });

// Mutations
// 1) Save draft via upsert
const upsertRes = await ctx.runMutation(api.quizzes.mutations.upsertDraft, {
  quizId,
  payload,
});
// 2) Read back the canonical server value
const latestDraft = await ctx.runQuery(api.quizzes.queries.getDraft, {
  quizId,
});

// 3) Publish using exact timestamp equality to prevent races
const publishRes = await ctx.runMutation(api.quizzes.mutations.publishDraft, {
  quizId,
  expectedUpdatedAt: latestDraft?.updatedAt,
});

const activateRes = await ctx.runMutation(
  api.quizzes.mutations.activateRelease,
  {
    quizId,
    releaseId,
  }
);

// 4) Deactivate (turn off) the quiz by clearing active release
const deactivateRes = await ctx.runMutation(
  api.quizzes.mutations.deactivateQuiz,
  { quizId }
);
```

Runtime submissions can also be validated (optional) using:

```ts
import { validateSubmissionResult } from '@aery/types';
```

The shared package `@aery/types` is the single source of truth for data shape and business rules. Keep Convex-side schemas permissive on `payload` (use `v.any()`) while relying on the TS validator to block invalid data. `publishDraft` performs strict validation via `validateReleasePayload` before inserting a Release.

## Auth model (WorkOS + Convex)

- Identity comes from WorkOS and is read server‑side via `ctx.auth.getUserIdentity()`.
- Use `requireAuth(ctx)` from `users/utils` at the top of any query/mutation that requires a user. It returns our rich `User` type (with `convexUserId`, `workosUserId`, `isOnboarded`, etc.) or throws.
- For optional auth, use `auth(ctx)` which returns `User | null`.
- Never trust client‑provided IDs; fetch the resource and verify ownership (use helpers like `ensureQuizOwnedBy(ctx, quizId, user.workosUserId)`).
- Keep authorization checks in the same server function as the data access.

The WorkOS subject (`workosUserId`) is the canonical identifier for user ownership across tables. The Convex-generated id (`convexUserId`) is only used when you need to reference the `users` table itself.

Example:

```ts
import { query } from '../_generated/server';
import { v } from 'convex/values';
import { requireAuth } from '../users/utils';
import { ensureQuizOwnedBy } from '../users/ownership';

export const getDraft = query({
  args: { quizId: v.id('quizzes') },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);
    return await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz_id', q => q.eq('quizId', args.quizId))
      .first();
  },
});
```

## Authorization helpers

- Owner-based checks live in `users/ownership.ts` and `users/permissions.ts`.
- Use `getOwnedQuizOrNull`, `getOwnedBusinessProfileOrNull` to return `null` when unauthorized.
- Use `ensureQuizOwnedBy`, `ensureBusinessProfileOwnedBy` to throw for unauthorized.
- Use `requireOwnerOrAdminForQuiz` or `requireOwnerOrAdminForBusinessProfile` to allow admin override.
- For HTTP routes, call `getHttpUserOrNull(ctx)` and return 401 when unauthenticated.

Admin emails can be configured via `ADMIN_EMAILS` (comma‑separated).

# Welcome to your Convex functions directory!

Write your Convex functions here.
See https://docs.convex.dev/functions for more.

A query function that takes two arguments looks like:

```ts
// convex/myFunctions.ts
import { query } from './_generated/server';
import { v } from 'convex/values';

export const myQueryFunction = query({
  // Validators for arguments.
  args: {
    first: v.number(),
    second: v.string(),
  },

  // Function implementation.
  handler: async (ctx, args) => {
    // Read the database as many times as you need here.
    // See https://docs.convex.dev/database/reading-data.
    const documents = await ctx.db.query('tablename').collect();

    // Arguments passed from the client are properties of the args object.
    console.log(args.first, args.second);

    // Write arbitrary JavaScript here: filter, aggregate, build derived data,
    // remove non-public properties, or create new objects.
    return documents;
  },
});
```

Using this query function in a React component looks like:

```ts
const data = useQuery(api.myFunctions.myQueryFunction, {
  first: 10,
  second: 'hello',
});
```

A mutation function looks like:

```ts
// convex/myFunctions.ts
import { mutation } from './_generated/server';
import { v } from 'convex/values';

export const myMutationFunction = mutation({
  // Validators for arguments.
  args: {
    first: v.string(),
    second: v.string(),
  },

  // Function implementation.
  handler: async (ctx, args) => {
    // Insert or modify documents in the database here.
    // Mutations can also read from the database like queries.
    // See https://docs.convex.dev/database/writing-data.
    const message = { body: args.first, author: args.second };
    const id = await ctx.db.insert('messages', message);

    // Optionally, return a value from your mutation.
    return await ctx.db.get(id);
  },
});
```

Using this mutation function in a React component looks like:

```ts
const mutation = useMutation(api.myFunctions.myMutationFunction);
function handleButtonPress() {
  // fire and forget, the most common way to use mutations
  mutation({ first: 'Hello!', second: 'me' });
  // OR
  // use the result once the mutation has completed
  mutation({ first: 'Hello!', second: 'me' }).then(result =>
    console.log(result)
  );
}
```
