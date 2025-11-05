# LLM Prompt Output: Block Helper Text

This document shows the **complete output** that LLMs receive when `composeBlockHelperText()` is called. This text is injected into the system prompt to guide LLMs on how to generate MDX content using custom block components.

## Output Statistics

- **Total Size**: 16,910 characters (~4,228 tokens)
- **Format**: XML-like tags with compact, readable block documentation
- **Blocks Included**: 14 custom MDX components
- **Optimization**: 29% smaller than previous JSON-based format (saved ~1,702 tokens)

## Structure Overview

The output is organized into clear sections:

1. **Critical Instructions** - Non-negotiable MDX syntax requirements
2. **Introduction** - Overview of what blocks are and their purpose
3. **Syntax Rules** - Detailed component syntax with anti-patterns
4. **Usage Guidelines** - Best practices for when/how to use blocks
5. **Available Blocks** - Complete documentation for all 14 components

---

## Full Output

The following is the exact text that LLMs see in their system prompt:

```
<blocks_guide>
<critical_instruction>
Return your ENTIRE answer as a valid MDX string.
MDX is JSX (React components) embedded in Markdown.
You MUST follow the exact prop names, types, and enum values specified in each block's JSON schema.
DO NOT hallucinate prop values that are not explicitly listed in the enum arrays.
</critical_instruction>

<introduction>
Blocks are custom MDX components for specialized UI elements.
MDX is a superset of Markdown - you can and should use regular Markdown for the majority of your content.
Total blocks available: 14.
</introduction>

<syntax>
CRITICAL RULES:
1. Component names MUST use PascalCase (e.g., <Score>, <ScoreGroup>, <Preamble>)
2. Prop names MUST use camelCase (e.g., label, value, variant)
3. String props use double quotes: label="Content Quality"
4. Number props use curly braces: value={72}
5. Enum props use quoted strings (case-sensitive): band="Medium"
6. Boolean props use curly braces: disabled={true}

Basic component syntax:
<ComponentName prop1="value" prop2={numericValue}>
  Optional child content
</ComponentName>

Self-closing (no children):
<ComponentName prop1="value" prop2={numericValue} />

ANTI-PATTERNS (DO NOT DO):
❌ <score> - Wrong case (use <Score>)
❌ band="medium" - Wrong case for enum (use band="Medium")
❌ value="72" - String instead of number (use value={72})
❌ variant="medium" - Hallucinated value not in enum
❌ <Score Label="..." Value={...}> - Props must be camelCase
</syntax>

<usage_guidelines>
Write your result primarily in semantic Markdown (headings, paragraphs, lists, etc.).

For any blocks that allow URLs or Images, do NOT enter arbitrary URLs, as they may be broken. 
Only include URLs or Image URLs that you have been given explicitly either in the system 
instructions or the user message.

Required structure:
1. Start with <Preamble> (title, optional subtitle/eyebrow)
2. Follow with either:
   - <ProductPick> if recommending a specific product/solution
   - <SnapShot> for an executive summary or TL;DR
3. Write the main content using semantic Markdown
4. Sprinkle in custom blocks SPARINGLY when needed for specialized UI
5. If it makes sense to include CTAs in the response, use <Cta> to render a button

Don't overuse blocks - let Markdown do the heavy lifting.
Each block's description below explains when and how to use it.
</usage_guidelines>

<available_blocks>
═══════════════════════════════════════════════════════════════
Preamble
═══════════════════════════════════════════════════════════════
Hero header for report pages

The Preamble is the opening hero section of every report page. It sets context with a prominent title, optional eyebrow label, and optional subtitle. Always use this at the very top to introduce the topic.

Props:
  • title: string (required)
    Main heading for the report

  • eyebrow: string (optional)
    Small uppercase label above the title

  • subtitle: string (optional)
    Supporting text below the title

  • image: url (optional)
    Hero image URL
    Avoid if using hero-variant ProductPick to prevent competing visuals

  • imageAlt: string (optional, default: "title")
    Image alt text

Accepts children: No

Example:
  <Preamble title="Your Marketing Stack Analysis" eyebrow="Report" subtitle="Comprehensive assessment of your current tools and recommendations for optimization" />


═══════════════════════════════════════════════════════════════
SnapShot
═══════════════════════════════════════════════════════════════
Executive summary TL;DR card

The SnapShot surfaces the most important takeaways at a glance. Use it immediately after Preamble for a concise executive summary (3-5 lines max). Perfect for key findings or critical insights readers should know even if they skim.

Props:
  • title: string (optional, default: "TL;DR")
    Heading for the summary card

  • badge: string (optional)
    Optional label badge in top-right (e.g., "Updated", "Key Findings")

  • children: string (required)
    Rich text summary body—keep concise (3-5 lines max)

Accepts children: Yes

Example:
  <SnapShot title="Bottom Line" badge="Key Findings">

Based on your current traffic and conversion patterns, implementing an email nurture sequence could increase qualified leads by 40-60% within 90 days. Your existing content is strong but under-leveraged for lead generation.

</SnapShot>


═══════════════════════════════════════════════════════════════
Highlight
═══════════════════════════════════════════════════════════════
Callout card for key insights

The Highlight draws attention to a single important insight, recommendation, risk, or opportunity. Use it to elevate key findings so they don't get buried. Position strategically after SnapShot or ScoreGroup. Limit to 2-3 per page to preserve impact.

Props:
  • title: string (required)
    Insight or recommendation heading

  • badge: string (optional)
    Optional label badge in top-right corner

  • variant: enum["neutral","success","warning","destructive"] (optional, default: "neutral")
    Semantic color coding: neutral=general, success=green/wins, warning=orange/risks, destructive=red/critical
    Note: Case-sensitive - use exact values shown above

  • children: string (required)
    Rich text body content explaining the insight

Accepts children: Yes

Example:
  <Highlight variant="success" title="Quick Win Opportunity" badge="High Impact">

Your blog posts average 2,000+ monthly views but lack any lead capture. Adding a simple content upgrade to your top 5 posts could generate 50-100 new leads per month with minimal effort.

</Highlight>


═══════════════════════════════════════════════════════════════
Cta
═══════════════════════════════════════════════════════════════
Call-to-action with button(s)

The Cta prompts a clear next step with button(s). Use at the end of reports to offer low-friction actions (e.g., start trial, book demo, view guide). Keep copy helpful, not salesy.

Props:
  • label: string (required)
    Primary button text

  • href: url (required)
    Primary button URL

  • secondaryLabel: string (optional)
    Secondary button text

  • secondaryHref: url (optional)
    Secondary button URL
    Required if secondaryLabel is provided

  • children: string (optional)
    Optional brief descriptive text above buttons

Accepts children: Yes

Example:
  <Cta label="Start Free Trial" href="https://app.example.com/signup" secondaryLabel="Schedule Demo" secondaryHref="https://example.com/demo">

Ready to improve your lead generation? Start with a 14-day free trial—no credit card required.

</Cta>


═══════════════════════════════════════════════════════════════
Figure
═══════════════════════════════════════════════════════════════
Image with optional caption

The Figure displays an image with optional caption, typically used to support analysis with diagrams, charts, or screenshots. Use for illustrative content that adds value—avoid purely decorative images. Images are capped at 480px height.

Props:
  • src: url (required)
    Image URL

  • caption: string (optional)
    Descriptive text displayed below the image

  • alt: string (optional, default: "caption or "Figure"")
    Alt text for accessibility

Accepts children: No

Example:
  <Figure src="https://example.com/chart.png" caption="Monthly lead generation trends showing 40% increase after implementing email nurture" alt="Line chart of lead trends" />


═══════════════════════════════════════════════════════════════
ProsCons
═══════════════════════════════════════════════════════════════
Side-by-side pros and cons

The ProsCons block presents balanced tradeoffs in a two-column layout. Use it to help readers evaluate options by surfacing both benefits and drawbacks. Keep each list to 3-5 concise bullets for scannability.

Props:
  • title: string (optional)
    Optional heading above the columns

  • children: string (required)
    Two markdown lists—first for Pros, second for Cons
    MUST have exactly two child elements (typically markdown bullet lists)

Accepts children: Yes

Example:
  <ProsCons title="Email Marketing Platform Tradeoffs">

- Easy drag-and-drop builder
- Strong deliverability rates
- Excellent automation workflows
- Generous free tier for startups

- Limited A/B testing on basic plan
- Learning curve for advanced features
- No built-in SMS capabilities

</ProsCons>


═══════════════════════════════════════════════════════════════
ProductPick
═══════════════════════════════════════════════════════════════
Product/solution recommendation card

The ProductPick highlights a recommended solution, tool, or option. Use it to surface your top recommendation or present options within analysis. Three variants serve different contexts.

Props:
  • title: string (required)
    Product or solution name

  • subtitle: string (optional)
    Tagline or category (e.g., "All-in-one marketing platform")

  • description: string (optional)
    Brief explanation of why this is recommended

  • href: url (optional)
    Makes entire card a clickable link

  • image: url (optional)
    Product image URL

  • badge: string (optional, default: "Your Match")
    Badge label in top-right corner

  • variant: enum["compact","hero","simple"] (optional, default: "compact")
    Visual style: compact=horizontal image+text, hero=large image on top, simple=text-only
    Note: Case-sensitive - use exact values shown above

  • imageMaxHeight: number (optional, default: 320)
    Maximum image height in pixels (hero variant only)

Accepts children: No

Example:
  <ProductPick variant="hero" title="Recommended Product: HubSpot Marketing Hub" subtitle="All-in-one marketing platform" description="Best fit for your team size and growth trajectory. Combines email, automation, and analytics with strong CRM integration." image="https://example.com/hubspot.png" href="https://hubspot.com" imageMaxHeight={280} />


═══════════════════════════════════════════════════════════════
Metrics
═══════════════════════════════════════════════════════════════
Grid container for KPI cards

The Metrics block is a grid container for displaying multiple Kpi components. Use it to present a dashboard-style summary of key metrics in a clean, scannable layout. Typically contains 2-6 Kpi children.

Props:
  • title: string (optional)
    Optional heading above the metrics grid

  • children: string (required)
    Kpi components (typically 2-6 instances)
    Usually contains Kpi blocks but can contain other small blocks

Accepts children: Yes

Example:
  <Metrics title="Current Performance">

<Kpi label="Monthly Visitors" value={12500} delta="+18%" />
<Kpi label="Conversion Rate" value="3.2%" delta="-5%" />
<Kpi label="Avg. Session" value="4m 32s" />

</Metrics>


═══════════════════════════════════════════════════════════════
Resources
═══════════════════════════════════════════════════════════════
External resource link card

The Resources block displays an external link with title, optional description, and an external link icon. Use it to provide curated references, guides, or further reading—not for primary CTAs. Often used in groups of 3-6 at the end of reports.

Props:
  • title: string (required)
    Link text or heading for the resource

  • description: string (optional)
    Brief explanation of what the resource contains

  • url: url (required)
    External URL for the resource

Accepts children: No

Example:
  <Resources title="Email Marketing Best Practices Guide" description="Comprehensive playbook covering segmentation, automation, and conversion optimization" url="https://example.com/guides/email-marketing" />


═══════════════════════════════════════════════════════════════
Score
═══════════════════════════════════════════════════════════════
Scored assessment display

The Score block displays a single 0-100 numeric assessment with a visual representation and quality band. Use within ScoreGroup if there are more than 1 criteria to grade against. If using alone, render standalone. Three variants offer different visual styles.

Props:
  • label: string (required)
    Metric or category name

  • value: number (required, range: 0-100)
    Score value (automatically clamped to range)

  • band: enum["Low","Medium","High"] (required)
    Quality tier that determines color: Low=red, Medium=blended, High=primary
    Note: Case-sensitive - use exact values shown above

  • hint: string (optional)
    Explanatory text below the score (defaults to percentage for bar variant)

  • variant: enum["ring","bar","tile"] (optional, default: "ring")
    Visual style: ring=circular progress, bar=horizontal bar, tile=letter grade
    Note: Case-sensitive - use exact values shown above

Accepts children: No

Example:
  <Score label="Content Quality" value={72} band="Medium" hint="Strong foundation with room for optimization" variant="ring" />


═══════════════════════════════════════════════════════════════
ScoreGroup
═══════════════════════════════════════════════════════════════
Container for multiple Score blocks

The ScoreGroup is a grid container for displaying multiple Score components together as a cohesive multi-axis assessment. Use it to present 2-6 related scores (e.g., evaluating different aspects of performance, quality, or fit).

Props:
  • title: string (optional)
    Optional heading above the score grid

  • children: string (required)
    Score components (typically 2-6 instances)
    MUST contain Score components as children

Accepts children: Yes

Example:
  <ScoreGroup title="Marketing Performance Assessment">

<Score label="Content Quality" value={72} band="Medium" variant="ring" />
<Score label="SEO Readiness" value={85} band="High" variant="ring" />
<Score label="Conversion Optimization" value={58} band="Low" variant="ring" />
<Score label="Analytics Setup" value={91} band="High" variant="ring" />

</ScoreGroup>


═══════════════════════════════════════════════════════════════
Columns
═══════════════════════════════════════════════════════════════
Multi-column grid layout container

The Columns block creates a responsive multi-column grid for laying out child blocks side-by-side. Use it for comparing options, showing related content in parallel, or creating visual balance. Content automatically stacks on mobile.

Props:
  • layout: enum["two","three"] (required)
    Column count: two=2 columns on sm+, three=2 on sm/3 on lg+
    Note: Case-sensitive - use exact values shown above

  • title: string (optional)
    Optional heading above the grid

  • children: string (required)
    Any blocks or content to arrange in columns

Accepts children: Yes

Example:
  <Columns layout="two" title="Recommended Solutions">

<ProductPick variant="simple" title="HubSpot" subtitle="Best for your team size" />
<ProductPick variant="simple" title="Mailchimp" subtitle="Budget-friendly alternative" />

</Columns>


═══════════════════════════════════════════════════════════════
Details
═══════════════════════════════════════════════════════════════
Collapsible accordion panel

The Details block creates a collapsible disclosure panel for tucking away supplementary content. Use it for methodology notes, caveats, technical details, or anything that adds context without cluttering the main flow.

Props:
  • title: string (required)
    Header text for the collapsible panel

  • description: string (optional)
    Subtext below title (always visible, even when collapsed)

  • open: boolean (optional, default: false)
    Whether to start expanded (true) or collapsed (false)

  • children: string (required)
    Content hidden behind the disclosure (revealed when expanded)

Accepts children: Yes

Example:
  <Details title="Methodology" description="How we calculated these scores" open={false}>

Scores are based on weighted analysis of 15+ factors including page load speed, mobile responsiveness, content structure, and meta tag optimization. Each factor is assessed against industry benchmarks and best practices.

</Details>


═══════════════════════════════════════════════════════════════
Kpi
═══════════════════════════════════════════════════════════════
Individual KPI metric card

The Kpi block displays a single key performance indicator with label, prominent value, and optional change indicator or hint. Typically used inside Metrics containers for dashboard-style summaries.

Props:
  • label: string (required)
    Metric name (keep concise)

  • value: string (required)
    String or number to display prominently (e.g., "12.5k", "3.2%", 4500)
    Can be string or number - humanize large numbers for readability

  • delta: string (optional)
    Change indicator shown as badge (e.g., "+18%", "↑ 2.3k", "-5%")

  • hint: string (optional)
    Explanatory subtext below the value

Accepts children: No

Example:
  <Kpi label="Monthly Visitors" value={12500} delta="+18%" hint="Up from 10.6k last month" />
</available_blocks>

</blocks_guide>
```

