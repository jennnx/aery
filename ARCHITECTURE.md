# Aery Architecture: End-to-End Understanding

## Executive Summary

Aery is a B2B SaaS platform for AI-driven marketing automation via branded lead-gen quizzes. It transforms company URLs into high-converting quizzes using AI agents, provides an intuitive editor, delivers quizzes through hosted and embedded runtimes, and includes built-in lead qualification and analytics. The entire system is orchestrated through a Convex backend, React frontend with Vite, and distributed across three deployment domains.

---

## 1. QUIZ CREATION FLOW: From Idea to Published Quiz

### 1.1 High-Level Creation Pipeline

```
User Idea/URL → Business Profiling → AI Quiz Generation → Draft Editing → Publishing → Active Release
```

### 1.2 Business Profiling (Onboarding)

**File:** `packages/backend/convex/businessProfiles/actions.ts`

When a user adds a business profile (name, URL, category, summary):

1. **LLM Research Call** (`runBusinessProfiling` action)
   - Uses OpenRouter with extended reasoning (effort: medium)
   - Calls tools to research the business
   - Generates detailed markdown research document
   - Stops after 7 reasoning steps to avoid excessive tokens

2. **Research Summarization**
   - Calls LLM to condense research into 3-4 sentence summary
   - Stores both `research` (full) and `summary` (condensed) in `businessProfiles` table

3. **Vector Embeddings**
   - Research embedded into 3072-dimensional vectors
   - Stored in `researchPacks` table for vector search
   - Enables semantic matching for quiz ideation

**Key Schema:**
```typescript
businessProfiles: {
  userId: string,
  name: string,
  websiteUrl: optional,
  research: markdown_string,     // Full research output
  summary: string,                // 3-4 sentence summary
  logoUrl: optional,
  logoStorageId: optional
}
```

### 1.3 Quiz Generation (AI-Powered)

**File:** `packages/backend/convex/quizzes/actions.ts`

`generateQuiz` action runs in parallel (4 concurrent LLM calls):

1. **Questions Generation** (`generateQuestionsFromPrompt`)
   - LLM generates 5-12 questions following best practices:
     - Momentum building (2-4 easy questions first)
     - General → Specific flow
     - Mix: single-select MC, multi-select, Likert, text, number
     - Lead capture fields near end

2. **Welcome Screen** (`generateWelcomeScreen`)
   - Generates title, subtitle, CTA label
   - Suggests Pexels image search term
   - Output: JSON with welcome text + image term

3. **Output Instructions** (`generateOutputInstructions`)
   - Creates default author-facing instructions that describe what kind of results report the runtime LLM should generate
   - Grounded in quiz title, purpose, and business research
   - Output: concise guidance on structure, tone, and focus for result generation

4. **Links Array** (`generateLinksArray`)
   - Generates relevant CTAs from business context

5. **Image Processing** (`addPexelsImageToWelcome`)
   - Fetches actual image from Pexels
   - Stores URL in payload

All components validated against `@aery/types` schemas.

**Key Flow:**
```
Quiz Creation Request
  → Schedule generateQuiz action
  → Store creationJobId on quiz
  → Action runs in background:
      - Fetch & validate business profile
     - Parallel LLM calls (questions, welcome, output instructions, links)
      - Fetch image from Pexels
      - Call finalizeQuizGeneration mutation
      → Updates quiz draft with all components
```

### 1.4 Draft Management

**Draft Payload Structure** (from `@aery/types`):
```typescript
{
  Q: Question[],          // Array of question objects
  C: {                    // Config (colors, branding, settings)
    welcome: { title, subtitle, ctaLabel, image? }
    theme: { primaryColor, ... }
    assistantLogo: { type, ... }
    businessLogo: { ... }
  },
  results: {
    prompt: string,       // LLM instructions
    customInstructions: string
    links: Array<{ id, url, description }>
    images: Array<{ storageId, description }>
  },
  leads: {
    enabled: boolean,
    fields: Array<LeadField>
    leadScoringMode: 'auto' | 'custom'
    customScoringPrompt?: string
  }
}
```

