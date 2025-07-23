# Context & Information on the Aery Zen codebase

> Last updated: January 29, 2025

This is the frontend of Aery's codebase (codename Zen).
It is part of a Monorepo that includes the backend, as well as other utilities.

## App Context

Aery is a B2B AI SaaS that helps businesses create high-conversion quizzes with just a few clicks.

It offers the following essential features:

- Create quizzes _automatically_ via AI that understands your business and audience.
- Edit quizzes effortlessly with a natural chat-based workflow.
- Deploy quizzes to your website with a simple JS embed, or use our hosted website.
- Use automatic scoring to prioritize leads and focus on the most qualified ones.
- View advanced insights on your quizzes, including conversion rates, top-performing content, and more.
- Sync your leads with your favorite CRM.

## Tech Stack

- Vue 3 with Pinia and TypeScript
- Tailwind v4 CSS for styling
- Pinia Colada for data fetching
- Hono RPC for type-safe API communication
- RSPack for bundling
- Vue Router for routing

## Code Guidelines & Architecture

- **Modular Structure**: The frontend is organized by feature modules located in `apps/client/src/modules`. Each module should contain its own routes, components, Pinia stores, and API definitions (composables).

- **API Communication**: ALL communication with the backend MUST be done through the global, type-safe Hono RPC client.

  - The client instance is exported from `@/modules/core/lib/client.ts`.
  - It is fully typed based on the backend's API routes, providing end-to-end type safety. [You MUST use this client instead of manual `fetch` calls. You should also NEVER cast the response to any type, as the client is fully typed.]

    ```ts
    // WRONG:
    const response = await fetch('/api/foo')
    const data = (await response.json()) as FooType // WRONG

    // CORRECT:
    const data = await client.api.foo.$get() // `data` is typed as `FooType` automatically
    ```

  - **Type Inference**: To maintain separation and security, **never** import types directly from the server's source code or create path **aliases** to it. Instead, infer types directly from the client instance using Hono's `InferRequestType` helper. For example:

    ```ts
    // WRONG:
    import type { FooType } from '../../server/src/modules/foo/foo.types' // importing from server source code
    import type { MyType } from '$/src/modules/my-module/api/my-module.types' // importing from "$" (server alias)

    // CORRECT:
    type MyType = InferRequestType<typeof client.api.route.$post>['json']
    ```

  - **Important**: The client automatically handles session expiry. If a `401 Unauthorized` response is received, it will clear the user's session and redirect to the login page. You do not need to implement this logic yourself.

- **Data Fetching (Pinia Colada)**: [We use Pinia Colada for data fetching, NOT TanStack Vue Query.][memory:4740807079701671999]]

  - API query definitions should be created as Vue composables and live within the `api/` directory of their respective module (e.g., `modules/business-profile/api/useBusinessProfile.ts`).
  - Remember, the **API for Pinia Colada is different from TanStack Query**. They _look_ similar, but are NOT the same. Thus, it is highly probable that you will hallucinate the API.
  - If ever in doubt, check the docs at https://pinia-colada.esm.dev/ or inspect existing composables.
  - NOTE: If you ever try to write Pinia Colada code from scratch (without explicitly using/copying existing code in our project), you will 99.9% of the time get it wrong. In this case, either _study the docs thoroughly_ (explicit web fetch required) or ask the user for help.

- **Styling (Tailwind)**: We use Tailwind v4. All styles are defined in the main `main.css` file. Do NOT create a `tailwind.config.ts` file.

  - **IMPORTANT - Dark Mode Support**: Never use manual color classes like `text-gray-900` or `text-gray-600`. These don't respect dark mode and will make text unreadable. Instead, use the CSS variables defined in `main.css` such as `text-foreground`, `text-muted-foreground`, etc. Always check existing components for proper color usage patterns.
  - **Layout Principles**: Avoid centered text layouts as they're often disruptive (per Refactoring UI principles). Use the established `PageContainer` and `PageHeading` components for consistent layouts across the app.

- **Testing & Docs**: Do NOT create tests or documentation files unless explicitly asked.

## Testing Patterns

### TypeScript and Component Instance Types

When testing Vue components with TypeScript, **NEVER use the `any` type**. Instead, use proper TypeScript patterns:

#### Accessing Component Instance Properties

When you need to access properties returned from a component's setup function in tests:

```ts
// WRONG - Never use any:
const vm = wrapper.vm as any

// CORRECT - Use InstanceType:
const vm = wrapper.vm as InstanceType<typeof TestComponent>
```

Example for testing composables that return mutations or other properties:

```ts
const TestComponent = defineComponent({
  setup() {
    const mutation = useCreateQuiz()
    return { mutation }
  },
  template: '<div>Test</div>',
})

const wrapper = renderComponent(TestComponent)
const vm = wrapper.vm as InstanceType<typeof TestComponent>

// Now TypeScript knows about vm.mutation
expect(vm.mutation).toHaveProperty('mutate')
```

This pattern ensures type safety while avoiding the forbidden `any` type.

## Code Quality Scripts

**Development (applies fixes):**

- `pnpm lint` - Run oxlint + ESLint with fixes
- `pnpm format` - Format with Prettier
- `pnpm check:fix` - Run all checks with fixes

**Validation (no fixes, for CI):**

- `pnpm typecheck` - Vue TypeScript checking
- `pnpm check` - All checks without fixes (lint + format + typecheck)
