# AI Browser Testing with Playwright MCP

## For AI Agents (Claude, etc.)

When you need to test the Aery app with authentication using Playwright MCP:

### 1. Start the test servers

```bash
pnpm playwright:setup &
```

### 2. Authenticate

Navigate to one of these URLs to set the auth cookie:

```
http://localhost:8282/test/login/e2e-test-user-regular
http://localhost:8282/test/login/e2e-test-user-admin
```

You'll be redirected to the authenticated app.

### 3. Do your testing

Now you can interact with authenticated pages using Playwright MCP.

### 4. Clean up when done

```bash
pkill -f "pnpm playwright:setup"
```

## For Humans

**Prerequisites**: Run `cd apps/server && pnpm db:seed` once to create test users.
(For AI: Assume the human has already done this)

**Important**: The test login endpoint ONLY works when the server runs with `E2E_TEST_MODE=true` (which `pnpm playwright:setup` does automatically).

## How It Works

1. The server has a special `/test/login/:userId` endpoint (only in E2E test mode)
2. This endpoint sets the `test-auth-user-id` cookie
3. The auth middleware recognizes this cookie and bypasses WorkOS
4. The AI agent is now authenticated and can test protected routes