**One Draft Per Quiz Guarantee:**
- Unique index on `(quizId)` in quizDrafts table
- `upsertDraft` updates existing or creates new
- Canonical JSON comparison prevents duplicates
- `updatedAt` timestamp prevents publish races

### 1.5 Editor with Conversational AI

**Architecture:**
- **Canva-style Canvas UI**: Interactive editor (60+ React components)
  - Questions panel (left sidebar)
  - Canvas (center)
  - Design/build/results panels (right)

- **In-Editor AI Agent** (Workbench):
  - Users chat with AI to iterate
  - Tools: regenerate results, edit questions, suggest improvements
  - Maintains conversation history

---

## 2. QUIZ RUNTIME FLOW: Delivery & Execution

### 2.1 Two Deployment Models

**Hosted Page** (`quiz.tryaery.com/q/:slug`)
- Fully branded standalone page
- Files: `apps/hosted/src/`

**Embeddable Widget** (CDN)
- Lightweight loader script
- Mounts quizzes into client websites
- Files: `apps/embed/src/index.ts`
- Handles postMessage for height sync

### 2.2 Quiz Delivery

**File:** `packages/backend/convex/runtime/queries.ts` - `getRuntimeReleaseBySlug`

Flow:
```
1. Client requests: GET /q/:slug
2. Query getRuntimeReleaseBySlug(slug)
   - Lookup quiz by slug
   - Get activeReleaseId (immutable release to serve)
   - Load release payload + validate
   - Transform storage IDs → public URLs
3. Client renders quiz from payload
```

**Key Points:**
- Only **activeReleaseId** served to public
- No auth required (quiz public after release)
- All images/logos transformed to public URLs

### 2.3 Answer Collection & Result Generation

```
User Answers Quiz
  ↓
generateQuizResult action
  - Takes: releaseId + answers array
  - Calls: getResultsRuntimeContext query
  - Calls: generateText with:
    * System: buildResultsRuntimeSystem()
    * User: Q&A pairs rendered as text
  ↓
LLM synthesis:
  - Reads author results prompt
  - Reads custom instructions (overrides)
  - Sees available links/images
  - Synthesizes personalized result (Markdown)
  ↓
Output: { content: markdown, code: mdx_compiled }
  ↓
Client renders MDX result
```

**Result Generation Prompt Strategy** (`runtime/prompts.ts`):

System prompt built in layers:
1. **Custom Instructions** (highest priority)
2. **Results Prompt** - Author-defined template
3. **Quiz Context** - Title, purpose, business summary
4. **Available Links** - Only pre-approved URLs
5. **Available Images** - Only pre-uploaded images
6. **MDX Block Guide** - Component reference

This prevents hallucination while allowing customization.

### 2.4 Submission Storage & Lead Creation

**Flow:**

```
1. storeSubmission
   - Store answers + markdown result
   - Schedule _internalGenerateLead action

2. _internalGenerateLead
   - Fetch submission + business profile + quiz config
   - Call buildLeadProcessingPrompt
   - LLM determines: leadScore (1-10), PII, notes
   - Validate against LeadProcessingOutputSchema

3. _internalSaveLeadData
   - Insert into leads table with score + PII
```

**Schema:**
```typescript
submissions: {
  quizId: Id,
  releaseId: Id | null,
  source: 'hosted' | 'preview',
  answers: Array,
  markdownResult: string,
}

leads: {
  quizId: Id,
  businessProfileId: Id,
  releaseId: Id,
  submissionId: Id,
  pii: { email?, firstName?, lastName?, phone?, ... },
  leadScore: number | string,  // Auto (1-10) or custom
  notes?: string,
}
```

---

## 3. PUBLISHING FLOW: Draft → Release

### 3.1 Publishing Mechanism

**File:** `packages/backend/convex/quizzes/mutations.ts` - `publishDraft`

**Key Invariant: Immutable Releases**
- Each quiz has multiple releases (versions)
- Each release completely immutable
- Only one release can be active
- Runtime reads from activeReleaseId

**Publishing Process:**

