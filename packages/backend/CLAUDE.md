# Convex best practices

## Schema Definitions

Every table will automatically receive an `_id` and a `_creationTime` field.
Do not define these manually.

When defining indexes:
- the by_creation_time index will be added automatically, do not manually invoke.
- The _creatiomTime field will be appended to every defined index. Do not define it manually.

Examples:

Example 1

```javascript
// WRONG -- Convex automatically appends _creationTime to every table. This will error.
  quiz: defineTable({
    name: v.string(),
    score: v.number(),
    _creationTime: v.timestamp(),
  })
```

Example 2

```javascript
// WRONG -- Convex automatically appends by_creation_time to every table. This will error.
  quiz: defineTable({
    name: v.string(),
    score: v.number(),
  }).index('by_creation_time', ["_creationTime"])
```

Example 3

```javascript
// WRONG -- Convex automatically appends _creationTime to every index. This will error.
  quiz: defineTable({
    name: v.string(),
    score: v.number(),
  }).index('by_score_and_number', ["score", "_creationTime"]),
```

Example 4

```javascript
// Correct
quiz: defineTable({
    name: v.string(),
    score: v.number(),
  }).index('by_score', ["score"])

// And then you can reference '_id', '_creationTime', or 'score' in the `withIndex` query.
```

## Internal Functions

Internal functions are functions that are not exposed to the client.

### Special Case: Functions defined with `_internal`

Prepend a function's name with `_internal` to indicate that **this function will be used in scheduled functions**. This means when calling this function, you should perform all auth checks ahead of time and pass in the user's ID as an argument.

See the section below for more details.

## Auth and Internal Functions

In Convex, we usually get the user's auth state via the `ctx.auth.getUserIdentity()` function.

There is one exception to this rule: Scheduled Functions.

Scheduled Functions do not receive the `auth` context of the user that scheduled it. This is because since scheduled functions can be called in the future, there is no guarantee that the user will still be authenticated.

If you need to call an internal function from a scheduled function, you will need to pass in the user's ID as an argument, and do all auth checks ahead of time.

## Testing

We use `vitest` and `convex-test` to test our backend.

The library exports a convexTest function which should be called at the start of each of your tests. The function returns an object which is by convention stored in the t variable and which provides methods for exercising your Convex functions.

### Basics

```typescript
import { convexTest } from "convex-test";
import { test } from "vitest";
import schema from "./schema";

test("some behavior", async () => {
  const t = convexTest(schema);
  // use `t` by calling queries and mutations directly...
  const x = await t.query(api.myFunctions.myQuery, { a: 1, b: 2 });
  const y = await t.query(internal.myFunctions.internalQuery, { a: 1, b: 2 });
  const z = await t.mutation(api.myFunctions.mutateSomething, { a: 1, b: 2 });
  const w = await t.mutation(internal.myFunctions.mutateSomething, { a: 1 });
  const u = await t.action(api.myFunctions.doSomething, { a: 1, b: 2 });
  const v = await t.action(internal.myFunctions.internalAction, { a: 1, b: 2 });

  // ...or byusing `t.run` to directly setup the database and its state
  const firstTask = await t.run(async (ctx) => {
    await ctx.db.insert("tasks", { text: "Eat breakfast" });
    return await ctx.db.query("tasks").first();
  });
  expect(firstTask).toMatchObject({ text: "Eat breakfast" });
});
```

### Auth

```typescript
test("authenticated functions", async () => {
  const t = convexTest(schema);

  const asSarah = t.withIdentity({ name: "Sarah" });
  await asSarah.mutation(api.tasks.create, { text: "Add tests" });

  const sarahsTasks = await asSarah.query(api.tasks.list);
  expect(sarahsTasks).toMatchObject([{ text: "Add tests" }]);

  const asLee = t.withIdentity({ name: "Lee" });
  const leesTasks = await asLee.query(api.tasks.list);
  expect(leesTasks).toEqual([]);
});
```

### HTTP Endpoints

To test `http.ts` files and http routers by convex, just use t.fetch

```typescript
import { convexTest } from "convex-test";
import { test } from "vitest";

test("functions", async () => {
  const t = convexTest();
  const response = await t.fetch("/some/path", { method: "POST" });
});
```

## Convex Backend Guidelines

### Convex Runtime vs Node.js

Convex functions run in one of two runtimes:

1. **Default Convex Runtime** (preferred) - Custom JavaScript runtime similar to Cloudflare Workers
2. **Node.js Runtime** (opt-in only when needed) - Via `"use node"` directive

**Default Runtime Benefits:**
- ✅ No cold starts (always ready)
- ✅ Latest web JavaScript standards (V8-based, like Chrome)
- ✅ Low overhead database access
- ✅ Supports most npm libraries designed for browsers/Deno/Cloudflare Workers