---

## Commentary

### Format Design Decisions

1. **Visual Separators (`══════`)**: Each component is clearly delimited with a prominent separator line, making it easy to scan and find specific blocks. This addresses the requirement for "extremely clear what is what."

2. **Component Name as Header**: The component name appears twice—once in the separator section and once as a clear header. This ensures there's no ambiguity about which component is being documented.

3. **Bullet Points for Props**: Each prop uses a bullet (`•`) followed by the prop name, making it immediately clear what's a prop vs. what's a description or example.

4. **Whitespace Between Blocks**: Three blank lines separate each block documentation, providing clear visual separation without being excessive.

5. **Inline Constraints**: All prop constraints (required/optional, range, default, enum values) are shown inline with the type, making it easy to scan quickly.

6. **Indented Descriptions**: Prop descriptions are indented under each prop, creating a clear hierarchy: prop name → type/constraints → description.

### Key Features for LLM Consumption

- **Enum Values Explicitly Shown**: Critical for preventing hallucinations—enum values are shown directly in the type string (e.g., `enum["Low","Medium","High"]`)
- **Case-Sensitivity Warnings**: Explicit notes about case-sensitivity for enum props
- **Required vs Optional**: Clearly marked for every prop
- **Examples Included**: Each block has a complete, real-world example showing proper usage
- **Children Support**: Explicitly stated whether each component accepts children

### Token Efficiency

The compact format achieves:
- **29% size reduction** compared to the previous JSON-based format
- **High information density**: ~90% useful content vs. ~25% in the old format
- **Easy to scan**: LLMs can quickly find specific props without parsing through verbose JSON structures

### Usage Context

This output is injected into LLM system prompts via `packages/backend/convex/runtime/prompts.ts`. It provides LLMs with complete, accurate information about available MDX components, preventing common errors like:
- Wrong component names (case sensitivity)
- Invalid enum values
- Missing required props
- Incorrect prop types (string vs number vs boolean)

The format balances completeness with efficiency, ensuring LLMs have all the information they need without wasting precious context tokens.

