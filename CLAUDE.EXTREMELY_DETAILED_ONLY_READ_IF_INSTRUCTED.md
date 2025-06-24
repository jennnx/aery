# CLAUDE.EXTREMELY_DETAILED_ONLY_READ_IF_INSTRUCTED.md

## Overview

This document provides an exhaustive reference for the Aery (Zen) codebase - a B2B AI SaaS platform for creating high-conversion lead magnets (quizzes). This is a TypeScript monorepo using pnpm workspaces.

## Critical Rules & Red Lines

### ABSOLUTE PROHIBITIONS
1. **NEVER use the `any` type** - This threatens job security. If stuck, ask for help immediately.
2. **NEVER use npm or yarn** - Only pnpm is configured for this monorepo
3. **NEVER use `prisma migrate`** - Use `pnpm db:push` for database changes
4. **NEVER import server types into client** - Use type inference from Hono RPC client
5. **NEVER use manual fetch calls** - All API calls must go through the typed Hono client
6. **NEVER create test/doc files unless explicitly requested**
7. **NEVER assume tooling choices** - Check package.json and existing patterns first

## Architecture Overview

### Monorepo Structure
```
/
├── apps/
│   ├── client/         # Vue 3 SPA frontend
│   └── server/         # Hono TypeScript backend
├── packages/           # Shared packages (currently unused)
├── docs/              # Project documentation
├── pnpm-workspace.yaml # Monorepo configuration
└── biome.json         # Code quality tool (monorepo-wide)
```

### Technology Stack

#### Frontend (`apps/client/`)
- **Framework**: Vue 3 with Composition API
- **State Management**: Pinia stores
- **Data Fetching**: Pinia Colada (NOT TanStack Query!)
- **Routing**: Vue Router
- **Styling**: Tailwind CSS v4 (no config file - styles in main.css)
- **UI Components**: Reka UI (built on Radix Vue)
- **Icons**: Lucide Vue Next
- **Build Tool**: Vite
- **Type Safety**: TypeScript strict mode
- **API Client**: Hono RPC client with end-to-end type safety

#### Backend (`apps/server/`)
- **Runtime**: Node.js 22+ with TypeScript
- **Framework**: Hono with dependency injection
- **Database**: PostgreSQL with Prisma ORM (multi-file schema)
- **Caching**: Redis (ioredis)
- **Queue**: BullMQ for background jobs
- **Authentication**: WorkOS
- **Email**: Resend
- **AI**: Vercel AI SDK (multi-provider support)
- **Build**: Rspack for production
- **Web Scraping**: Perplexity API for research

#### DevOps & Infrastructure
- **Package Manager**: pnpm (monorepo)
- **Code Quality**: Biome (formatting & linting)
- **Version Control**: GitHub
- **Frontend Deploy**: Cloudflare Workers
- **Backend Deploy**: VPS (Hostinger) with Nginx
- **Process Manager**: PM2 (production)

## Core Development Patterns

### Frontend Patterns

#### Module Structure
Each feature module in `apps/client/src/modules/` contains:
- `api/` - Pinia Colada composables for data fetching
- `components/` - Vue components specific to the module
- `composables/` - Vue composables for shared logic
- `pages/` - Route page components
- `routes.ts` - Route definitions
- `stores/` - Pinia stores
- `types/` - TypeScript types and interfaces

#### API Communication Pattern
```typescript
// 1. Import the typed client
import { client } from '@core/lib/client'

// 2. Use Pinia Colada for data fetching
export function useBusinessProfile(profileId: Ref<string | null>) {
  return useQuery({
    key: () => ['businessProfile', profileId.value],
    enabled: !!profileId.value,
    query: async () => {
      const response = await client.api['business-profile'][':id'].$get({ 
        param: { id: profileId.value } 
      })
      if (!response.ok) throw new Error('Failed')
      const result = await response.json()
      return result.data
    },
  })
}

// 3. Type inference (NEVER import from server)
type UpdateRequest = InferRequestType<typeof client.api['business-profile'][':id']['$put']>['json']
```

#### Component Patterns
- Use `<script setup lang="ts">` syntax
- Import UI components from `@ui/` alias
- Use Pinia stores with `storeToRefs` for reactivity
- Handle loading/error states with computed properties

### Backend Patterns

