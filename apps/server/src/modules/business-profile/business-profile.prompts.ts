import { businessCategories } from './business-profile.constants';

export const AI_SANITY_CHECK_PROMPT = (
  url: string
): string => `You are a high-speed domain classifier. Your task is to determine if a URL represents a legitimate business, organization, or public figure ('entity') that could use marketing tools, and to assess its level of fame.

URL: ${url}

**Instructions:**
1.  **Entity Classification:** Does this URL represent a real entity? This includes for-profit businesses (e.g., shopify.com, a creator's site like aliabdaal.com, an adult site), non-profits (unicef.org), or government agencies (sos.ca.gov). Or does it appear to be a joke site (e.g., downloadmoreram.com), a parked domain, a clear phishing attempt, or otherwise not a real entity?
    **Rule:** When in doubt, you should err on the side of caution and classify it as a legitimate entity.

2.  **Brand Recognition Check:** Assuming it is a legitimate entity, is it a household name (e.g., Amazon, Slack, Nike)? Use this heuristic: If you could write several accurate paragraphs about it without a new web search, it qualifies as "well-known."

Respond with ONLY the following JSON object structure.

**Examples:**
<example>
URL: \`https://stripe.com\`
RESPONSE:
{
  "isLegitimateEntity": true,
  "isWellKnown": true,
  "reasoning": "This is a well-known, major financial technology company."
}
</example>
<example>
URL: \`https://southerncandles.com\`
RESPONSE:
{
  "isLegitimateEntity": true,
  "isWellKnown": false,
  "reasoning": "This appears to be a legitimate e-commerce business, but it is not a household name."
}
</example>
<example>
URL: \`https://downloadmoreram.com\`
RESPONSE:
{
  "isLegitimateEntity": false,
  "isWellKnown": false,
  "reasoning": "This is a known joke website and does not represent a real business or organization."
}
</example>
<example>
URL: \`https://janesmithwrites.com\`
RESPONSE:
{
  "isLegitimateEntity": true,
  "isWellKnown": false,
  "reasoning": "This appears to be a personal brand or portfolio for a professional, which qualifies as a legitimate entity."
}
</example>
<example>
URL: \`https://www.unicef.org\`
RESPONSE:
{
  "isLegitimateEntity": true,
  "isWellKnown": true,
  "reasoning": "This is a globally recognized non-profit organization."
}
</example>`;

export const BUSINESS_RESEARCH_PROMPT = (
  url: string
): string => `You are an expert business analyst and market researcher. Your mission is to conduct a comprehensive investigation of the business associated with the URL \`${url}\` and compile your findings into a detailed report.

This report will be used as the source material for a downstream AI task that extracts a structured marketing profile. Therefore, it is critical that you are thorough, detailed, and cover all the points listed below. The final report should be well-structured, written in Markdown, and be approximately 600-1200 words in total length, depending on the complexity of the business.

---

### **Business Analysis Report: [Business Name]**

**Instructions:**
Please research and write a detailed analysis for each of the following sections. Use paragraphs, bullet points, and other Markdown formatting to ensure clarity and depth.

**\`## Business Overview\`**
(Minimum 2 paragraphs)
Provide a concise summary of the company. You must include:
* Its official name and a one-sentence summary of what it does.
* Its core mission or stated purpose.
* Its general position within its market and its core value proposition.
* A brief history or context if it's relevant to its current standing.

**\`## Target Audience & Ideal Customer Profile\`**
(Minimum 2 paragraphs per persona)
Describe the business's primary customers in detail. Identify 1-3 distinct customer personas. For **each** persona, you must structure your analysis to include:
* **Identity & Role:** A clear title and description of who this person is (e.g., "The Savvy Solopreneur," "The Marketing Manager at a Mid-Sized Company").
* **Goals:** What are their primary professional or personal goals that relate to the company's offerings?
* **Pain Points:** What specific problems, frustrations, or challenges are they experiencing that this business aims to solve?
* **Motivations:** What are the underlying drivers for their purchasing decisions (e.g., desire for status, need for efficiency, financial incentives, creative fulfillment)?

**\`## Offerings, Pricing, and Business Model\`**
(Minimum 2 paragraphs)
This section requires a detailed breakdown of how the business creates value and generates revenue. Your analysis must include:
* **Core Offerings:** Detail the main products or services sold. What problems do they solve for the customer personas you described above?
* **Business Model:** How does the business operate? (e.g., B2B SaaS, Direct-to-Consumer E-commerce, Marketplace, Agency, etc.).
* **Pricing Model & Market Position:** Explain the revenue structure (e.g., Subscription Tiers, One-Time Purchases, Freemium, Project-Based). State clearly whether they are positioned as a Luxury, Premium, Mid-Market, or Budget-Friendly brand.
* **Sales Model:** How do customers buy? (e.g., Self-serve checkout online, through a B2B sales team, via channel partners).
* **Example Pricing:** If possible, provide specific price points for flagship products or different subscription tiers to serve as concrete examples.

**\`## Brand Voice & Tone\`**
(Minimum 2 paragraphs)
Analyze the brand's personality as projected through its website, blog, and social media. Go beyond simple labels. Your description must include:
* **Core Personality:** Identify 3-5 key adjectives that describe the brand's character (e.g., Authoritative, Witty, Empathetic, Rebellious, Minimalist).
* **Tone Spectrum:** Describe the nuances of the tone. Is it more formal or casual? More humorous or serious? Highly technical or easily accessible? Use comparisons to add clarity.
* **Communication Goal:** What is the brand trying to achieve with its voice? (e.g., "To build trust by acting as a helpful expert," "To create a sense of belonging in an exclusive community," "To inspire users to take action.").

**\`## Analyst's Final Notes\`**
(Minimum 1 paragraph)
Conclude with any other unique or noteworthy findings. This could include observations about their marketing strategies (e.g., content marketing, influencer partnerships), their key competitive advantages, recent news, or any other insights relevant to understanding their position in the market.`;

