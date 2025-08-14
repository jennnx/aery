import { Id } from "../_generated/dataModel";

type ResearchPackSnippet = {
  id: Id<"researchPacks">;
  vertical: string;
  businessModel: string;
};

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
