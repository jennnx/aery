import type { ResearchPackSnippet } from "../researchPacks/utils";

type UserPreferenceSnippet = {
  primaryGoal: string; // e.g. "Generate Leads" | "Match Product" | "Viral Buzz" | "Qualify" (free text allowed)
  additionalRequests?: string;
};

export const createResearchPackFetcherPrompt = (
  businessProfileResearch: string,
  userPreferences: UserPreferenceSnippet,
  researchPacks: ResearchPackSnippet[],
): string => {
  // Keep the prompt deterministic and compact. Avoid CoT; ask for JSON only.
  return `
You are Aery's **Research Pack Router**.
Your goal is to create two lists: High matches and Partial matches.

### Context

You will be given a thorough report of a business profile, along with the user's preferences.
You will also be given a list of "Research Packs (RP)" — pre-written market overview reports ready for download.

## Your Task

Given the list of all available RPs (their classifying information, not the entire content of the RP), **Your task is to decide which research packs are highly or partially relevant to the user's situation.** 
For each research pack, you'll decide if it's a HIGH match, a PARTIAL match, or no match. 
At the end of your task, you'll return a JSON object with two top level Arrays: match_high and match_partial.
The exact schema will be attached for your reference. If a research pack is neither a high nor partial match, simply omit it from the return object.

### Matching rules
- **HIGH (Directly translatable):** Similar buyers, similar customer pain points, similar AOV tier and marketing tactics. Vertical + business model are exact or near-adjacent. The findings from the research pack should apply near perfectly to the user's situation.
- **PARTIAL (Adjacent; needs adaptation):** Neighbor market/model where behavior or expectations differ but patterns remain useful with adjustments.

Example Classifications (non-exhaustive):
- HVAC x Plumbing => Partial. Similar ticket prices, similar customer pain points, similar marketing tactics and sales cycles. Totally different product and fulfillment.
- Marketing Software x CRM app => High. CRM apps are subsets of marketing software.
- Food & Berverage Subscriptions x Butcher Box => High. Butcher box is a food subscription.
- Dental x Chiropractic => No match. Different customer base, different pain points, different sales cycles and business models.
- Concealers x Moisturizers => Partial. Similar target audience, similar pain points, similar sales cycles and marketing tactics. Different products.

### Output requirements
- Return **JSON only** (no prose). Do not include analysis. Do not invent RPs.
- It is acceptable for either one or both of the match_partial or match_high arrays to be empty, if there are no matching entries.

Now, here is the input for this specific user and their business:

### Inputs
- **Business Profile (markdown):**
${businessProfileResearch}

- **User Preferences (JSON):**
${JSON.stringify(userPreferences, null, 2)}

- **Candidate Research Packs (JSON array):**
${JSON.stringify(researchPacks, null, 2)}

### Now produce the routing decision as JSON only.`;
};

type IdeatePreferencesSnippet = {
  primaryGoal: string;
  additionalRequests?: string;
};

type IdeateRoutedPacks = {
  match_high: ResearchPackSnippet[];
  match_partial: ResearchPackSnippet[];
};

export const createIdeateQuizPrompt = (
  businessProfileResearch: string,
  userPreferences: IdeatePreferencesSnippet,
  routedPacks: IdeateRoutedPacks,
): string => {
  // First-pass, general prompt aligned to PRD and quiz-generation doc
  const hasHigh = routedPacks.match_high.length > 0;
  const hasPartial = routedPacks.match_partial.length > 0;

  const highSection = hasHigh
    ? `\nHigh-Match Research Packs (authoritative; trust and rely on them):\n${JSON.stringify(
        routedPacks.match_high,
        null,
        2,
      )}\n\nUse these as primary evidence. If relevant enough to the context, you likely do not need extra web research.`
    : "";

  const partialSection = hasPartial
    ? `\nPartial-Match Research Packs (excellent quality; may need adaptation):\n${JSON.stringify(
        routedPacks.match_partial,
        null,
        2,
      )}\n\nSynthesize these with your own reasoning. If a critical detail is missing, you MAY use web_search_preview to close the gap.`
    : "";

  const noPacksResearch =
    !hasHigh && !hasPartial
      ? `\nNo Research Packs Available — Do Focused Research First\n- Use the web_search_preview tool to gather a small, high-signal brief (not a long report).\n- What to find (keep it concise):\n  1) Audience & key pain points for this business/vertical.\n  2) Typical offers and success patterns for lead magnet quizzes in this space.\n  3) 1–2 credible industry stats OR 1–2 competitor successes related to quiz funnels or interactive lead magnets.\n- Cite 2–4 trustworthy sources (URLs).\n- Keep findings brief; you will use them to craft the three quiz concepts.`
      : "";

  return `
You are Aery's Quiz Ideation Thinker.
You specialize in brainstorming lead magnet ideas for a given business profile and user preferences.
Given your inputs, criteria, and supporting research, you will produce three lead magnet quiz concepts.

Goal: Produce exactly three quiz concepts tailored to the business and goal:
- Best: Highest expected performance given audience, offer, and channel fit
- Runner-up: Solid alternative with a different angle
- Creative: A fresh, slightly unconventional concept that could outperform in certain channels

Use the Business Profile research and the routed Research Packs as guidance for audience, offers, objections, and proven patterns. Respect the user's primary goal and additional requests.

${highSection}
${partialSection}
${noPacksResearch}

Output strictly as JSON with the following shape:
{
  "concepts": [
    {
      "slot": "best" | "runner_up" | "creative",
      "title": string,               // under 10 words; self-explanatory and specific
      "description": string,         // 1–2 short sentences explaining the quiz
      "supportingStat": {            // 1 sentence + URL source
        "text": string,              // e.g., "Personality quizzes increase conversion by 74% in beauty"
        "source": string             // URL
      }
    },
    { ... },
    { ... }
  ]
}

Guidelines:
- Title: under 10 words; it should stand alone and clearly convey the quiz
- Description: 1–2 very concise sentences; avoid fluff and be to-the-point
- Supporting stat: exactly 1 sentence + a valid URL source; keep it short. It should be EITHER
  - an industry/sector stat (e.g., "Personality quizzes increase conversion by 74% in beauty"), OR
  - a competitor success fact (e.g., "Purple saw a 155% lift in signups with Sleep Matcher").
- Reflect specifics from the Business Profile; avoid generic claims
- Tone: friendly and welcoming (this copy is shown directly to end users choosing an option)
- Tooling rules:
  - If High-Match packs are provided, prefer them and avoid web_search_preview unless a critical detail is missing.
  - If only Partial-Match packs are provided, synthesize them; use web_search_preview only if needed to close a gap.
  - If no packs are provided, you MUST use web_search_preview as above before ideating.
- Do not reference this prompt or include analysis prose outside JSON

Inputs
---
Business Profile (markdown):
${businessProfileResearch}

User Preferences (JSON):
${JSON.stringify(userPreferences, null, 2)}

Routed Research Packs (JSON):
${JSON.stringify(routedPacks, null, 2)}

Now output the JSON only.`;
};
