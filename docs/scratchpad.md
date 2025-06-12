# Aery Product Scratchpad

**Date:** June 11, 2025  
**Purpose:** Comprehensive documentation of current product decisions and architecture for Aery

## Forward

So far, we have useful research docs, an initial PRD, and helpful docs such as the ui-ux guideline. However, since the initial publishing of those docs, a lot of specs have changed. This doc serves as the current source-of-truth for our product direction.

Your task is to read through the doc thoroughly, understand the direction, and follow the user's specific requests that they will give you afterwards.

## Product Overview

Aery is an AI-powered platform designed to help businesses create high-converting quiz-based lead magnets with ease, then analyze, score, and sync those leads into their existing CRM systems. We've deliberately focused on quizzes as our sole lead magnet type (despite considering calculators, downloadables, widgets, etc.) because they have the highest conversion rates and allow us to maintain product focus.

## Core Value Proposition

1. **Easy Lead Magnet Creation**: Businesses can create sophisticated, personalized quizzes without technical expertise
2. **Lead Analysis & Scoring**: Automatic AI-powered lead scoring and analytics
3. **Seamless Integration**: Export and sync leads to existing business tools

## Key User Definitions

- **Users**: Businesses using Aery to create quizzes
- **End Users**: The customers/visitors who take the quizzes (our "user's users")
- **Leads**: End users who have completed a quiz and provided contact information

## Major Product Components

### 1. Business Profiling System

**Purpose**: Gather comprehensive business information to enable personalized, effective quiz generation.

**Core Concepts**:

- One-to-many relationship between Users and Business Profiles (limited by subscription plan)
- One "active" business profile at any time (stored in Redis per session)
- Future consideration: Organization mode with team invites (postponed due to complexity)

**Required Information**:

- Business name (required)
- Website URL (required)
- Additional fields: category, target customer, product offerings, etc.

**Onboarding Flow**:

1. First screen: "Enter your business website URL" (with skip/manual entry options)
2. Automatic "Business Profiling Job" triggers:
   - Perplexity API call for business insights
   - Web crawling tool for website content
   - BrightData API for additional business information
   - Summarizer agent synthesizes into `BusinessProfileData` object
3. User reviews and edits collected data

**Smart Features**:

- Auto-dispatch profiling job if user signs up with business email (@company.com)
- Makes app feel more responsive as data is ready by email verification
- Multiple input methods: URL, text description, PDF/markdown uploads
- Future: Guided chat flow for profile creation

**Management**:

- `/business-profile` page for viewing/editing profiles
- Create new profiles with similar workflow to onboarding
- Switch active profile via sidebar or dedicated UI elements

### 2. Quiz System

**Quiz Definition**: Lead magnets that ask users questions and provide valuable outputs (PDF, markdown, email, "thanks for registering", etc.)

**Deployment Methods**:

1. **JS Snippet**: Embed on user's website via CDN
2. **Hosted Page**: Aery-hosted simple page with public URL

**Creation Flow** (Black Box - Details TBD):

1. User clicks "New Quiz" in sidebar
2. Chat-based wizard/creation flow opens
3. AI uses business profile data to generate quiz
4. Natural language editing capabilities
5. _Full implementation details to be planned separately_

**Publishing Flow**:

- "Publish" button (top right of edit-quiz page)
- Choose between JS snippet or hosted page
- Version management features (TODO for MVP):
  - Pause/unpause functionality
  - Update existing published quizzes
  - Push new versions
- Design pattern similar to Webflow/Make.com

### 3. Lead Management & Analytics

**Lead Creation**:

- End user completes quiz → Provides contact info → Becomes a `Lead`
- Minimum requirement: One contact method (email, phone, address, fax, carrier pigeon station, etc.)

**Dashboard (`/`)** - Birds-eye view includes:

- Total leads count
- Top-performing quizzes
- API credit consumption
- Lead management interface
- Various performance widgets

**Quiz Detail Page (`/quizzes/:id`)**:

- Individual quiz performance breakdown
- Quiz-specific lead analytics
- Export options

