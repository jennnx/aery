# MSW External APIs Analysis - Aery Zen Codebase

## Overview
This document analyzes all external API dependencies and integration points in the Aery Zen codebase, including implemented and planned features.

## Currently Implemented External Services

### 1. WorkOS Authentication
- **Purpose**: User authentication and session management
- **API Endpoints Used**:
  - `getAuthorizationUrl()` - Generate login URLs
  - `authenticateWithCode()` - Handle OAuth callbacks
  - `updateUser()` - Sync user data
  - `loadSealedSession()` - Session management
  - `getLogoutUrl()` - Logout functionality
- **Authentication**: API key and client ID
- **Error Handling**: Uses `safe()` wrapper for error boundaries
- **Key Files**:
  - `/apps/server/src/modules/auth/auth.service.ts`
  - `/apps/server/src/modules/auth/auth.routes.ts`
- **Notes**: TODO comment indicates planned webhook integration for user sync

### 2. Resend Email Service
- **Purpose**: Transactional email sending
- **API Endpoints Used**:
  - `resend.emails.send()` - Send emails
- **Authentication**: API key
- **Error Handling**: Throws error if send fails
- **Key Files**:
  - `/apps/server/src/core/services/mail.ts`
- **Current Implementation**: Basic send functionality with HTML/text support

### 3. AI/LLM Providers (via Vercel AI SDK)
- **Providers**: OpenAI, Anthropic (Claude), Google (Gemini)
- **Purpose**: AI-powered business profiling and quiz generation
- **Models Available**:
  - OpenAI: o4-mini, o3, gpt-4.1-mini
  - Google: gemini-2.0-flash-lite, gemini-2.0-flash, gemini-2.5-flash-preview, gemini-2.5-pro-preview
  - Claude: claude-4-opus, claude-4-sonnet
- **Authentication**: Individual API keys for each provider
- **Key Files**:
  - `/apps/server/src/core/services/llms.ts`
  - `/apps/server/src/modules/business-profile/ai-business-profiling.service.ts`
  - `/apps/server/src/modules/quiz-idea/ai-quiz-idea.service.ts`

### 4. Perplexity API
- **Purpose**: Web research and information gathering
- **API Endpoints Used**:
  - `https://api.perplexity.ai/chat/completions`
- **Features**:
  - Academic and web search modes
  - Reasoning effort levels (low/medium/high)
  - Citation tracking
  - Search result metadata
- **Authentication**: API key
- **Key Files**:
  - `/apps/server/src/services/perplexity.service.ts`

## Planned/Unimplemented Features

### 1. CRM Integrations
- **HubSpot**: Mentioned in CLAUDE.md but no implementation found
- **CSV Export**: Mentioned in CLAUDE.md but no implementation found
- **Evidence**: 
  - No lead model in database schema
  - Dashboard shows mock lead data
  - No CRM-related routes or services

### 2. Payment/Billing Integration
- **Status**: Not implemented
- **Evidence**:
  - No Stripe or payment provider in env vars
  - No billing/payment routes
  - Dashboard shows mock plan usage data
  - Monetization model described in docs but not implemented

### 3. Webhook Endpoints
- **WorkOS webhooks**: TODO comment in auth.routes.ts
- **No webhook routes currently implemented**

### 4. Lead Management
- **Status**: UI exists but backend not implemented
- **Evidence**:
  - Dashboard shows mock leads table
  - No Lead model in Prisma schema
  - No lead capture or export functionality

## Mock Data and UI-Only Features

### Dashboard (`/apps/client/src/modules/dashboard/pages/Dashboard.vue`)
- **Mock Data**:
  - Lead trends chart (generated data)
  - Quiz performance metrics
  - Recent leads table
  - Plan usage indicators
- **Functions**: All event handlers are console.log only

### Missing Backend Features
1. Lead capture and storage
2. Quiz analytics and metrics
3. Real usage tracking
4. CRM export functionality
5. Payment processing
6. Webhook handling

## Environment Variables
```
# External Services
RESEND_API_KEY          # Email
WORKOS_CLIENT_ID        # Auth
WORKOS_API_KEY          # Auth
WORKOS_COOKIE_PASSWORD  # Auth session encryption
OPENAI_API_KEY          # AI
ANTHROPIC_API_KEY       # AI
GEMINI_API_KEY          # AI (Google)
PERPLEXITY_API_KEY      # Research

# OAuth (unused?)
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET

# Infrastructure
DATABASE_URL
REDIS_HOST/PORT/PASSWORD
```

## Error Handling Patterns

### Safe Wrapper Pattern
```typescript
const [success, result] = await safe(apiCall());
if (!success) {
  return [false, result];
}
```

### Direct Error Throwing
```typescript
if (result.error) {
  throw new Error(`Failed to send email: ${result.error.message}`);
}
```

## Mocking Strategies in Tests

### Test Helpers (`/apps/server/test/helpers.ts`)
- Mock language models with basic interface compliance
- Mock Perplexity service
- Mock Redis and Prisma clients
- All external services can be mocked via dependency injection

## Recommendations for MSW Implementation

1. **Priority 1 - Currently Active APIs**:
   - WorkOS authentication flows
   - Resend email sending
   - AI provider calls (OpenAI, Claude, Google)
   - Perplexity research API

2. **Priority 2 - Planned Features**:
   - WorkOS webhooks for user sync
   - HubSpot API integration
   - Payment provider (when selected)
   - Lead export endpoints

3. **Mock Response Patterns**:
   - WorkOS: OAuth flows, session management
   - Resend: Email send confirmations
   - AI: Structured generation responses
   - Perplexity: Search results with citations

4. **Error Scenarios to Mock**:
   - API rate limits
   - Network timeouts
   - Invalid API keys
   - Malformed responses
   - Service outages