# Aery PRD

## Purpose & Motivation

- **Problem**: SMB marketing teams need more qualified leads but lack time, budget, and technical talent to build high‑converting interactive content.
- **Insight**: Quizzes capture 3–5× more opt‑ins than PDFs/webinars yet are painful to ideate, write, and code.
- **Solution**: **Aery** turns a company URL into a fully‑functioning, personalized quiz funnel in <60 seconds, eliminating “blank‑page syndrome” and dev overhead.

## Target Customer

- **Primary ICP**: In‑house marketing managers / growth leads at U.S. SMBs (10–200 employees) who own lead‑gen KPIs, are non‑technical, and are measured on lead volume & quality.

## Product Summary

Aery is an AI‑first SaaS that profiles a business, auto‑creates an interactive quiz, allows chat‑based edits, and syncs captured leads to the user’s CRM.

### MVP Feature List (MVP only)

1. **Business Profiling**

   - Auto‑generate a business profile from the company URL via Perplexity.
   - Store a detailed version in the database; surface a concise summary in‑app.
   - Users may rerun profiling or manually edit at any time.
   - Accept optional PDF/Doc uploads to enrich context.

2. **AI Quiz Ideation**

   - Produce 3‑5 quiz concepts aligned with business profile and campaign goal.
   - Rank each idea by expected conversion potential.
   - Allow title, description, and CTA edits before generation.

3. **AI Question & Branching Generation**

   - One‑click creation of full question sets for a selected idea.
   - Auto‑build branching logic, scoring weights, and result templates.
   - Supports all MVP archetypes (diagnostic, recommendation, personality).

4. **Chat‑Based Visual Editor**

   - Natural‑language edits (e.g., “Tone softer,” “Remove Q7”).
   - Visual logic grid for manual branching tweaks.
   - Version history with undo.

5. **Onboarding Flow (60‑Second Quick Start)**

   - URL → profile → auto‑generate & preview a deploy‑ready quiz.
   - Drafts are handled in backend docs; omitting implementation detail here.
   - Uses "One‑Click Generation" internally; appears only during first‑run onboarding.

6. **Lead Capture & AI Lead Scoring**

   - Customizable capture fields (email, phone, etc.).
   - Configure gating logic: front, mid, or post‑quiz.
   - Attach AI‑derived lead score to each submission.
   - Sync to HubSpot, CSV export, and generic webhook.

7. **Deployment Options**

   - JavaScript snippet/iFrame embed for any site.
   - Hosted stand‑alone landing page.

8. **Dashboard (Home)**

   - High‑level KPIs: total leads, conversion rate, lead quality, drop‑off points.
   - Quick health alerts (e.g., sudden CTR drop).

9. **Advanced Analytics (via PostHog)**

   - Drill‑down at `/quizzes/:id`: question‑level drop‑offs, completion time, device/source breakdowns.
   - Date‑range filters and export.

10. **Usage & Billing**
    - Tiered limits ($29/$99/$249) + token meter.
    - In‑app upgrade & billing portal.

### Out‑of‑Scope (non‑exhaustive)

- Non‑quiz content types (calculators, ebooks, etc.)
- Shopify storefront app & checkout integration
- Automated email drips / full marketing automation suite
- Advanced A/B self‑optimizing variants
- Native mobile app
- Multi‑language quiz generation
- White‑label/agency multi‑client dashboards

## Current Goal

Ship MVP, achieve: user publishes first quiz and collects ≥10 leads during 30‑day free trial → validates conversion uplift & willingness to pay. Target beta launch: **Q4 2025**.
