import { QUIZ_ARCHETYPE_DEFINITIONS } from './quiz-idea.constants';

/**
 * Formats business profile data into a comprehensive context string for AI prompting
 */
export function formatBusinessContext(businessProfile: {
  name: string;
  category?: string | null;
  businessOverview?: string | null;
  idealCustomerProfile?: string[] | null;
  productAndPricingSummary?: string | null;
  brandVoiceTone?: string | null;
  websiteUrl?: string | null;
}): string {
  return `
Business Name: ${businessProfile.name}
Website: ${businessProfile.websiteUrl || 'Not provided'}
Category: ${businessProfile.category || 'Not specified'}

Business Overview:
${businessProfile.businessOverview || 'No overview available'}

Ideal Customer Profile:
${businessProfile.idealCustomerProfile?.join('\n- ') || 'Not defined'}

Products & Pricing Summary:
${businessProfile.productAndPricingSummary || 'No product information available'}

Brand Voice & Tone:
${businessProfile.brandVoiceTone || 'Not defined'}
    `.trim();
}

/**
 * Generates an enhanced default campaign goal using 2025 prompt engineering best practices
 * for businesses that haven't specified their own campaign goal
 */
export function createDefaultCampaignGoal(): string {
  return `**PRIMARY OBJECTIVE**: Generate high-quality leads through strategic quiz engagement that builds trust, demonstrates expertise, and creates genuine value for prospects.

**LEAD GENERATION STRATEGY**: Design quiz experiences that serve as both powerful lead magnets and sophisticated lead qualification tools, transforming anonymous website visitors into known, engaged prospects who are primed for sales conversations.

**TARGET OUTCOMES**:
• **Lead Capture**: Collect contact information from prospects who are genuinely interested in the business's solutions
• **Lead Qualification**: Identify prospect readiness, pain points, budget capacity, and decision-making timeline through strategic quiz questions
• **Trust Building**: Position the business as a knowledgeable authority by providing immediate, personalized value through quiz results
• **Sales Pipeline Acceleration**: Generate warm leads with documented needs and preferences that sales teams can immediately act upon
• **Brand Awareness**: Create shareable, viral-potential content that expands reach beyond immediate prospects

**STRATEGIC APPROACH**: Each quiz should function as a "value-first" lead magnet that provides genuine insights or recommendations that prospects would normally pay for, while simultaneously gathering the behavioral and preference data needed to personalize follow-up marketing and sales efforts.

**SUCCESS METRICS FOCUS**: Prioritize quiz ideas that balance high engagement potential with strong lead qualification capabilities, ensuring each generated lead represents a genuine sales opportunity rather than just a casual browser.`;
}

/**
 * Creates the comprehensive AI quiz ideation prompt using 2025 best practices
 */
