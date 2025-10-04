# Testing proposal

## 1. Current state review

### Monorepo overview

- **Workspaces**: Turborepo with apps (`apps/web`, `apps/hosted`, `apps/marketing`) and shared packages (`packages/backend`, `packages/ai`, `packages/quiz-ui`, `packages/ui`, `packages/types`, etc.). The Convex backend lives under `packages/backend/convex`, and React frontends consume those functions through generated APIs.
- **Shared types & validation**: `@aery/types` provides Zod-based validators (e.g. release payload validation, onboarding schemas) consumed by Convex mutations and front-end forms. Any schema changes ripple across backend publish-time validation and runtime rendering.
- **State management**: The web app uses React Router v7, Zustand stores (`useQuizDraftStore`, `useEditorStore`), and a custom persistence layer (`useQuizPersistence`, `useRegisterSaver`). Hosted runtime uses Zustand as well, plus shared UI primitives from `@aery/quiz-ui`.
- **AI / async flows**: Convex actions under `packages/backend/convex` orchestrate long-running quiz creation, research pack generation, and email handling. `packages/ai` wraps provider clients, prompt builders, and moderation policies.

### Existing testing footprint

- **Convex**: Only `packages/backend/convex/quizzes/validate.test.ts` exists, covering a narrow happy path for release validation.
- **Frontends**: `apps/web` has a single placeholder React Testing Library test. No coverage for hosted runtime or marketing app.
- **Shared packages**: `@aery/types/test` includes validator tests, but there is no automation around AI prompts, quiz UI components, or utility libraries.
- **CI**: No workflows present for running tests; `package.json` exposes `pnpm test` via Turbo, but nothing enforces it.

### Risk assessment

- **Quiz lifecycle** (draft autosave, publish validation, release activation, deactivation) mixes Convex mutations, client autosave hooks, and shared validators. Regression risk is high because small changes in schema or autosave cadence can break publish or persistence.
- **Onboarding flow** depends on WorkOS identities, business profile ownership helpers, AI idea generation, and staged UIs. Without coverage we risk shipping flows that fail when WorkOS or Convex identities differ.
- **Hosted runtime** must render published releases correctly, enforce branching logic, and call AI summarization. Bugs here directly affect lead capture.
- **AI prompt builders** (quiz ideas, research packs) and moderation flows are logic-heavy with string assembly and guardrails; they are currently untested.
- **File uploads & email hooks** rely on Convex storage and third-party APIs; failure modes would only surface in production.
- **Zustand stores / hooks** implement non-trivial debouncing and optimistic persistence. Breakage would silently lose draft data.

## 2. Testing goals & principles for a lean team

1. **Catch regressions in core revenue flows** (onboarding, quiz creation/publish, hosted quiz completion) without slowing iteration.
2. **Favor fast, deterministic tests** that run locally and in CI <2 minutes.
3. **Co-locate tests with features** to keep ownership clear; use feature-focused fixtures and builders.
4. **Automate feedback** via a single GitHub Actions workflow triggered on PRs.
5. **Keep infrastructure minimal**: use Vitest (already in repo) for unit/integration, Playwright for end-to-end, and Convex’s `convex-test` for backend logic; avoid standing up extra services unless necessary.

## 3. Tooling & infrastructure recommendations

### 3.1 Vitest workspace configuration

- Create a root `vitest.workspace.mts` to fan out per-package configs. Example structure:
  ```ts
  export default [
    'packages/backend/vitest.config.mts',
    'apps/web/vitest.config.mts',
    'apps/hosted/vitest.config.mts',
    'packages/types/vitest.config.mts',
  ];
  ```
- **Convex backend**: Follow Convex docs—edge runtime environment, inline `convex-test`, enable fake timers.
- **React apps**: Use `jsdom` environment, register Testing Library matchers, and configure path aliases from Vite/tsconfig.
- **Shared libraries**: Default node environment for pure utilities.

### 3.2 Convex testing setup

- Add `convex-test` and `@edge-runtime/vm` as devDependencies in `packages/backend` (Convex guidance).
- Provide `convex/test.setup.ts` exporting `modules = import.meta.glob('./**/*.ts', { eager: false })` if the Convex directory layout deviates, then pass to `convexTest(schema, modules)`.
- Establish helpers:
  - `makeAuthedTestUser(t, overrides?)` returning `t.withIdentity({ ... })` with seeded business profile & quiz.
  - `seedDraft(t, overrides)` to hydrate mock DB with quiz drafts.
  - `mockFetchAI(response)` to stub AI provider calls via `vi.stubGlobal('fetch', ...)`.

### 3.3 Front-end testing conventions