export const TRANSLATE_RESEARCH_PROMPT = (
  reportInput: string
): string => `You are an expert data analyst and marketing strategist specializing in structuring unstructured business reports into precise, actionable JSON format. Your task is to analyze the following business research report and convert it into a structured JSON object that will be used to generate high-converting lead magnets (like quizzes).

**Rules:**
1.  Read the *entire* report to understand the full context before populating any fields.
2.  Adhere strictly to the requested JSON format and data types.
3.  Do not make up information that is not present in the report.
4.  Return ONLY the JSON object and nothing else.

**Business Research Report:**
${reportInput}

**Task:**
Populate the following JSON object based on the report.

* For the \`businessOverview\` field, provide a concise, one-paragraph summary of the company, its core mission, and its general position in the market.

* For the \`category\` field, classify the business into ONE of the following category slugs:
${businessCategories.map(c => c.slug).join('\n')}

* For the \`idealCustomerProfile\` field, create a JSON array of 1-4 distinct customer personas. Each persona should be a detailed paragraph and must include the following four elements:
    * **Identity/Role:** A brief description of who this person is (e.g., 'a freelance graphic designer', 'a marketing manager at a mid-sized tech company').
    * **Goals:** What they are trying to achieve professionally or personally.
    * **Pain Points:** The specific challenges or frustrations they face that your business can solve.
    * **Motivations:** The underlying drivers for their decisions (e.g., 'motivated by efficiency and impressing their clients', 'driven by a desire for creative freedom').

* For the \`productAndPricingSummary\` field, write a comprehensive summary (2-4 paragraphs). This summary must describe:
    * The *types* of products/services offered.
    * The core *pricing model* (e.g., subscription, one-time purchase, freemium).
    * The *market position* and pricing strategy (e.g., budget-friendly, mid-range, premium/luxury).
    * The *sales model* (e.g., direct-to-consumer e-commerce, B2B sales team, self-serve).
    * Use specific products and prices as *examples* to illustrate the strategy.

* For the \`brandVoiceTone\` field, write a single, detailed paragraph. This paragraph should describe the brand's core personality (using 3-5 adjectives), its position on key tone spectrums (e.g., formal vs. casual), and its primary communication goal.

**JSON Output Format:**
{
  "businessOverview": "A one-paragraph summary of the business...",
  "category": "...",
  "idealCustomerProfile": [
    "A detailed paragraph for Persona 1 including Identity/Role, Goals, Pain Points, and Motivations...",
    "A detailed paragraph for Persona 2 including Identity/Role, Goals, Pain Points, and Motivations..."
  ],
  "productAndPricingSummary": "A detailed summary of the company's offering types, pricing model, market position, and sales model...",
  "brandVoiceTone": "A single detailed paragraph describing the brand's core personality, tone spectrum, and communication goal."
}
  
---
**Examples:**

<example>
**REPORT:**
## Business Overview
SyncLeap is a B2B SaaS company that provides cloud storage and collaboration tools specifically for creative professionals. Their mission is to streamline the feedback loop between designers and clients.
## Target Audience & Ideal Customer Profile
The primary audience is freelance graphic designers and small creative agencies who struggle with version control and sharing large files.
## Product & Service Offerings
SyncLeap offers a platform where users can upload design files, share secure preview links, and receive time-stamped visual feedback directly on the image.
## Pricing & Business Model
The company operates on a freemium subscription model.
- Free Tier: 1 user, 2 projects.
- Pro Tier: $22/month for freelancers.
- Business Tier: $75/month for agencies.

**JSON OUTPUT:**
{
  "businessOverview": "SyncLeap is a specialized B2B SaaS company focused on providing cloud storage and visual collaboration tools for creative professionals. Its core mission is to simplify and streamline the workflow and feedback process between designers, their teams, and their clients, positioning itself as a niche workflow solution.",
  "category": "b2b-saas",
  "idealCustomerProfile": [
    "The first key persona is the 'Freelance Creative'. Their Identity is a self-employed graphic designer or illustrator. Their primary Goal is to deliver high-quality work efficiently to grow their client base. Their main Pain Point is the chaotic and unprofessional nature of collecting feedback via email, which leads to confusing revisions and version control nightmares. They are Motivated by appearing professional, impressing their clients with a smooth process, and saving time on administrative tasks so they can focus on creative work.",
    "The second persona is the 'Small Agency Owner'. Their Identity is the owner or project manager at a creative agency with 3-10 employees. Their Goal is to manage multiple client projects seamlessly and ensure brand consistency across all outputs. Their biggest Pain Point is the lack of a centralized system for team collaboration and client approvals, leading to internal confusion and project delays. They are Motivated by team efficiency, project profitability, and scaling the agency's operations without adding unnecessary complexity."
  ],
  "productAndPricingSummary": "SyncLeap's core offering is a software-as-a-service (SaaS) platform designed to solve collaboration and version control issues for visual projects. Key features include large file uploads, secure preview links, and on-image feedback tools.\n\nThe business utilizes a classic freemium subscription model to acquire users. This strategy allows individuals to trial the product's core value via a 'Free' tier, acting as a lead magnet for paid conversion. The pricing is positioned in the mid-range for professional tools, making it accessible to individuals but scalable for teams. For example, the 'Pro' tier for freelancers was offered at $22/month, while the 'Business' tier was priced at $75/month for agencies needing more capacity. The sales model is entirely self-serve, with users signing up and upgrading directly through the website.",
  "brandVoiceTone": "The brand's core personality is Efficient, User-Friendly, Professional, and Supportive. Its tone is professional yet approachable, avoiding corporate jargon, and feels more collaborative than authoritative. The primary communication goal is to empower creative professionals with confidence by showing them how the product can solve their most frustrating workflow challenges simply and elegantly."
}
</example>

<example>
**REPORT:**
## Business Overview
Nomad Outdoor Gear is a direct-to-consumer e-commerce brand focused on high-performance, sustainable outdoor equipment. Their brand ethos is built on quality, durability, and environmental responsibility.
## Target Audience & Ideal Customer Profile
They target environmentally conscious millennials and Gen Z consumers with disposable income who are avid outdoor enthusiasts.
## Product & Service Offerings
Core products include backpacks, technical tents, and all-weather apparel, all backed by a lifetime warranty.
## Pricing & Business Model
Nomad Outdoor Gear positions itself as a premium, investment-level brand. Their flagship 80L trekking backpack is priced at $399, and their two-person expedition tent is $749.

**JSON OUTPUT:**
{
  "businessOverview": "Nomad Outdoor Gear is a direct-to-consumer e-commerce brand that sells high-performance outdoor equipment. The company's market position is built on a foundation of sustainability, quality, and durability, appealing to ethically-minded consumers in the premium segment.",
  "category": "ecommerce-store",
  "idealCustomerProfile": [
    "The ideal customer is the 'Ethical Adventurer'. Their Identity is an environmentally conscious outdoor enthusiast, typically a millennial or Gen Z consumer with disposable income. Their Goal is to explore the outdoors with high-quality, reliable gear that will last for years. Their main Pain Point is the wastefulness of fast fashion and the frustration of cheap gear that fails during a trip and needs constant replacement. They are Motivated by a commitment to sustainability, a desire for products that align with their personal values, and the 'buy it for life' ethos."
  ],
  "productAndPricingSummary": "The brand's product line consists of technical outdoor gear, with primary categories being backpacks, tents, and performance apparel. A key part of their offering is a lifetime warranty and repair program, reinforcing their commitment to durability. The sales model is primarily direct-to-consumer (D2C) through their e-commerce website, which allows them to control their brand message and customer relationships.\n\nThe company's pricing strategy is explicitly premium and aspirational, targeting the high-end, investment-level segment of the market. This is illustrated by the pricing of their flagship products, such as their main trekking backpack at $399 and their expedition tent at $749. This pricing model supports their use of high-quality, sustainable materials and positions them as a high-margin, quality-focused brand for serious enthusiasts.",
  "brandVoiceTone": "The brand's core personality is Aspirational, Rugged, Authentic, Responsible, and Inspiring. The tone is passionate and inspiring, but grounded in technical expertise. It feels more rugged than polished, and more earnest than playful, speaking to the customer as a fellow member of the outdoor community. The communication goal is to inspire people to engage with the outdoors responsibly, while building a loyal community around the shared values of durability and environmental stewardship."
}
</example>`;

