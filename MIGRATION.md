# Migration Guide: Vue + Hono → React + Convex

> **Status**: 🚧 In Progress  
> **Target Timeline**: 1-2 days  
> **Migration Branch**: `migrate-to-convex-react`

## Overview

We're migrating Aery's entire stack from:

- **Frontend**: Vue 3 + Pinia + Pinia Colada → React + Convex hooks
- **Backend**: Hono + Prisma + PostgreSQL → Convex (full-stack)
- **Architecture**: Unified TypeScript monorepo

## Accessing Old Code

The original Vue + Hono codebase is preserved in a git worktree for reference:

```bash
# Access old codebase (read-only)
cd /Users/jly/jly/zen-old

# Current migration workspace
cd /Users/jly/jly/zen
```

**Key Reference Paths:**

- Old Vue client: `/Users/jly/jly/zen-old/apps/client/`
- Old Hono server: `/Users/jly/jly/zen-old/apps/server/`
- Prisma models: `/Users/jly/jly/zen-old/apps/server/prisma/models/`

**NOTE**: Our app is still in prototyping phase. This means we do not need to worry about things like data migration or backward compatibility.

## Current Architecture

### New Monorepo Structure

```
/zen
├── apps/
│   ├── web/              # React admin dashboard (Vite)
│   ├── widget/           # [TODO] Embeddable quiz widget - out of scope
│   └── quiz/             # [TODO] Hosted quiz pages - out of scope
├── packages/
│   ├── backend/          # ✅ Convex backend (shared)
│   ├── ui/               # ✅ Shared shadcn/ui components
│   ├── eslint-config/    # ✅ Shared linting rules
│   └── typescript-config/# ✅ Shared TS configurations
```

### Technology Stack

- **Frontend**: React 19 + React Router v7 + shadcn/ui
- **Backend**: Convex (queries/mutations/actions)
- **Auth**: WorkOS AuthKit (already configured)
- **Styling**: Tailwind CSS v4
- **Build**: Turborepo + Vite
- **Package Manager**: pnpm v10.4.1

## Migration Progress

### ✅ **Phase 0: Infrastructure Setup**

- [x] Turborepo monorepo with pnpm workspaces
- [x] React + Vite setup in `apps/web`
- [x] Convex backend in `packages/backend`
- [x] shadcn/ui component library
- [x] TypeScript configs synchronized (v5.7.3)
- [x] Git worktree for old code reference

### 🚧 **Phase 1: Core Migration** (AI Agents)

#### ~~1.1 Database Schema Migration~~ DONE

**Agent**: Schema Migration Agent  
**Input**: Prisma models from `/Users/jly/jly/zen-old/apps/server/prisma/models/`  
**Output**:

- `packages/backend/convex/schema.ts` with all table definitions
- Data migration scripts (if needed)
- Type exports for other packages

**Models to Migrate:**

- `user.prisma` → User table
- `business-profile.prisma` → BusinessProfile + related tables
- `quiz.prisma` → Quiz, QuizIdea, QuizIdeaGeneration tables
- `chat.prisma` → QuizChat + Message tables
- `health.prisma` → Health check tables

#### ~~1.2 Authentication Integration~~ DONE

**Agent**: Auth Migration Agent  
**Input**: WorkOS service from old server  
**Output**:

- `apps/web` configured with ConvexProviderWithAuthKit
- Convex auth configuration for WorkOS
- User session management functions

#### 1.3 API Functions Migration

**Agent**: API Migration Agent  
**Input**: Hono routes and services from `/Users/jly/jly/zen-old/apps/server/src/modules/`  
**Output**: Convex functions organized by domain

- ~~1.3.1: `packages/backend/convex/users.ts` - User management~~ DONE
- 1.3.2: `packages/backend/convex/businessProfiles.ts` - Business profiling
- 1.3.3: `packages/backend/convex/quizzes.ts` - Quiz CRUD operations
- 1.3.4: `packages/backend/convex/quizIdeas.ts` - AI quiz generation
- 1.3.5: `packages/backend/convex/chat.ts` - Real-time chat functionality