- Introduce `setupTests.ts` per app to register `@testing-library/jest-dom` and stub global fetch/Web APIs.
- Use [React Testing Library](https://testing-library.com/) with feature-oriented foldering: e.g. `apps/web/src/feature/quizzes/__tests__/quiz-editor-page.test.tsx`.
- For Zustand stores, export store creators and test them in isolation via `store = createStore()` pattern, asserting state transitions.
- Adopt MSW (Mock Service Worker) handlers for `convex/react` hooks and HTTP fetches to avoid manual mocking in every test.

### 3.4 Integration testing (service seams)

- **Convex + frontend contract tests**: Use Vitest to call Convex queries/mutations via `convexTest` and assert the DTOs consumed by frontend hooks still match; snapshot key responses (with deliberate serialization) to detect accidental field removals.
- **API surface**: Add tests ensuring HTTP actions (`packages/backend/convex/businessProfiles/http.ts`, `onboarding/http.ts`, etc.) honor auth/unauthenticated scenarios.
- **AI prompt builders**: Unit test prompt templates by providing stable fixtures and asserting presence of critical sections (company name, persona, guardrails). Use inline snapshots sparingly; prefer structured assertions.

### 3.5 End-to-end tests (Playwright)

- Install Playwright in `apps/web` with a shared config using the Vite dev server (or built preview) plus Convex dev server.
- Target smoke scenarios:
  1. **New user onboarding**: mock WorkOS auth, create business profile, land in dashboard.
  2. **Quiz creation & publish**: start from creation splash, validate autosave indicator, publish and see success modal.
  3. **Hosted quiz completion**: visit published slug, answer branching logic, submit, verify AI summary placeholder renders.
- Use Convex CLI to start a local test backend via `npx convex dev --once` during Playwright run, or spin up a seeded in-memory backend via `convex-test`-powered adapter if CLI startup is too heavy.
- Parallelize tests cautiously; keep suite <5 minutes.

### 3.6 Continuous integration

- Add `.github/workflows/test.yml` running:
  1. `pnpm install --frozen-lockfile`
  2. `pnpm lint` (optional initially)
  3. `pnpm test -- --run` (Vitest workspace)
  4. `pnpm test:e2e` (Playwright headless) gated behind label or nightly to control cost.
- Cache `pnpm` store and Playwright browsers via actions/cache.

### 3.7 Developer workflow

- Document commands in `docs/development_workflow.md`:
  - `pnpm test:watch` (per package) via Turbo pipelines.
  - `pnpm test:coverage` to produce text summary.
  - Encourage TDD for critical flows, but allow rapid prototyping with guard rails.
- Add optional pre-commit hook (Husky or `simple-git-hooks`) running `pnpm lint && pnpm test -- --run --changed`.

## 4. Test suite blueprint

### 4.1 Backend (Convex)

| Area                                                                        | Key behaviors                                                          | Suggested tests                                                                                             |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Auth utilities (`users/utils.ts`, `ownership.ts`)**                       | `requireAuth`, owner/admin gating                                      | Unit tests ensuring unauthorized users throw, admins bypass; regression ensures we don’t leak data.         |
| **Quiz drafts (`quizzes/mutations.upsertDraft`)**                           | Validation errors, unchanged payload early return, updatedAt semantics | Tests for unchanged payload, invalid schema errors (using fixtures mirroring `QuizDraftPayloadSchema`).     |
| **Publish lifecycle (`publishDraft`, `activateRelease`, `deactivateQuiz`)** | Immutable releases, schema validation, expectedUpdatedAt guard         | Use `convexTest` to seed draft, simulate stale updatedAt, ensure `validateReleasePayload` errors propagate. |
| **Quiz creation jobs (`beginQuizCreation`, actions)**                       | Prompt assembly, job queue scheduling, cancellation                    | Tests ensuring prompts contain business info, actions create drafts, cancellation path resets state.        |
| **Onboarding mutations (`onboarding/mutations`)**                           | WorkOS identity linking, business profile creation                     | Authenticated vs unauthenticated, duplicate prevention.                                                     |
| **Business profile queries & HTTP handlers**                                | Ownership filters, public endpoints                                    | Tests for 401 on missing auth, verifying sanitized payload shape.                                           |
| **Research packs & feedback**                                               | Rate limiting, dedupe logic                                            | Unit tests for summarization dedupe, scheduled job completion.                                              |
| **Email triggers (`email/*`)**                                              | Notification toggles, template selection                               | Validate toggles, ensure emails respect `send=false` flags.                                                 |
| **Uploads/files**                                                           | Signed URL issuance, content type validation                           | Tests to ensure invalid mime types rejected.                                                                |

### 4.2 Shared packages

- **`@aery/types`**: Already has validator tests; expand to cover edge cases (branching logic, scoring weights, theme tokens). Add property-based tests for quiz schema using `fast-check` if time permits.
- **`@aery/quiz-ui`**: Component-level tests for question renderers, navigation buttons, progress bar, outcome screen. Use snapshot testing for theming variations plus accessibility assertions (axe via `vitest-axe`).
- **`@aery/ai`**: Test provider adapters with mocked fetch/AWS clients, ensure moderation and retry logic behave.
- **Utilities (`packages/ui`, `packages/ai/lib`)**: Unit tests for formatting functions, conversion helpers.

### 4.3 Web app (editor/dashboard)

- **Routing guards (`routes/*`)**: Test `ProtectedRoute` with mock auth states.
- **Dashboard analytics**: Validate table sorting, filters, segmentation chips.
- **Quiz editor**: Component tests verifying autosave toast sequence, question selection, publish dialog controls (mock `useMutation`). Use integration tests combining Zustand store with real components.
- **Onboarding flow**: Stepper navigation, validation messages, WorkOS callbacks.
- **Settings/profile**: Form validation, optimistic updates, error toasts.
- **Feedback widget**: Submitting feedback, disabled states when pending.

### 4.4 Hosted runtime

- **Loader**: Ensure published release transforms into runtime state (mock `api.runtime.quiz.fetch`).
- **Question navigation**: Branching logic, required question enforcement, progress indicator.
- **Outcome screen**: AI summary fallback when fetch fails, CTA buttons.
- **Embeddable widget**: Resizing, event dispatch, theming overrides.

### 4.5 Marketing site (lightweight)

- Smoke tests for hero CTA, pricing toggles, contact form submission (mock API).

### 4.6 End-to-end journeys (Playwright)

1. **Onboard ➜ Create quiz ➜ Publish** (web app, seeded backend).
2. **Hosted completion** using published release from #1, verifying lead submission stored.
3. **Admin toggles**: set feature flag, refresh page, confirm UI change.
4. Optional: marketing CTA -> signup link routing.

## 5. Implementation roadmap

| Phase                                             | Duration                                                                                                               | Deliverables |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------ |
| **Phase 0 – Prep (1 day)**                        | Document testing conventions, add Vitest workspace + configs, install `convex-test` & Playwright (CI optional).        |
| **Phase 1 – Backend foundations (3–4 days)**      | Seed helpers, cover auth utils, quiz draft mutations, publish lifecycle (~15 critical tests).                          |
| **Phase 2 – Editor coverage (4–5 days)**          | Test Zustand stores, publish dialog, onboarding flow, basic dashboard components. Integrate MSW for `convex/react`.    |
| **Phase 3 – Hosted runtime & shared UI (3 days)** | Component/unit tests for runtime screens, quiz-ui theming, AI adapters.                                                |
| **Phase 4 – E2E smoke (3 days)**                  | Stand up Playwright suite with seeded backend, add CI job (nightly/label triggered).                                   |
| **Phase 5 – Hardening & automation (ongoing)**    | Expand to research packs, feedback, file uploads; measure coverage, enforce via CI threshold (start 40%, grow to 70%). |

## 6. Maintenance & best practices

- **Test data builders**: Create `packages/testing` with factories (e.g., `makeQuizDraft`, `makeBusinessProfile`) to ensure consistent fixtures.
- **Modular mocks**: Centralize MSW handlers and fetch mocks per domain to avoid divergence.
- **Observability**: Pipe Playwright videos & traces to GitHub Actions artifacts for debugging.
- **Coverage tracking**: Use `vitest --coverage` reporting; fail CI if coverage drops more than 5% from baseline (lightweight guard).
- **Documentation**: Update `docs/development_workflow.md` with new commands, add README sections to each feature explaining how to run its tests.
- **Review gates**: Add PR template checkbox for “Tests added/updated”. Encourage writing tests for bug fixes (regression-first).

## 7. Suggested initial backlog (by priority)

1. **Convex publish lifecycle regression tests** (draft ➜ publish ➜ activate) – protects core revenue.
2. **Quiz editor autosave + publish UI tests** – ensures marketers don’t lose work.
3. **Hosted runtime submission flow** – validates lead capture.
4. **Onboarding identity + business profile creation** – prevents dead-end for new users.
5. **AI prompt builders** – ensures LLM instructions stay well-formed across refactors.
6. **File upload guardrails** – reduces risk of unsupported types hitting production.
7. **Playwright smoke** – verifies integration of front/back in realistic path.

With this layered approach, Aery gains confidence in the mission-critical flows while preserving fast feedback loops for the team.