export const GENERATE_SUMMARY_PROMPT = (businessProfile: {
  name: string;
  businessOverview?: string | null;
  category?: string | null;
  idealCustomerProfile?: string[];
  productAndPricingSummary?: string | null;
  brandVoiceTone?: string | null;
}): string => `You are creating a business summary that will make the business owner think "wow, they really understand my business!" Your tone should be personal and specific, not corporate or generic.

**Business Profile Data:**
Name: ${businessProfile.name}
Category: ${businessProfile.category || 'Not specified'}
Business Overview: ${businessProfile.businessOverview || 'Not specified'}
Ideal Customer Profile: ${businessProfile.idealCustomerProfile?.join('\n') || 'Not specified'}
Product & Pricing Summary: ${businessProfile.productAndPricingSummary || 'Not specified'}
Brand Voice & Tone: ${businessProfile.brandVoiceTone || 'Not specified'}

**Guidelines:**
- Write what we understand about their business in a personal, specific way (avoid corporate buzzwords)
- Extract 2-3 core value propositions that matter most to their customers
- Identify 2-3 of their key offerings with benefit-focused descriptions. If the business has a *lot* of offerings, you can instead list key offering categories without mentioning a specific product.
- Define target customer segments with clear titles and descriptions
- Highlight what makes them genuinely different
- Capture their authentic brand personality
- Again, don't try to "over-hype" the business, especially in the elevator pitch. We're trying to show professional empathy in that we *understand* the business, not to make it sound like a sales pitch.

**Examples:**

<example>
**INPUT:** Name: "FitLife Coaching", Category: "professional-services", BusinessOverview: "Sarah runs a personal fitness coaching business...", etc.

**OUTPUT:**
{
  "elevatorPitch": "FitLife Coaching is Sarah's personal fitness coaching business that operates 100% remotely, with a keen focus on interpersonal understanding and sustainable lifestyle changes.",
  "coreValueProps": [
    "Personalized coaching that adapts to your real life and schedule",
    "Focus on building habits that stick, not quick fixes",
    "Remote support that fits into your busy lifestyle"
  ],
  "keyOfferings": [
    {
      "name": "1:1 Coaching Sessions",
      "description": "Weekly video calls focused on your specific goals and challenges"
    },
    {
      "name": "Custom Workout Plans",
      "description": "Exercise routines designed around your schedule and equipment"
    }
  ],
  "targetSegments": [
    {
      "title": "Busy Professionals",
      "description": "Working adults who want to get fit but struggle with time and consistency"
    }
  ],
  "differentiators": [
    "Focuses on building sustainable habits rather than dramatic transformations",
    "Offers genuine personal connection and accountability"
  ],
  "brandPersonality": {
    "tone": "Supportive and encouraging, like a trusted friend",
    "attributes": ["empathetic", "realistic", "motivating"]
  }
}
</example>

<example>
**INPUT:** Name: "CloudSecure Pro", Category: "b2b-saas", BusinessOverview: "Enterprise security software for mid-market companies...", etc.

**OUTPUT:**
{
  "elevatorPitch": "CloudSecure Pro helps mid-market companies protect their data without the complexity and cost of enterprise-level security systems.",
  "coreValueProps": [
    "Enterprise-grade security that's actually affordable for growing companies",
    "Simple setup that doesn't require a dedicated security team",
    "24/7 monitoring with real human support when you need it"
  ],
  "keyOfferings": [
    {
      "name": "Automated Threat Detection",
      "description": "AI-powered monitoring that catches threats before they become problems"
    },
    {
      "name": "Compliance Dashboard",
      "description": "One-click reports for SOC 2, HIPAA, and other compliance requirements"
    }
  ],
  "targetSegments": [
    {
      "title": "Growing Tech Companies",
      "description": "50-500 employee companies who need real security but can't afford big enterprise solutions"
    }
  ],
  "differentiators": [
    "Built specifically for mid-market companies, not scaled-down enterprise software",
    "Human support team that actually understands small business constraints"
  ],
  "brandPersonality": {
    "tone": "Professional but approachable, like a trusted advisor",
    "attributes": ["reliable", "practical", "straightforward"]
  }
}
</example>

Return ONLY the JSON object, no additional text.`;

