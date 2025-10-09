// prompts.ts
import type { businessCategories } from '@aery/ai';
import { aeryPrompt } from '../utils/aeryprompt';

export type Categories = typeof businessCategories.options;

export const profileFlowPrompt = `${aeryPrompt(true)}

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

const COMMON_QUESTIONS = `
1) What do they sell and why does it matter?

2) Who is it for?
- Describe the ideal customer profile.

3) Primary & secondary CTAs
- Primary CTA (e.g., "Get Started", "Book a Call", "Shop Now") + any secondaries.
- If unclear, provide a clearly labeled best guess.

4) Proof & differentiation
- Key differentiators vs competitors, if any.
- Proof assets: certifications, case studies, logos, awards, ratings, press, testimonials, quantified results.

5) Brand voice & tone
- Brand voice explained in two sentences.
- Give three verbatim examples of copy from their website or social media that demonstrate the brand voice.
`;

const SAAS_QUESTIONS = `
6) Go into greater detail about product and its major features
- What problem does the product solve?
- What are 3-4 major features of the product?

7) Differentiate from competitors
- What are the unique selling points and key differentiators of this product compared to competitors?

8) Plans, pricing & packaging
- Clearly state the pricing model:
  - How many plans are offered?
  - What are the features of each plan?
  - How are the plans priced?
- Free trial/freemium, add-ons, usage-based elements.

9) Integrations & ecosystem
- Major integrations, marketplace presence, API/webhooks, SDKs, auth (SSO/SAML/OAuth) if stated.

10) Security, trust & compliance
- Any geographic restrictions for service?
- SOC2/ISO, GDPR/CCPA/HIPAA claims, SLAs, uptime page, data residency.
`;

const ECOM_PHYSICAL_QUESTIONS = `
6) Positioning & Pricing
- What is the business's positioning in the market — what makes them unique?
- How is their pricing positioned in the market? Low-end? Diverse & Mid-Range? Ultra High-End? Something else?

7) Location
- Where is the business located, and where do they serve?

8) Catalogue Size
- Approximately how many items do they sell? One? 2-10? Hundreds?

9) Hero Product(s)
- Does the business have a specific hero product or flagship productline? If so, what is it?
- Name 1-3 hero products.

10) Fulfillment, Delivery & Returns
- How do they fulfill orders?
- How do they deliver orders?
- How do they handle returns?
`;

const SERVICE_QUESTIONS = `
6) Services
- List all core services the business offers.

7) Location
- Where is the business located, and where do they serve? Physical? Remote? Both?

8) Pricing
- How does the business make money?
- Is a transparent pricing page or model available on the site?
- If so, how is the pricing structured?
- If not, indicate if a consultation or quote is required.

9) Process & timeline
- Discovery → proposal → kickoff → delivery → revisions → handoff. SLAs, comunication cadence, tools.
- Paint a clear picture of a new customer journey.

10) Niches, case studies & credibility
- Notable clients served
- Quantified outcomes, testimonials, awards, etc.
- Years in business
`;

const OTHER_QUESTIONS = `
6) Business Details: In a long, expanded summary, describe the business in detail.
- What do they sell, who is it for, how do they make money, what is their positioning, where do they serve, and so on.
- Write about 3-4 paragraphs.
`;

/* =========================
 * Web Search Prompt (Header & Footer)
 * - Variables appended by builder for token caching.
 * ========================= */

export const buildBusinessProfilePrompt = (
  name: string,
  url: string,
  category: Categories[number],
  summary: string
) => `
${aeryPrompt(false)}

<Instructions>
In this task, you are given some basic information about a business. Your goal is to answer the questions below to the best of your ability.
You have access to a few tools, including a search tool which does a smart web search for a plain-english query,
as well as a fetch tool that fetches the URL's content (and relevant subpages) as readable Markdown. Use them generously to gather information.
You will use these tools to gather information and write a final report, as well as a summary of the business.
</Instructions>

<Guidelines>
If at any point you are unsure about an answer or can't find the information, leave it as <NEED_CLARIFICATION> in the final report.
If at any point a tool call fails, try it up to 2 more times. If it still fails, try a different approach.
Exception: If the business in question is an incredibly well-known brand like Apple or Amazon, skip the tool calling steps and rely on your knowledge to answer the questions.
Give your report in markdown with clearly organized sections and headings.
</Guidelines>

<Tool Use Tips>
I recommend you use the fetch tool with at least 3 subpages, searching for common pages like 'about' and 'pricing'.
</Tool Use Tips>

<Business Details>
Business Name: ${name}
Business URL: ${url}
Business Summary: ${summary}
</Business Details>

<Questions>
${COMMON_QUESTIONS}
${category === 'saas' ? SAAS_QUESTIONS : ''}
${category === 'e-commerce' ? ECOM_PHYSICAL_QUESTIONS : ''}
${category === 'services' ? SERVICE_QUESTIONS : ''}
${category === 'other' ? OTHER_QUESTIONS : ''}
</Questions>
`;

export const summarizeBusinessResearchPrompt = (research: string) => `
Instructions: Given the following research result, write a concise, easy-to-read and well-written 2-sentence summary of the report. Think of it as an executive summary. Ensure you cover AT LEAST the following points:
- The product or service they offer (and the problem they solve)
- Their market positioning - both strategic and pricing.
- Specific plans, products, or bundles they offer — with price points if possible.

Style Guidelines: Do not use markdown, use only plain text. I recommend you start the report with "[Your business] is...", filling in the business name.

Here is the research report:

${research}
`;