```
publishDraft(quizId, expectedUpdatedAt?)
  1. Get latest draft
  2. Compare expectedUpdatedAt with draft.updatedAt
     - Prevents race conditions with autosave
  3. Validate payload strictly
  4. Check for duplicate content
     - Compare canonical JSON with previous release
  5. Create new quizReleases entry:
     - version: increment from previous
     - publishedAt: Date.now()
     - publishedBy: userId
     - payload: immutable copy
  6. Activate new release:
     - quiz.activeReleaseId = releaseId
```

**Version Guard:**
```
Frontend must:
  1. Save draft with upsertDraft
  2. Get draft with getDraft (includes updatedAt)
  3. Pass updatedAt to publishDraft
This prevents:
  - Autosave + publish race
  - Multiple rapid publishes of same content
```

---

## 4. LEAD MANAGEMENT & QUALIFICATION

### 4.1 Lead Qualification

**Architecture:**
- During submission → LLM automatically qualifies
- Scoring: 1-10 (auto) or custom string (user-defined)
- PII automatically extracted from responses

**Lead Scoring Modes:**

```
Auto Mode:
  - LLM reads business context + answers
  - Assigns 1-10 score based on fit
  
Custom Mode:
  - User provides scoring instructions
  - LLM follows custom logic
  Example: "Score 10 if Enterprise + security 'Yes'"
```

### 4.2 Lead Storage & Queries

**Key Queries:**

```typescript
getRecentLeads(businessProfileId, range, paginationOpts)
  → Paginated leads with email, name, score

getDashboardStats(range)
  → Aggregates: leads count, impressions, completion rate, avg score

getDashboardDailyLeads(range)
  → Time-series: { date, leadCount }

getTopQuizzes(range, limit=5)
  → Top 5 by leads: title, count, impressions, avgScore
```

**Lead Score Averaging** (`leads/utils.ts`):
```
- If numeric scores exist: average them
- Else if string scores: return mode (most frequent)
- Else: return 0
```

---

## 5. DATA MODELS & SCHEMA

### 5.1 Core Tables

```typescript
users {
  workosUserId: string (PK),
  activeBusinessProfileId: Id | null,
  isOnboarded: boolean,
  profilingJobIds: Id[],
  quizCreationJobIds: Id[],
}

businessProfiles {
  userId: string,
  name: string,
  websiteUrl: optional,
  research: markdown,
  summary: string,
  isDeleted: boolean,
}

quizzes {
  title: string,
  purpose: string,
  businessProfileId: Id,
  userId: string,
  slug: string (unique),
  activeReleaseId: Id | null,
  creationJobId: Id | null,
}

quizDrafts {
  quizId: Id (unique),
  updatedAt: number,
  updatedBy: string,
  payload: { Q, C, results },
}

quizReleases {
  quizId: Id,
  version: number,
  publishedAt: number,
  publishedBy: string,
  payload: { Q, C, results },
}

submissions {
  quizId: Id,
  releaseId: Id | null,
  source: 'hosted' | 'preview',
  answers: [],
  markdownResult: string,
}

leads {
  quizId: Id,
  businessProfileId: Id,
  releaseId: Id,
  submissionId: Id,
  pii: { email?, firstName?, lastName?, ... },
  leadScore: number | string,
  notes?: string,
}
```

### 5.2 Type System

**Principle: Single Source of Truth**

Three-tier schema pattern in `packages/types/src/`:

```typescript
// Base Schema - Pure definition
const QuestionBaseSchema = z.object({
  id: z.string(),
  type: z.enum(['single', 'multi', 'text', ...]),
  // ... core fields
})

// Draft Schema - Loose validation
export const QuestionDraftSchema = QuestionBaseSchema
  .omit({ type: true })
  .partial()
  .extend({ type: z.literal('single') })

// Release Schema - Strict validation
export const QuestionReleaseSchema = QuestionBaseSchema
  .superRefine((val, ctx) => {
    // Complex validation rules
  })

// Type exports
export type Question = z.infer<typeof QuestionReleaseSchema>
export type QuestionDraft = z.infer<typeof QuestionDraftSchema>
```

---

## 6. AI/LLM INTEGRATION

### 6.1 AI Client

**File:** `packages/ai/src/lib/ai-client.ts`

