# Backend Notes: Publish-Time Validation

We enforce publish-time checks against the shared `@aery/types` validators before writing any immutable Release to the `quizReleases` table.

- Import from `@aery/types`:
  - `validateReleasePayload(payload)` returns `{ ok: true } | { ok: false; errors: string[] }`.
  - `validateSubmissionResult(result)` for runtime submission result validation.

Recommended usage inside mutations:

```ts
import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { validateReleasePayload } from "@aery/types";

export const publishRelease = mutation({
  args: {
    quizId: v.id("quizzes"),
    payload: v.any(),
    version: v.number(),
    publishedAt: v.number(),
    publishedBy: v.id("users"),
  },
  returns: v.id("quizReleases"),
  handler: async (ctx, args) => {
    const validation = validateReleasePayload(args.payload);
    if (!validation.ok) {
      throw new Error(
        `Release payload failed validation:\n` + validation.errors.join("\n"),
      );
    }

    // Only insert when validation passes
    const id = await ctx.db.insert("quizReleases", {
      quizId: args.quizId,
      version: args.version,
      publishedAt: args.publishedAt,
      publishedBy: args.publishedBy,
      payload: args.payload,
    });
    return id;
  },
});
```

Runtime submissions can also be validated (optional) using:

```ts
import { validateSubmissionResult } from "@aery/types";
```

The shared package `@aery/types` is the single source of truth for data shape and business rules. Keep Convex-side schemas permissive on `payload` (use `v.any()`) while relying on the TS validator to block invalid data.

# Welcome to your Convex functions directory!

Write your Convex functions here.
See https://docs.convex.dev/functions for more.

A query function that takes two arguments looks like:

```ts
// convex/myFunctions.ts
import { query } from "./_generated/server";
import { v } from "convex/values";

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
    const documents = await ctx.db.query("tablename").collect();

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
  second: "hello",
});
```

A mutation function looks like:

```ts
// convex/myFunctions.ts
import { mutation } from "./_generated/server";
import { v } from "convex/values";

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
    const id = await ctx.db.insert("messages", message);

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
  mutation({ first: "Hello!", second: "me" });
  // OR
  // use the result once the mutation has completed
  mutation({ first: "Hello!", second: "me" }).then((result) =>
    console.log(result),
  );
}
```

Use the Convex CLI to push your functions to a deployment. See everything
the Convex CLI can do by running `npx convex -h` in your project root
directory. To learn more, launch the docs with `npx convex docs`.
