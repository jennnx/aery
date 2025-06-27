# GitHub Actions CI/CD

This repository uses GitHub Actions for continuous integration.

## Workflow: Code Quality

The `code-quality.yml` workflow runs on every push and pull request to the `main` branch.

### What it does:

1. **Sets up services**: PostgreSQL and Redis containers for testing
2. **Runs code quality checks**: `pnpm check` (includes linting, formatting, and type checking)
3. **Runs unit tests**: `pnpm test` (excludes server integration tests)
4. **Runs E2E tests**: Playwright tests for all browsers (Chromium, Firefox, WebKit)

### Required GitHub Secrets

The workflow requires the following secrets to be set in your GitHub repository:

```
# Auth
WORKOS_CLIENT_ID
WORKOS_API_KEY
WORKOS_COOKIE_PASSWORD

# AI/LLM Services
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
OPENAI_API_KEY
ANTHROPIC_API_KEY
GEMINI_API_KEY
PERPLEXITY_API_KEY

# Email
MAIL_FROM_ADDRESS
RESEND_API_KEY
```

### Setting up Secrets

Use the provided script to bulk import your secrets from your local `.env` files:

```bash
./scripts/setup-github-secrets.sh
```

This script will:
- Read your `apps/server/.env` file
- Read your `apps/client/.env` file (if exists)
- Upload all secrets to GitHub using the GitHub CLI

### Caching

The workflow includes caching for:
- pnpm dependencies (handled by setup-node)
- Prisma generated client (speeds up database setup)
- Playwright browsers (versioned caching for faster E2E tests)

### Database URLs

The CI environment uses these test database URLs:
- `DATABASE_URL`: `postgresql://postgres:postgres@localhost:5432/zen_test`
- `REDIS_URL`: Uses individual `REDIS_HOST`, `REDIS_PORT`, and `REDIS_PASSWORD` variables

### Playwright E2E Tests

The workflow runs Playwright E2E tests with:
- All three browser engines: Chromium, Firefox, and WebKit
- Tests run against the production build (`pnpm build` then tests on port 4173)
- Browser binaries are cached for faster subsequent runs
- Test reports are uploaded as artifacts for debugging failures

### Server Setup for E2E Tests

The workflow properly sets up the full stack for E2E testing:
1. Builds both server and client
2. Starts the server on port 8282 with all required environment variables
3. Waits for the server health check endpoint (`/health`) to respond
4. Runs Playwright tests against the client on port 4173
5. Cleans up by stopping the server after tests complete

### Notes

- **Server Integration Tests**: Available via `pnpm test:integration` but excluded from CI to save API costs
- **E2E Test Environment**: Uses the same PostgreSQL and Redis services as unit tests
- **OAuth/Redirect URIs**: E2E tests use localhost URLs, real OAuth flows would need test accounts
- **Local-only Environment Variables**: The secrets script excludes database URLs and ports that are CI-specific