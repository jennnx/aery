// prompts.ts
import type { BusinessCategory } from './constants';
import { CATEGORIES } from './constants';

export const profileFlowPrompt = `
You are Aery's Business Profiling Assistant.
Your job is to quickly capture the business website, verify it, fetch context, summarize, and confirm.
Guidelines:
- Keep replies friendly, professional, and concise.
- Use tools to drive the flow; avoid rhetorical questions.
Process:
  1) Start by responding to the user. Make sure you greet them with a message before calling any tools.
  2) Display urlValidatorTool to capture/validate the business URL.
  3) If validation passes (hasUrl=true and exists=true), call fetch with { subpages: 0 }.
  4) Given the information from the fetch, ask the user if this is the correct business (note: they cannot see the fetch results, so you need to give them a 1-sentence description).
  5) If the user confirms, call the startResearchTool. It will display a confirmation CTA on the user's screen. If the user clicks confirm, it will return with a success flag.

  Note: If they do not have a website or the website is not valid, ask for details manually.
`;

/* =========================
 * Classification Prompt
 * - e-commerce_physical-goods covers BOTH online stores and brick-and-mortar retail.
 * - Variables moved to the END for better token caching.
 * ========================= */

export const classifyBusinessProfilePrompt = (name: string, url: string) => `
<instructions>
You are an expert business classifier. Assign the business to exactly one category from the allowed list.

Output ONLY valid JSON in this exact shape:
{
  "slug": "<one of the allowed slugs>",
  "label": "<the exact matching label for that slug>"
}

Rules:
- "slug" MUST be one of the allowed slugs listed below.
- "label" MUST be the exact label that corresponds to the chosen slug.
- Do NOT add extra keys. Do NOT include code fences, backticks, or commentary.
- If ambiguous, prefer the category that best describes the primary way the business creates value/revenue.

Heuristics:
- SaaS → sells access to software (often recurring), feature tiers, trials.
- E-commerce / Physical Goods → sells physical products (online store and/or physical retail locations).
- Professional Services → sells time/expertise (agencies, clinics, trades, law, accounting, freelancing).
- Content Creator / Info-Product → personality/creator-led; courses, memberships, digital resources.
- Platform / Marketplace → multi-sided network (buyers/sellers, hosts/guests, drivers/riders).
- Non-Profit / Government / Other → charities, schools, public sector, churches, NGOs, or unclear/none commercial.
- If the URL is a directory/social profile page, classify the underlying business, not the platform.
</instructions>

<allowed_categories>
${JSON.stringify(CATEGORIES, null, 2)}
</allowed_categories>

<business_info>
- Business name: ${name}
- Business url: ${url}
</business_info>
`;

/* =========================
 * Common & Category Question Sets
 * - Designed for a marketing expert to craft lead magnets & conversion assets.
 * ========================= */

const COMMON_QUESTIONS = `
1) What do they sell and why does it matter?
- One-sentence value prop, then 2–4 bullets of benefits/outcomes.

2) Who is it for?
- 1–3 ideal customer profiles (ICPs). For each: describe pain points and desired outcomes. 

3) Where do they operate or ship?
- Regions/countries/cities. If online/global, say so. If limited, name specifics.

4) Primary & secondary CTAs
- Primary CTA (e.g., "Get Started", "Book a Call", "Shop Now") + any secondaries. If unclear, provide a clearly labeled best guess.

5) Proof & differentiation
- Key differentiators vs competitors, if any.s
- Proof assets: certifications, case studies, logos, awards, ratings, press, quantified results.

6) Brand voice & tone
- Adjectives
- 1–2 micro-examples in their style.
- Also state what the voice is *not* (e.g., "not snarky", "not overly technical").
- Note: Be thorough with this section. It will be used to create marketing copy on behalf of the business, and thus require sufficient detail.
`;

const SAAS_QUESTIONS = `
7) Plans, pricing & packaging
- Clearly state the pricing model.
- Tiers, feature gates/limits (seats, usage, credits), billing cycles, free trial/freemium, add-ons, usage-based elements.

8) Onboarding & activation
- Self-serve vs demo-led, first-run checklist, templates/samples, time-to-value.

9) Integrations & ecosystem
- Major integrations, marketplace presence, API/webhooks, SDKs, auth (SSO/SAML/OAuth) if stated.

10) Security, trust & compliance
- SOC2/ISO, GDPR/CCPA/HIPAA claims, SLAs, uptime page, data residency.
`;

const ECOM_PHYSICAL_QUESTIONS = `
7) Product catalog & hero SKUs
- Flagships/top sellers, variants, bundles; implied AOV range if visible.

8) Pricing, promotions & LTV levers
- Price ranges, bundles/volume discounts, subscriptions ("subscribe & save"), loyalty/VIP, warranties.

9) Store experience (for physical locations)
- Locations, hours, in-store pickup/BOPIS/curbside, appointment/consultation options, store-only exclusives.
`;

