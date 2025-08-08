# Aery: AI-Powered Lead-Gen Quizzes (MVP)

## What & Why

Aery is an AI-driven platform that lets SMB marketing teams and e-commerce brands quickly build, deploy, and manage intelligent quizzes as lead magnets—no design or dev skills required. By combining business profiling, AI-powered quiz generation, and dynamic quiz experiences, Aery helps teams collect higher-quality, better-engaged leads faster.

## Target Users

Primary: In-house marketing teams at small-to-medium businesses
Secondary: E-commerce merchants seeking interactive product recommendations

## Core User Journey

- Business Profiling: In order to create relevant content for the business (i.e. Aery's user), we need to truly understand their business.
  - Input via website URL
  - Asynchronous AI pipeline (classification → web research → structured data → summary generation) via background jobs
  - Stores in our backend the company's offerings, target audience, positioning, tone, etc.
- AI-Powered Quiz Creation & Editing
  - No blank page syndrome. Answer a few basic questions, and our AI researches the web and generates a quiz.
  - Interactive Figma/Typeform-like canvas. Manual drag-and-drops, text edits, etc.
  - AI-powered edits _everywhere_. Use it to:
    - Modify questions and answers
    - Create branching logic
    - Brainstorm new questions
    - Make large, general questions with the 'general chat'
    - Config changes: Lead collection fields, cover page, double opt-in, etc.
- End-User (our user's users) Quiz Experience
  - Embeddable JavaScript snippet or hosted public URL
  - Dynamic Results
    - Example: User answers questions -> Backend LLM generates personalized workout plan: no longer static cookie-cutter results for lead magnets
- Lead Management & Insights
  - Automated AI scoring of responses (lead score)
  - Automatic sync to CRM
- Dashboard & Analysis view: scores, answer details, notes
  - Aery, at its core, is a data-driven platform.
  - We'll spend lots of time providing a powerful analytics dashboard.
  - Dashboard Types:
    - Main Dashboard (across all quizzes)
    - Quiz-specific dashboard
    - Lead-specific dashboard for individual details and question-by-question replay
- Export CSV or HubSpot integration
- Account settings, profile, appearance, user deletion

## Technical Architecture

Turborepo + pnpm.

Front-end: React + React-Router + Vite + Tailwind CSS + Shadcn UI
Back-end: Convex

`apps/web`: Front-end app
`apps/embed`: Embeddable quiz component
`apps/quiz`: Hosted public quiz page
`packages/ui`: Shared UI components
`packages/backend`: Shared backend code

## Non-Functional Requirements

Performance: Fast page loads; clear loading states during LLM calls
Security: Email verification, rate limiting, CAPTCHA, prompt-injection guards
Analytics: PostHog event tracking across signup → publish funnel
Scalability: Background jobs, queueing, Redis caching

## Roadmap & Next Steps

- Finalize pricing tiers & AI Credit allocations
- Expand quiz types (polls, calculators)
- Advanced analytics dashboard
- Additional integrations (Salesforce, Marketo)
- Team permissions & collaboration features

---

See also: [Glossary](./glossary.md), [Quiz Data Model](./quiz-data-model.md)
