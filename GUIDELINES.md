## Codebase Guidelines

### Common scripts

- **Build**: compile all packages
  - `pnpm -w build`
- **Dev**: start all dev processes (Vite, Convex, etc.)
  - `pnpm -w dev`
- **Lint**: run ESLint across the repo
  - `pnpm -w lint`
- **Format**: run Prettier (ts, tsx, md)
  - `pnpm -w format`
- **Types**: typecheck via Turborepo (calls each package's `check-types`)
  - `pnpm -w types`
- **Check-fix**: lint with auto-fix, format, then typecheck
  - `pnpm -w check-fix`

Run these from the repo root.

### Always finalize with check-fix

- At the end of every workflow (feature, fix, refactor, doc), run:
  - `pnpm -w check-fix`
- This ensures auto-fixes are applied, formatting is consistent, and type checks pass before opening a PR or committing.

### Use useHooks for utilities

- Prefer the `@uidotdev/usehooks` library for common React utility hooks instead of writing ad‑hoc versions.
- Examples you can use when needed:
  - `useDebounce` for debounced state/side effects
  - `useLocalStorage` / `useSessionStorage` for client persistence
  - `useNetworkState` for online/offline awareness
  - `usePrevious`, `useTimeout`, `useInterval` for common patterns

### Convex reference: concurrency, consistency, and retries

Our app uses Convex for its database and backend. This means we get a lot of benefits out of the box for free, but must also adapt our mental models.

- **Core guarantees**

  - **Serializable mutations**: Each `mutation` is an atomic, serializable transaction.
  - **Consistent queries**: `query` runs on a snapshot and re‑runs reactively on data changes.
  - **Automatic conflict retries**: Racing mutations are retried with a fresh snapshot—no manual locks needed.

- **Concurrent writes**

  - Do "check → compute → write" inside a single `mutation`.
  - Keep mutations deterministic; rely on Convex to retry on conflicts.

- **Side effects**

  - External I/O goes in an `action`. If pairing with DB writes, do I/O in the `action`, then call a `mutation` to persist.

- **Idempotency & constraints**

  - Use idempotency keys (request/event ID) to make replays no‑ops.
  - Enforce uniqueness inside one `mutation` backed by an index.

- **Real‑time**

  - Client subscriptions re‑run queries after relevant writes; avoid manual cache invalidation.

- **Performance**
  - Design queries around indexes; avoid unbounded scans. Keep mutations short; move long I/O to actions.