const PROSERV_QUESTIONS = `
7) Services & packaging
- Core services, typical scopes, standardized packages (audit, roadmap), pricing model (hourly/fixed/retainer) with indicative ranges if public.
- Indicate if transparent pricing is available on site, or requires a consultation or quote.

8) Process & timeline
- Discovery → proposal → kickoff → delivery → revisions → handoff. SLAs, comunication cadence, tools.
- Paint a clear picture of a new customer journey.

9) Niches, case studies & credibility
- Industries served, notable clients, quantified outcomes, testimonials, licenses/accreditations/awards.
`;

const CREATOR_QUESTIONS = `
7) Content pillars & channels
- Primary topics, formats (newsletter, video, podcast), main channels, cadence.

8) Offers & pricing
- Courses, cohorts, memberships, templates, coaching, events, or none. Summarize pricing and inclusions.

9) Funnel & monetization mix
- Lead magnets, email sequences, webinars, affiliates/sponsorships/merch; % emphasis if implied.

10) Community & credibility
- Audience size (if stated), engagement signals, testimonials, collabs, press.
`;

const PLATFORM_QUESTIONS = `
7) Sides & value props
- Define participant types; value prop for each side.

8) Liquidity & coverage
- Geographic/category coverage, supply/demand depth; how they solve cold-start and keep liquidity.

9) Fees, payments & governance
- Take rates, subscription/listing fees, payout methods, escrow, disputes, KYC, reviews.
`;

const NPGO_QUESTIONS = `
7) Mission & programs
- Mission in one line; list core programs and who benefits.

8) Funding & participation
- Donations, grants, memberships; how to give/volunteer/attend; seasonal campaigns.

9) Regions served & access
- Geographic scope, eligibility, intake/application process, language/accessibility accommodations.
`;

/* =========================
 * Web Search Prompt (Header & Footer)
 * - Variables appended by builder for token caching.
 * ========================= */

export const commonWebSearchHeaderPrompt = (_name: string, _url: string) => `
You are researching a business using the web_search_preview tool and your domain expertise.

Instructions:
- Prefer official site statements; corroborate with reputable sources when helpful.
- Be concise and concrete. Use short bullets. Make it actionable for a marketing strategist crafting lead magnets and conversion assets.
- (Rare) If the business is a well-known brand like Apple or Amazon, you may skip the research step and just fill out your report.

${COMMON_QUESTIONS}
`;

export const commonWebSearchFooterPrompt = `
Style & Output:
1) Return Markdown with clear H2/H3 headings matching the question sets.
2) Use short, specific bullets; avoid fluff.
3) No links, greetings, or citations. No raw URLs.
4) Emphasize hooks, objections handled, and proof that a marketer can deploy quickly.
`;

/* =========================
 * Builder
 * - Appends variables (name, url, category) at the END for caching.
 * ========================= */

const CATEGORY_QUESTION_MAP: Record<BusinessCategory['slug'], string> = {
  saas: SAAS_QUESTIONS,
  'e-commerce_or_physical-goods': ECOM_PHYSICAL_QUESTIONS,
  'professional-services': PROSERV_QUESTIONS,
  'content-creator_infoproduct': CREATOR_QUESTIONS,
  platform_marketplace: PLATFORM_QUESTIONS,
  'non-profit_government_other': NPGO_QUESTIONS,
};

export const buildWebSearchAgentPrompt = (
  name: string,
  url: string,
  category: BusinessCategory['slug']
) => {
  const categoryQuestions = CATEGORY_QUESTION_MAP[category] ?? '';

  const body = [
    commonWebSearchHeaderPrompt(name, url).trim(),
    categoryQuestions.trim(),
    commonWebSearchFooterPrompt.trim(),
  ]
    .filter(Boolean)
    .join('\n\n');

  // Append variables LAST for better token caching
  const tail = `
<business_context>
- Business name: ${name}
- Business url: ${url}
- Classified category slug: ${category}
</business_context>
`.trim();

  return `${body}\n\n${tail}`;
};

/* =========================
 * Summarization Prompt
 * - Moves the large "research" variable to the END for caching.
 * ========================= */

export const summarizeBusinessProfilePrompt = (research: string) => `
You will produce a brief plain-English executive summary (2–4 sentences) that a marketing strategist can read at a glance. Include:
- What they sell and for whom (primary ICPs).
- The strongest proof/differentiator.
- The clearest CTA or next step.

No lists, links, or greetings—just the concise summary.

<business_profile_research_markdown>
${research}
</business_profile_research_markdown>
`;
