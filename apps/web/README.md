# Web App

## Testing

We use Vitest + Testing Library for unit/integration tests.

### Installed

Already added in this repo:

- `vitest`
- `@testing-library/react`
- `@testing-library/user-event`
- `@testing-library/jest-dom`
- `jsdom`

```ts
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@aery/ui": path.resolve(__dirname, "../../packages/ui/src"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
```

### Scripts

- Run all tests:
  - `pnpm --filter web test`
- Watch mode:
  - `pnpm --filter web test:watch`
- UI mode:
  - `pnpm --filter web test:ui`

### Testing the `useQuizDraft` hook

Recommended plan:

1. Render a test component that calls `useQuizDraft(quizId)` and exposes state and status.
2. Mock Convex hooks (`useQuery`, `useMutation`) to control `getDraft` and `upsertDraft` responses.
3. Assertions:
   - Hydrates initial state from server (or localStorage when newer).
   - After local edits, a debounced local snapshot is written (~10s) without server calls.
   - Server autosave runs on the 30s tick, sets status to `saving` then `saved`, updates `lastSavedAt`, and clears `dirty`.
   - Validation errors from `upsertDraft` set `status = "error"` and preserve `dirty`.
   - Transient errors trigger retries with backoff without blocking typing.
   - `forceSave()` triggers an immediate save and sets `saved` on success.

Use Vitest timers (`vi.useFakeTimers()` / `vi.advanceTimersByTime`) to assert debounce/autosave, and `vi.spyOn` to intercept Convex calls.