#### Route Structure
```typescript
// 1. Create typed router with aery()
const router = aery()

// 2. Apply middleware for dependency injection
.use('*', async (c, next) => {
  c.set('service', new MyService(c.get('prisma'), c.get('logger')))
  await next()
})

// 3. Define routes with Zod validation
.post('/', zValidator('json', CreateSchema), async c => {
  const data = c.req.valid('json')
  const service = c.get('service')
  const result = await service.create(c.get('user').id, data)
  return c.json({ ok: true, data: result })
})
```

#### Service Pattern
```typescript
export class BusinessProfileService {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger,
    private redis: Redis
  ) {}

  async findById(userId: string, id: string) {
    // Direct Prisma usage - no repository layer
    const profile = await this.prisma.businessProfile.findUnique({
      where: { id, userId }
    })
    return this.enrich(profile)
  }
}
```

#### Error Handling Pattern
```typescript
// Always use safe() instead of try/catch
const [ok, result] = await safe(prisma.user.findFirst())
if (!ok) {
  throw new AppError('USER_NOT_FOUND', 'User not found')
}

// Only throw AppError subclasses
throw new AuthError('Invalid credentials')
throw new NotFoundError('BusinessProfile')
throw new ValidationError('Invalid input')
```

#### AI Integration Pattern
```typescript
// 1. Inject LLMs via constructor
constructor(private llms: LLMs, private logger: Logger) {}

// 2. Use Vercel AI SDK with structured output
const { object } = await generateObject({
  model: this.llms.google['gemini-2.0-flash'],
  schema: BusinessProfileDataSchema, // Zod schema
  prompt: 'Analyze this business...'
})

// 3. Handle responses with safe()
const [ok, result] = await safe(generateObject(...))
```

## Database Schema

### Key Models

#### User
- Links to WorkOS for authentication
- Has many BusinessProfiles, QuizIdeas, Quizzes
- Stores basic profile info (email, name, picture)

#### BusinessProfile
- Core entity for a business
- Contains profiling data (AI-generated)
- Has JSON field for AI-generated summary
- Tracks profiling completion status
- Soft delete with isDeleted flag

#### Quiz
- Main quiz entity with content and settings as JSON
- Links to BusinessProfile and User
- Has status (DRAFT, PUBLISHED, ARCHIVED)
- Optional link to QuizIdea that generated it

#### QuizIdea
- AI-generated quiz suggestions
- Has archetype and subtype enums
- Links to BusinessProfile and User
- Can generate one Quiz

### Schema Organization
- Multi-file Prisma schema in `prisma/models/`
- Main schema.prisma has generators and datasource
- Each model file contains related models
- Generated types in `src/generated/prisma/`

## Request Lifecycle

### Complete Flow Example (Business Profile)

1. **User Action**: User clicks "Generate Summary" in BusinessProfile.vue

2. **Frontend API Call**:
   - Component calls `regenerateSummary()` from composable
   - Composable uses Pinia Colada mutation
   - Mutation calls Hono RPC client: `client.api['business-profile'][':id']['regenerate-summary'].$post()`

3. **Backend Route Handler**:
   - Request hits `/api/business-profile/:id/regenerate-summary`
   - Auth middleware validates session via WorkOS
   - Route validates ownership and extracts dependencies
   - Creates AIBusinessProfilingService with injected dependencies

4. **Service Layer Processing**:
   - BusinessProfileService fetches profile data
   - AIBusinessProfilingService generates summary using LLM
   - Service updates database with new summary
   - Returns enriched response with category name lookup

5. **Frontend Update**:
   - Pinia Colada invalidates cache
   - Component reactively updates UI
   - Shows success state to user

## Background Jobs

### Job Creation Pattern
1. Use CLI: `./bin/aery make:job module-name JobName`
2. Implement handle() method in generated class
3. Dispatch from service: `await job.dispatch(payload)`

### Job Infrastructure
- BullMQ with Redis backend
- Job progress tracking for long-running tasks
- Redis key storage for job IDs (client polling)
- Worker service auto-discovers and runs jobs

## Authentication Flow

1. **Initial Auth**: User redirected to WorkOS OAuth
2. **Callback**: WorkOS returns to `/auth/callback`
3. **Session Creation**: Server creates sealed session cookie
4. **Auth Guard**: Middleware validates on each request
5. **User Sync**: First-time users created in database
6. **Active Profile**: Auto-assigns/creates business profile
7. **Session Expiry**: Client auto-redirects on 401

## AI Integration Architecture

