# CLAUDE.md (apps/web)

This package contains the authenticated dashboard and editor UI for Aery.
It uses React Router v7, the shared UI library in `packages/ui`, and Convex for
queries, mutations and actions. Code is TypeScript-first and follows the codebase
conventions in the root `CLAUDE.md` with an emphasis on minimal surface area,
clear state management, and strict types.

## Typing Convex Functions in React

When typing hooks returned by Convex React, prefer the exported generic helper
types over `ReturnType<...>` tricks:

- Mutations: use `ReactMutation<typeof api.module.mutations.fn>`.
  Example:

  ```ts
  import type { ReactMutation } from 'convex/react';
  import { api } from '@aery/backend/_generated/api';

  type SaveDraft = ReactMutation<typeof api.quizzes.mutations.upsertDraft>;
  ```

- Actions: use `ReactAction<typeof api.module.actions.fn>`.
  Example:

  ```ts
  import type { ReactAction } from 'convex/react';
  import { api } from '@aery/backend/_generated/api';

  type Generate = ReactAction<typeof api.runtime.actions.generateQuizResult>;
  ```

These types mirror what `useMutation` and `useAction` return, and keep signatures
aligned with the generated API without resorting to `ReturnType`. They also carry
the correct argument and return value inference from the function reference.

## Referencing Server Return Types

When you need the resolved return type of a Convex function (not the React hook),
use `FunctionReturnType` from `convex/server`:

```ts
import type { FunctionReturnType } from 'convex/server';
import { api } from '@aery/backend/_generated/api';

type QuizDetail = FunctionReturnType<typeof api.quizzes.queries.getQuizDetail>;
```

This is useful for typing data structures returned from queries in UI components
and helpers without duplicating response shapes. Avoid `any` and avoid manual
schemas when the generated API can be leveraged.