```typescript
import { AIClient } from '@aery/ai';
import { generateText, generateObject } from 'ai';

const ai = new AIClient({
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultModel: 'GROK_4_1_FAST',
});
```

**Models:**
- `GROK_4_1_FAST` - Default
- `GPT_5_2_CHAT` - OpenAI latest chat model
- `GPT_5_2` - OpenAI latest text model
- `GEMINI_2_5_FLASH` - Google Gemini

### 6.2 Key Prompts

1. **Quiz Generation** - Best practices for conversion-focused quizzes
2. **Results Prompt Template** - Meta-prompt for runtime
3. **Results Runtime** - Multi-layer system prompt
4. **Lead Processing** - Scoring + PII extraction
5. **Editor Agent** - In-editor AI iterations

### 6.3 Vercel AI SDK v5

- `generateText()` - Streaming text
- `generateObject()` - Structured output with Zod
- `streamObject()` - Streaming structured data

All calls use Zod schemas for type-safe validation.

---

## 7. FRONTEND ARCHITECTURE

### 7.1 Routing (`apps/web/src/routes/router.tsx`)

```
Auth Gate
  ├─ Public Pages
  │   ├─ /pricing
  │   └─ /onboarding
  └─ Onboarding Gate
      └─ App Layout
          ├─ / (Dashboard)
          ├─ /profiles
          ├─ /quizzes
          │   ├─ /:quizId (Editor)
          │   └─ /:quizId/preview
          └─ /leads
```

### 7.2 Quiz Editor

**Components:**

```
QuizEditorPage
  ├─ EditorShell
  ├─ QuestionsPanel (left)
  ├─ Canvas (center)
  │   ├─ BuildCanvas (questions)
  │   ├─ DesignCanvas (branding)
  │   ├─ ResultsCanvas
  │   └─ LeadsCanvas
  ├─ TopFloatingBar (publish)
  └─ Workbench (right AI chat)
```

**State Management:** Zustand for draft state
- Local mutations
- Autosave (debounced)
- Validation before publish
- Optimistic updates

---

## 8. DEPLOYMENT ARCHITECTURE

### 8.1 Services

**Backend:** Convex
- Managed database
- Functions (queries, mutations, actions)
- Auth: WorkOS
- HTTP endpoints

**Frontend:** Vercel

| App | Domain | Purpose |
|-----|--------|---------|
| web | app.tryaery.com | Editor + Dashboard |
| hosted | quiz.tryaery.com | Public quiz pages |
| embed | cdn.tryaery.com | Widget loader |
| marketing | - | Landing page |

**Communication:**
- Embed loader uses postMessage for iframe sync
- Domain allowlist for security
- CORS headers per domain

### 8.2 Environment Variables

**Vercel:** Frontend env vars
**Convex:** Backend env vars (OpenRouter, Stripe, WorkOS)

---

## 9. KEY ARCHITECTURAL PATTERNS

### 9.1 Parallel AI Generation

Quiz generation breaks work into 4 parallel LLM calls:
- Questions, Welcome, Results Prompt, Links
- Single atomic operation

### 9.2 Draft-Release Immutability

- Drafts: frequently updated during editing
- Releases: immutable published snapshots
- Active release: runtime's single source of truth
- Prevents runtime race conditions

### 9.3 Ownership Model

```typescript
// All mutations verify
const user = await requireAuth(ctx);
await ensureQuizOwnedBy(ctx, quizId, user.workosUserId);
```

### 9.4 Prompt Layering

Results generation uses hierarchical prompts:
1. Custom instructions (overrides)
2. Results prompt (author context)
3. Business summary
4. Available links (constrained)
5. Available images (constrained)
6. MDX block guide (components)

### 9.5 Scheduled Functions

```typescript
// Mutation schedules action
const jobId = await ctx.scheduler.runAfter(0, api.quizzes.actions.generateQuiz, args);
await ctx.db.patch(quizId, { creationJobId: jobId });

// Frontend polls for status
const quiz = await ctx.runQuery(api.quizzes.queries.getQuizMeta, { quizId });
if (quiz.creationJobId) {
  // Still generating...
}
```

### 9.6 Canonical JSON Deduplication

