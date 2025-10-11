# Convex best practices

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