### LLM Configuration
```typescript
{
  openai: {
    'o4-mini': High reasoning effort
    'gpt-4.1-mini': Standard model
  },
  google: {
    'gemini-2.0-flash-lite': Fast, lightweight
    'gemini-2.0-flash': Balanced
    'gemini-2.5-flash-preview-05-20': Preview features
    'gemini-2.5-pro-preview-06-05': High capability
  },
  claude: {
    'claude-4-opus': High capability
    'claude-4-sonnet': Balanced
  }
}
```

### AI Service Patterns
1. **Classification**: Determine if entity is legitimate
2. **Research**: Use Perplexity for unknown entities
3. **Analysis**: Generate structured data from research
4. **Summary**: Create user-friendly summaries

### Prompt Engineering
- Prompts stored in `.prompts.ts` files
- Use function templates for dynamic prompts
- Include clear instructions and examples
- Request structured output with Zod schemas

## Common Workflows

### Adding a New Feature Module

1. **Frontend Module**:
   - Create directory in `apps/client/src/modules/`
   - Add routes.ts with route definitions
   - Create API composables with Pinia Colada
   - Build components using Reka UI
   - Register routes in main router.ts

2. **Backend Module**:
   - Use CLI: `./bin/aery make:module ModuleName -r`
   - Create service with constructor injection
   - Define Zod schemas for validation
   - Implement routes with aery() factory
   - Mount router in app.ts

### Database Changes
1. Update Prisma schema in `prisma/models/`
2. Run `pnpm db:generate` to update types
3. Run `pnpm db:push` to update database
4. Update relevant services and schemas

### Adding AI Features
1. Inject LLMs in service constructor
2. Create prompt templates
3. Define Zod schema for structured output
4. Use generateObject() with safe() wrapper
5. Handle errors gracefully
6. Consider background job for long tasks

## Testing Approach

### Frontend Testing
- Vitest for unit tests
- Playwright for E2E tests
- Mock Pinia stores and API calls
- Test components in isolation

### Backend Testing
- Vitest with test factories
- Mock external services (AI, email)
- Integration tests with real database
- Use helper functions from test/helpers.ts

## Performance Considerations

### Frontend
- Use Pinia Colada caching
- Implement pagination for lists
- Lazy load heavy components
- Optimize bundle with Vite

### Backend
- Redis caching for expensive operations
- Database query optimization
- Background jobs for heavy processing
- Connection pooling for Prisma

## Security Measures

### Authentication
- WorkOS handles OAuth flow
- Sealed session cookies
- Automatic session validation
- User ownership checks

### API Security
- CORS configured for credentials
- Input validation with Zod
- SQL injection prevented by Prisma
- XSS prevented by Vue

### Data Protection
- Never log sensitive data
- Environment variables for secrets
- HTTPS in production
- Database row-level security

## Deployment & Operations

### Development
```bash
pnpm install      # Install dependencies
pnpm dev         # Start dev servers
pnpm typecheck   # Type checking
pnpm check:fix   # Format & lint
```

### Production Build
```bash
pnpm build       # Build all apps
pnpm preview     # Test production build
```

### Environment Variables
- Frontend: VITE_ prefix for client exposure
- Backend: Standard env vars with Zod validation
- Use .env.example as template
- Never commit .env files

## Common Pitfalls & Solutions

### Frontend
- **Wrong API client usage**: Always use the Hono RPC client
- **State management**: Use Pinia stores, not component state
- **Type imports**: Infer from client, don't import server types
- **Data fetching**: Use Pinia Colada, not TanStack Query

### Backend
- **Error handling**: Use safe(), not try/catch
- **Type safety**: Never use any, ask for help
- **Service pattern**: Direct Prisma use, no repositories
- **Dependency injection**: Use context middleware

### General
- **Package manager**: Only use pnpm
- **Database changes**: Use db:push, not migrate
- **Code style**: Follow existing patterns
- **Documentation**: Don't create unless asked

## Quick Reference

### File Naming
- Components: PascalCase.vue
- Composables: useCamelCase.ts
- Services: kebab-case.service.ts
- Routes: kebab-case.routes.ts
- Jobs: kebab-case.job.ts

### Import Aliases
- Frontend: @/, @ui/, @core/, @auth/
- Backend: $/ for src directory

### Response Format
```json
{
  "ok": true,
  "data": {...}
}
// or
{
  "ok": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message"
  }
}
```

### Git Workflow
- Commit messages should be witty puns
- Never update git config
- Use gh CLI for GitHub operations
- Co-author commits with Claude

This document represents the complete understanding of the Aery (Zen) codebase architecture, patterns, and requirements. When in doubt, check existing code patterns or ask for clarification rather than making assumptions.