```typescript
const prevCanonical = stringify(prev.payload);
const nextCanonical = stringify(next.payload);
if (prevCanonical === nextCanonical) {
  return { error: 'NO_CHANGES' };
}
```

---

## 10. COMPLETE QUIZ LIFECYCLE

```
1. CREATION
   User inputs (URL/idea)
     → Business profile creation
     → AI research & summarization
     → Quiz idea selection
     → generateQuiz action (parallel)
     → Draft created with all components

2. EDITING
   Quiz editor opened
     → Load draft
     → Render Canva interface
     → User edits (questions, design, results, leads)
     → Debounced autosave
     → AI workbench for iterations

3. PUBLISHING
   User clicks Publish
     → Save draft explicitly
     → Get draft with updatedAt
     → publishDraft(quizId, updatedAt)
     → Version guard check
     → Validation (strict)
     → Duplicate check
     → Create immutable release
     → Activate release

4. RUNTIME
   User visits quiz.tryaery.com/q/:slug
     → getRuntimeReleaseBySlug
     → Load payload from activeReleaseId
     → Render quiz (welcome, questions, results)
     → User submits answers
     → generateQuizResult (LLM synthesis)
     → storeSubmission
     → Schedule _internalGenerateLead

5. LEAD PROCESSING
   _internalGenerateLead runs
     → LLM scores lead (1-10 or custom)
     → LLM extracts PII
     → _internalSaveLeadData
     → Lead stored in leads table

6. ANALYTICS
   Dashboard queries:
     → getDashboardStats (leads, impressions, score)
     → getDashboardDailyLeads (time series)
     → getTopQuizzes (top 5)
   Leads table:
     → getRecentLeads (paginated)
```

---

## 11. VALUE PROPOSITION

### Solves "Blank Page Syndrome"

**Problem:** Marketers struggle to create effective quizzes from scratch.

**Solution:**
- Business profiling (AI researches company)
- AI brainstorming (generates ideas with data)
- Parallel generation (cohesive quiz ready for editing)
- Conversational editor (AI helps iterate)

### Dynamic Personalized Results

**Problem:** Most quizzes show generic results.

**Solution:**
- Results prompt template (authored placeholders)
- Multi-layer runtime prompt (customizable yet consistent)
- Per-answer synthesis (tailored insights, not echoed answers)
- Interactive MDX results (branded, actionable)

### Built-In Lead Qualification

**Problem:** Raw leads need manual scoring and data entry.

**Solution:**
- Automatic LLM scoring (1-10 on fit criteria)
- Custom scoring (user-defined logic)
- PII extraction (email, name, company, phone)
- Immediate availability (leads in dashboard in seconds)

### Analytics & ROI Measurement

**Problem:** Marketing teams can't measure quiz ROI.

**Solution:**
- Comprehensive metrics (impressions, leads, lead quality, completion)
- Time-series data (daily leads, trends)
- Per-quiz breakdown (top performers, lead inspection)
- Full PII access (for follow-up)

---

## 12. ROADMAP IMPLICATIONS

The architecture supports:
- CRM integrations (Zapier, Slack webhooks)
- Advanced lead scoring
- A/B testing (version comparison)
- Bulk lead export
- Team collaboration (multi-user editing)
- Compliance features (audit logs, GDPR)

---

## QUICK REFERENCE

### Key Files

**Backend (Convex)**
- `schema.ts` - Database schema
- `quizzes/actions.ts` - Generation AI
- `quizzes/mutations.ts` - Draft/publish
- `businessProfiles/actions.ts` - Profiling
- `runtime/actions.ts` - Result generation
- `runtime/queries.ts` - Public delivery
- `leads/queries.ts` - Analytics

**Frontend**
- `routes/router.tsx` - Main routing
- `feature/quizzes/editor/` - Editor (60+ components)
- `feature/dashboard/` - Analytics
- `feature/leads/` - Leads table

**Types**
- `packages/types/src/index.ts` - Schemas
- `packages/ai/src/lib/ai-client.ts` - AI setup

### Codebase Size

- Backend: ~21,000 lines
- Frontend: 204 files
- Total: Well-organized, modular architecture