#### 1.4 UI Foundation Migration

**Agent**: Foundation Components Agent  
**Input**: Vue UI components from `/Users/jly/jly/zen-old/apps/client/src/modules/core/components/`  
**Output**: React equivalents using shared shadcn/ui

- Layout components (AppShell, PageContainer, etc.)
- Common components (Heading, Icon, etc.)
- Form components with proper React patterns

### 🔄 **Phase 2: Feature Migration** (AI Agents)

#### 2.1 Dashboard Module

**Agent**: Feature Migration Agent  
**Input**: `/Users/jly/jly/zen-old/apps/client/src/modules/dashboard/`  
**Output**: `apps/web/src/pages/Dashboard/` with:

- Metrics overview with real-time data
- Charts using chart.js/recharts
- Lead tables with proper pagination

#### 2.2 Quiz Management

**Agent**: Feature Migration Agent  
**Input**: `/Users/jly/jly/zen-old/apps/client/src/modules/quizzes/`  
**Output**: Complete quiz management in React

- Quiz list with real-time updates
- Quiz editor with chat-based interface
- Quiz generation workflow

#### 2.3 Business Profile Module

**Agent**: Feature Migration Agent  
**Input**: `/Users/jly/jly/zen-old/apps/client/src/modules/business-profile/`  
**Output**: Business profile management

- Profile creation and editing
- AI-powered business profiling
- Category selection with new combobox

#### 2.4 Settings & User Management

**Agent**: Feature Migration Agent  
**Input**: `/Users/jly/jly/zen-old/apps/client/src/modules/settings/`  
**Output**: User settings and preferences

- Profile management
- Appearance settings (dark mode)
- Account deletion workflow

### 🎯 **Phase 3: Advanced Features** (Manual/AI-Assisted)

#### 3.1 Real-time Chat Integration

- Migrate quiz editor chat to Convex real-time
- WebSocket-like experience with Convex subscriptions
- Typing indicators and message history

#### 3.2 Background Jobs Migration

- Convert BullMQ jobs to Convex scheduled functions
- AI processing workflows
- Email sending integration

#### 3.3 File Upload System

- Migrate from custom upload to Convex file storage
- Business profile document uploads
- Image handling for quizzes

### 📱 **Phase 4: Additional Apps** (Future)

#### 4.1 Widget App (`apps/widget`)

- Lightweight React app for embedding
- Quiz player component
- Minimal bundle size optimization

#### 4.2 Quiz Hosting App (`apps/quiz`)

- Standalone quiz experience
- SEO-optimized pages
- Analytics integration

## Development Workflow

### Starting Development

```bash
# Install dependencies
pnpm install

# Start all development servers
pnpm dev
# This runs:
# - apps/web: http://localhost:5173 (Vite)
# - packages/backend: Convex dev server

# Or run individually:
pnpm --filter web dev
pnpm --filter @workspace/backend dev
```

### Testing Migration

1. **Reference old functionality** in zen-old worktree
2. **Implement in new stack** using Convex + React
3. **Verify feature parity** before moving to next component
4. **Update this document** with progress

## Success Criteria

- [ ] All core features working in React
- [ ] Real-time functionality superior to old app
- [ ] Authentication flow seamless
- [ ] Performance equal or better
- [ ] No data loss during migration
- [ ] All tests passing
- [ ] Deployment successful

## Rollback Plan

If migration fails:

1. `git checkout main` - Return to Vue + Hono
2. `git worktree remove /Users/jly/jly/zen-old` - Clean up
3. Continue with original stack

## Notes for AI Agents

- **Always reference old code** from zen-old worktree
- **Maintain feature parity** - don't skip functionality
- **Use existing patterns** from shadcn/ui and Convex docs
- **Test incrementally** - ensure each module works before proceeding
- **Update this document** with progress and any blockers

---

> **Last Updated**: 2025-01-04  
> **Next Review**: After Phase 1 completion