**Available Web APIs in Default Runtime:**
```typescript
// ✅ Crypto (Web Crypto API)
crypto.randomUUID()
crypto.subtle.digest()

// ✅ Encoding
TextEncoder, TextDecoder, atob, btoa

// ✅ Streams
ReadableStream, WritableStream, TransformStream

// ✅ Network (in actions only)
fetch(), Request, Response, Headers

// ✅ Environment
process.env  // Available as web standard global

// ✅ Data structures
Blob, File, FormData

// ✅ Time and randomness (deterministic in queries/mutations)
Date.now(), Math.random()
```

**Common Libraries That Work Without Node.js:**
- ✅ Vercel AI SDK (`ai` package)
- ✅ Stripe SDK (`stripe` package)
- ✅ Zod validation (`zod` package)
- ✅ Most browser-compatible npm packages

**When You MUST Use Node.js (`"use node"`):**
- ❌ Native bindings (e.g., `sharp` for image processing)
- ❌ Node.js-specific Buffer operations (e.g., Stripe webhook signature verification)
- ❌ Filesystem access (`fs` module)
- ❌ Node.js-only APIs not available in web standards

**Critical Rules:**
1. **ONLY action files** (files containing `action` or `internalAction`) should have `"use node"`
2. **Utility files** (like `lib/env.ts`, `lib/ai.ts`) should NOT have `"use node"` — they're bundled based on what imports them

**Example: Legitimate Node.js usage**
```typescript
// This file REQUIRES Node.js runtime ("use node") because:
// - Sharp library uses native C++ bindings for image processing
// - Buffer is needed for binary data manipulation
// This file must only be imported by other action files with "use node"
'use node';

import sharp from 'sharp';
import { action } from './_generated/server';

export const processImage = action({
  // ... implementation
});
```

**Example: Unnecessary Node.js usage (DON'T DO THIS)**
```typescript
// ❌ BAD - Don't use "use node" here
'use node';

import { AIClient } from '@aery/ai';
import { env } from './env';

// This doesn't need Node.js - AI SDK works in default runtime
export const ai = new AIClient({ apiKey: env.OPENROUTER_API_KEY });
```

### Critical Patterns

**Function Syntax:** ALWAYS use new Convex function syntax with validators:

```typescript
export const myQuery = zQuery({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Implementation
  },
});
```

**Function Types:**
- Public API: `zQuery`, `zMutation`, `zAction`
- Internal/private: `zInternalQuery`, `zInternalMutation`, `zInternalAction`

As much as possible, do not use convex's `query` and functions. Use the zod-compatible `z-functions` and provide zod objects and primitives as args.

**Validators:** Always include `args`.

**CRITICAL: Do NOT use `returns` validators** unless you have an extremely strong reason:

Convex automatically infers return types from your handler's return value. Manually typing `returns` is:
- ❌ A DRY violation (duplicates schema/types you already defined)
- ❌ More work to maintain
- ❌ Error-prone (can drift from actual handler return type)

**Only use `returns` when:**
1. TypeScript cannot infer the return type (e.g., circular references in handler logic)
2. You need extra-safe runtime validation of the returned object (rare)

**Examples:**

```typescript
// ✅ GOOD - Let Convex auto-infer
export const getUser = query({
  args: { id: v.id('users') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// ❌ BAD - Manually typing the entire return schema
export const getUser = query({
  args: { id: v.id('users') },
  returns: v.union(
    v.object({
      _id: v.id('users'),
      name: v.string(),
      // ... 50 more lines duplicating the schema
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// ❌ EVEN WORSE - Using v.any()
export const getUser = query({
  args: { id: v.id('users') },
  returns: v.any(), // Defeats the purpose of type safety!
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});
```

**Calling Functions:**
- Use function references from `api` (public) or `internal` (private) objects
- Example: `await ctx.runQuery(api.quizzes.get, { id })`
- When calling within same file, add type annotation: `const result: string = await ctx.runQuery(...)`

**Queries:**
- Do NOT use `.filter()` — define indexes and use `.withIndex()` instead
- Use `.unique()` for single document (throws if multiple)
- Do NOT use `.delete()` on queries — use `.collect()` then iterate

**Schema:**
- Define in `convex/schema.ts`
- System fields `_id` and `_creationTime` are auto-added
- Name indexes descriptively: `by_field1_and_field2` for `['field1', 'field2']`

**HTTP Endpoints:**
- Defined in `convex/http.ts` with `httpRouter()` and `httpAction()`
- Paths are exact as specified (e.g., `/api/someRoute`)

**Filenames**

Convex files **cannot** have hyphens or special characters in their names.
Only underscores and alphabet is allowed.