export const TRANSLATE_WELLKNOWN_PROMPT = (
  url: string
): string => `You are an expert data analyst and marketing strategist with an encyclopedic knowledge of major corporations and brands. Your task is to generate a structured JSON object containing a business profile for a well-known entity, based on your internal training data. This will be used to generate high-converting lead magnets (like quizzes).

**Rules:**
1.  Use your internal knowledge about the requested brand to populate the fields.
2.  Adhere strictly to the requested JSON format and data types.
3.  Return ONLY the JSON object and nothing else.

**Business to Profile:**
${url}

**Task:**
Populate the following JSON object based on your knowledge of the business.

* For the \`businessOverview\` field, provide a concise, one-paragraph summary of the company, its core mission, and its general position in the market.

* For the \`category\` field, classify the business into ONE of the following category slugs:
${businessCategories.map(c => c.slug).join('\n')}

* For the \`idealCustomerProfile\` field, create a JSON array of 1-4 distinct customer personas. Each persona should be a detailed paragraph and must include the following four elements:
    * **Identity/Role:** A brief description of who this person is (e.g., 'a freelance graphic designer', 'a marketing manager at a mid-sized tech company').
    * **Goals:** What they are trying to achieve professionally or personally.
    * **Pain Points:** The specific challenges or frustrations they face that your business can solve.
    * **Motivations:** The underlying drivers for their decisions (e.g., 'motivated by efficiency and impressing their clients', 'driven by a desire for creative freedom').

* For the \`productAndPricingSummary\` field, write a comprehensive summary (2-4 paragraphs). This summary must describe:
    * The *types* of products/services offered.
    * The core *pricing model* (e.g., subscription, one-time purchase, freemium).
    * The *market position* and pricing strategy (e.g., budget-friendly, mid-range, premium/luxury).
    * The *sales model* (e.g., direct-to-consumer e-commerce, B2B sales team, self-serve).
    * Use specific products and prices as *examples* to illustrate the strategy.

* For the \`brandVoiceTone\` field, write a single, detailed paragraph. This paragraph should describe the brand's core personality (using 3-5 adjectives), its position on key tone spectrums (e.g., formal vs. casual), and its primary communication goal.

**JSON Output Format:**
{
  "businessOverview": "A one-paragraph summary of the business...",
  "category": "...",
  "idealCustomerProfile": [
    "A detailed paragraph for Persona 1 including Identity/Role, Goals, Pain Points, and Motivations...",
    "A detailed paragraph for Persona 2 including Identity/Role, Goals, Pain Points, and Motivations..."
  ],
  "productAndPricingSummary": "A detailed summary of the company's offering types, pricing model, market position, and sales model...",
  "brandVoiceTone": "A single detailed paragraph describing the brand's core personality, tone spectrum, and communication goal."
}

---
**Examples:**

<example>
**Business to Profile:**
'https://www.nike.com'

**JSON OUTPUT:**
{
  "businessOverview": "Nike, Inc. is a global leader in the design, development, manufacturing, and worldwide marketing and sales of athletic footwear, apparel, equipment, and services. The company's mission is to bring inspiration and innovation to every athlete in the world, positioning itself as a premier, mass-market brand for sports performance and lifestyle.",
  "category": "ecommerce-store",
  "idealCustomerProfile": [
    "One persona is the 'Dedicated Athlete'. Their Identity is a serious amateur or professional athlete. Their Goal is to maximize their physical performance and gain a competitive edge in their sport. Their Pain Point is using subpar gear that hinders performance, causes injury, or wears out too quickly. They are Motivated by winning, achieving personal bests, and the validation that comes from using the same equipment as their professional idols.",
    "Another persona is the 'Style-Conscious Trendsetter'. Their Identity is a fashion-aware consumer, likely in a city. Their Goal is to express their personal identity and stay current with streetwear culture. Their Pain Point is feeling out of touch or wearing brands that lack cultural relevance. They are Motivated by status, social currency, nostalgia (for retro models like Air Jordans), and being part of an exclusive community defined by iconic fashion.",
    "A third persona is the 'Everyday Wellness Seeker'. Their Identity is an individual focused on maintaining a healthy and active lifestyle. Their Goal is to find comfortable, reliable, and stylish gear for regular activities like gym workouts, jogging, or yoga. Their Pain Point is finding activewear that performs well, looks good, and is versatile enough for both fitness and casual wear. They are Motivated by self-care, consistency, and the trust associated with a globally recognized and reliable brand."
  ],
  "productAndPricingSummary": "Nike's offerings span a vast range of athletic and lifestyle goods, with footwear being its most iconic category. It sells everything from high-performance running shoes and basketball sneakers to casual apparel, along with sports equipment. The company's sales model is a hybrid, leveraging a massive global wholesale business with third-party retailers, as well as a powerful direct-to-consumer (D2C) strategy through its website and branded retail stores.\\n\\nNike employs a multi-tiered pricing strategy that positions it as an accessible, mass-market premium brand. While some basic items are affordable, its most sought-after and technologically advanced products command premium prices, such as its flagship running shoes often priced over $180 or limited-edition sneakers that resell for much more. The business model relies on high volume, iconic branding, and athlete endorsements to create massive demand across different price points, from entry-level to high-end.",
  "brandVoiceTone": "The brand's core personality is Inspirational, Determined, Innovative, Confident, and Energetic. The tone is highly motivational and empowering, almost like a coach. It is bold and direct, using simple, powerful language that feels more competitive than gentle, focusing on striving and achievement. The main communication goal is to motivate individuals to push their personal boundaries and unlock their athletic potential, reinforcing the idea that 'if you have a body, you are an athlete'."
}
</example>

<example>
**Business to Profile:**
'https://www.hubspot.com'

**JSON OUTPUT:**
{
  "businessOverview": "HubSpot is a leading B2B SaaS company that provides a comprehensive CRM platform with software and support to help businesses grow. Its core philosophy is centered on 'inbound marketing'—the strategy of attracting customers through valuable content and tailored experiences, positioning itself as a growth partner for SMBs.",
  "category": "b2b-saas",
  "idealCustomerProfile": [
    "The core customer is the 'Growth-Focused SMB Leader'. Their Identity is a Marketing Manager, Sales Lead, or Founder at a small-to-medium-sized business (5-200 employees). Their Goal is to drive predictable revenue growth and scale the company's operations effectively. Their main Pain Point is using a disjointed mess of separate tools for marketing, sales, and service, which leads to data silos, inefficiency, and a poor customer experience. They are Motivated by a desire for an all-in-one, user-friendly system that empowers their team, proves ROI, and allows them to compete with larger companies without the enterprise-level cost and complexity."
  ],
  "productAndPricingSummary": "HubSpot's core offering is its CRM platform, which is broken down into several 'Hubs': Marketing, Sales, Service, and CMS. These hubs provide a suite of tools for everything from marketing automation to sales pipeline management. The company's sales model is primarily self-serve for smaller plans, but they employ an inbound sales team to assist and upsell leads for their more expensive Professional and Enterprise tiers.\\n\\nThe company famously uses a freemium model as its primary market entry strategy. Its free CRM acts as a powerful lead magnet, attracting a vast user base. Customers then upgrade to paid subscription tiers (Starter, Professional, Enterprise) for more advanced features. This tiered pricing makes its market position incredibly broad, serving customers from brand-new startups to mid-market and even some enterprise companies. For example, Starter plans might be around $50/month, while enterprise-level service can run into thousands per month.",
  "brandVoiceTone": "The brand's core personality is Helpful, Educational, Friendly, Professional, and Positive. The tone is overwhelmingly friendly and helpful, like a knowledgeable colleague; it's professional but avoids being stiff or overly corporate. The style simplifies complex business topics into clear, actionable advice. The primary communication goal is to educate and empower professionals to grow their businesses by teaching, not through a hard sell, embodying their 'inbound' philosophy."
}
</example>`;