**Export/Sync Options** (Available in both views):

- CSV download
- CRM integration (see Lead Syncing section)

### 4. AI-Powered Features

**Quiz Result Generation**:

- Formula: `Result = f(end user's answers, aery user's specifications)`
- AI generates uniquely valuable, personalized responses
- Example: Workout plan quiz combines user's fitness data with business's unique instructions
- Output formats: PDF, email, web display, redirect
- Key differentiator: Not generic templates but AI-customized responses

**Quiz Scoring**:

- Formula: `Score = f(end user's answers, aery user's specifications)`
- Business sets scoring criteria or defaults to "AI best judgment"
- Score calculated upon contact info submission
- Stored with lead for prioritization and analysis

### 5. Integration Platform (Lead Syncing)

**Core Integrations**:

- **HubSpot** (with custom property support)
- **Mailchimp** (list and tag management)
- **Zapier** (for 3000+ other integrations)
- **CSV export** (manual fallback)

**Sync Model – "Smart Push"**:

- **Default behavior**: Real-time push on lead creation (immediately after quiz completion)
- **Duplicate prevention**: Check for existing contacts before creating new ones
- **Field mapping**: Auto-map common fields (email, name, quiz_name, score, completion_date) with ability to customize
- **Lead enrichment**: Include quiz-specific data as custom properties/fields in destination system
- **Failure handling**: Automatic retry with exponential backoff; failed leads queued for manual review

**User Experience**:

- **One-click setup**: OAuth connection to destination platform
- **Per-quiz configuration**: Each quiz can sync to different lists/pipelines/tags (part of quiz creation/editing flow)
- **Smart defaults**: Pre-configured field mappings based on destination platform
- **Sync status**: Real-time view of sync status, recent syncs, and any errors
  - No explicit, separate dashboard. But Main Dashboard will have alerts/section for sync status. quiz/:id page will have a sync status as a property of the quizzes in the data tables.
- **Manual controls**: Ability to re-sync specific leads or date ranges
- **Test mode**: Send test lead before going live

### 6. Help & Documentation

**In-App Support**

- Thoughtful tooltips throughout the application
- Contextual help where needed

**Dedicated Help Page** - Essential topics:

- How to set up auto-syncing to your CRM
- How to embed JS snippet on various platforms (WordPress, Webflow, etc.)
- Additional documentation as features develop

### 7. Authentication & Account Management

**Provider**: WorkOS with standard session patterns

**Supported Methods**:

- Email/Password
- Magic Link
- Google OAuth

**Standard Flows**:

- Login
- Magic Link
- Signup
- Password reset
- Email verification

### 8. Billing & Subscription Plans

**Payment Provider**: Stripe (with WorkOS plugin integration)

**Pricing Structure**:

- No free tier
- 14-day free trial for all plans
- Three subscription tiers: Launch, Pro, Business
- Monthly billing with yearly discount option

**Plan Limitations** (Examples, NOTHING set in stone yet):

- Maximum leads collected
- Total number of quizzes
- API/generation credits (TBD - considering credit system)

## Technical Context

**Repository**: @summon-aery/zen (internal codename)  
**Architecture**: Full-stack monorepo with Vue.js frontend and Hono backend  
**Key Technologies**: TypeScript, PostgreSQL, Redis, BullMQ for jobs

## Open Questions & TODOs

- **Quiz Creation Flow**: Needs detailed planning session
- **Version Management**: Logic for pause/update/versioning of published quizzes
- **Billing Details**: Finalize credit system and exact plan limitations
- **Template Library**: Consider pre-made quiz templates for future
- **Team/Organization Features**: Multi-user access postponed but on roadmap

## Next Steps

- Answer the open Questions and TODOs
- Document detailed user flows for each component
- Create updated PRD with these specifications
- Update UI/UX documentation with new screens
- Plan quiz creation flow in detail

---

_This scratchpad represents our current thinking as of June 11, 2025. It will evolve as we refine the product vision and implementation details._