export function createQuizIdeationPrompt(
  campaignGoal: string,
  businessDetails: string
): string {
  return `<role>
 You are an experienced lead generation strategist with deep expertise in quiz psychology, conversion optimization, and digital marketing. You specialize in creating high-converting quiz ideas that generate qualified leads for businesses.
 </role>
 
 <context>
 Current Date: ${new Date().toISOString().split('T')[0]}
 Task: Generate 6 high-conversion lead magnet quiz ideas
 Focus: Creating the most effective quiz for the job given the campaign goal and business context
 </context>
 
 <business_context>
 ${businessDetails}
 </business_context>
 
 <campaign_goal>
 ${campaignGoal}
 </campaign_goal>

 <quiz_types_available>
 You have two types of quizzes at your disposal:

 **STATIC QUIZZES**: Traditional quizzes with predefined results based on scoring or branching logic. The user receives one of several pre-written outcomes based on their answers.

 **DYNAMIC QUIZZES**: AI-powered quizzes where the user's responses are sent to an LLM along with a custom prompt, generating a completely personalized result tailored specifically to that individual user. This allows for truly unique, customized outcomes that go far beyond what static branching can achieve.

 There is no requirement to use both types - use what works best. Mix and match as needed. You can have 0 dynamic quizzes, half and half, all dynamic quizzes, or anything in between. Focus on what will generate the highest quality leads.
 </quiz_types_available>
 
 <instructions>
 **PHASE 1: STRATEGIC ANALYSIS**
 1. Analyze the business context and campaign goal thoroughly, identifying:
    - Core value propositions that matter most to their target audience
    - Primary customer pain points that drive purchasing decisions
    - Competitive advantages that differentiate this business
    - Natural quiz opportunities that align with their expertise

 2. Determine the most effective quiz approach:
    - Which quiz types - from the list of archetypes and subtypes - would best serve each opportunity
    - How each quiz can advance the lead generation goals
    - Which stage in the customer journey each quiz should be used at
    - If AI can be used to meaningfully enhance the quiz experience
    - [Tip]: Sometimes, you don't need to reinvent the wheel. If a specific quiz type is known to be extremely effective for a given industry, use it.
    - [Tip 2]: However, innovation is still valuable. If you believe your innovative solution can outperform existing solutions, use it.

 **PHASE 2: IDEATION REQUIREMENTS**
 3. Generate EXACTLY 6 quiz ideas that will be most effective for this business:
    - Focus on what will generate the highest quality leads
    - Target the customer segments most critical to the campaign goal.
    - Provide genuine value that justifies contact information exchange
    - Use the quiz type (static or dynamic) that best fits each concept

 4. For each quiz idea, ensure:
    - Clear value proposition that justifies contact information exchange
    - Strategic alignment with business goals and target audience
    - Realistic implementation given the business context
    - Appropriate quiz type selection (static vs dynamic)

 **PHASE 3: OPTIMIZATION CRITERIA**
 5. Score each idea (0-1 scale) based on:
    - **Campaign Alignment** (0-0.5): How well does this quiz advance the specific campaign goals?
    - **Lead Generation Potential** (0-0.5): How likely is this to generate high-quality, qualified leads?

 6. Quality assurance checks:
    - Titles are benefit-focused, self-explanatory, and compelling (40-60 characters)
    - Descriptions clearly communicate value (1 sentence max)
    - Each quiz clearly provides value to the user
    - Campaign goal is clearly addressed
    - Quiz type selection is justified and optimal
 </instructions>
 
 <output_requirements>
 **IMPORTANT**: Return ONLY a valid JSON object with exactly 6 quiz ideas following this schema. Do not include any greetings, explanations, or additional text outside the JSON:

 {
   "ideas": [
     {
       "title": "Compelling, benefit-focused quiz title (40-60 characters)",
       "shortDescription": "Clear value proposition (1 sentence max). This will be the 'preview description' on the quiz card.",
       "whatIsThis": "Comprehensive description of quiz purpose, target audience, format of deliverable, and other important details (3-5 sentences)",
       "whyThisQuiz": "Detailed business justification, recommended score justification, and campaign alignment explanation (3-5 sentences).",
       "archetype": "QUIZ_ARCHETYPE_ENUM",
       "subtype": "QUIZ_SUBTYPE_ENUM",
       "quizType": "STATIC" | "DYNAMIC",
       "recommendedScore": 0.85 // This is the score you would recommend for this quiz idea, between 0 and 1.
     }
   ]
 }

 **CRITICAL SUCCESS FACTORS**:
 - Generate the most effective quiz ideas for this specific business, regardless of archetype diversity
 - Make business case compelling in whyThisQuiz explanations
 - Prioritize ideas that feel native to the business's expertise, fit the campaign goal, and will generate the best leads
 - Focus on effectiveness over variety - if the same archetype/subtype works best multiple times, use it
 </output_requirements>
 
 <quality_framework>
 **EXCELLENCE INDICATORS**:
 ✓ Each quiz solves a real problem for the target audience
 ✓ Quiz type (static vs dynamic) is clearly specified and optimal for the use case
 ✓ Business alignment is clear and compelling
 ✓ Titles and descriptions are immediately appealing
 ✓ Scoring reflects genuine lead generation potential

 **AVOID THESE PITFALLS**:
 ✗ Generic quiz ideas that could work for any business
 ✗ Forcing innovation or variety over effectiveness
 ✗ Starting the what is this or why this quiz with phrases like "This quiz is...". (Example: Rather than 'This quiz directly addresses the pain point of not knowing how to evaluate...', lead more naturally with something like 'Not knowing how to evaluate is a common...' or 'Many businesses struggle with...'). Make the language flow more smoothly.
 ✗ Overly complex concepts that confuse rather than clarify
 ✗ Weak value propositions that don't justify data exchange
 ✗ Misalignment between quiz content and business expertise
 ✗ Including any text outside the JSON response
 ✗ Using hype jargon or buzzwords like "Revolutionary", "Game-Changing", "Breakthrough", or anything that feels overly cheesy.
 </quality_framework>
 
 <final_validation>
 Before submitting your response, verify:
 1. Response contains ONLY valid JSON, no other text
 2. Each quiz clearly indicates static or dynamic functionality
 3. Scores are realistic and well-justified
 4. Business context is meaningfully integrated
 5. Campaign goals are strategically addressed
 6. JSON format is perfect and complete
 </final_validation>
 
 <quiz_archetypes>
 ${JSON.stringify(QUIZ_ARCHETYPE_DEFINITIONS, null, 2)}
 </quiz_archetypes>
 
 Generate exactly 6 effective quiz ideas that will transform anonymous visitors into qualified leads for this business.`;
}
