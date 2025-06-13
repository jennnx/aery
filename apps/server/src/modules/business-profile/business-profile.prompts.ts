export const AI_SANITY_CHECK_PROMPT = (url: string): string => `You are a high-speed domain classifier. Your task is to determine if a URL represents a legitimate business, organization, or public figure ('entity') that could use marketing tools, and to assess its level of fame.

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

export const BUSINESS_RESEARCH_PROMPT = (url: string): string => `Your task is to act as an expert business analyst. Conduct thorough research on the business associated with the URL \`${url}\`.

Please return your findings as a detailed report in Markdown format. The report should include, but is not limited to, the following sections. For each section, write between 1-3 paragraphs, using bullet points and other Markdown formatting where appropriate to ensure clarity and detail.

\`## Business Overview\`
(Provide a summary of the company, its mission, and its position in the market.)

\`## Target Audience & Ideal Customer Profile\`
(Describe the primary customers. Who are they? What are their demographics, needs, and motivations? Provide up to three distinct customer personas if applicable.)

\`## Product & Service Offerings\`
(Detail the core products or services the business sells. What are they, and what problems do they solve?)

\`## Pricing & Business Model\`
(Explain how the business makes money. Are they high-end/luxury, budget-friendly, or mid-market? Mention any specific price points, subscription tiers, or common costs you can find.)

\`## Brand Voice & Tone\`
(Describe the brand's personality as projected on its website and social media. Is it professional, playful, formal, casual, etc.?)

\`## Analyst's Notes\`
(Provide any other unique or noteworthy findings about the business that may be relevant.)`;