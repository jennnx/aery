# Blocks Composition Guide

**Important:** This guide is for LLM consumption. LLMs generate results as **MDX strings** (not .mdx files). The MDX string is compiled server-side and rendered client-side.

This guide focuses on how to compose blocks to produce clear, modern report pages for B2B "lead magnet" results. Prefer tokens and keep layouts calm and spacious.

## Key Principles

- Start with either `preamble -> bullet-summary`, `preamble -> paragraph-summary`, or `preamble -> productPick`.
- Keep the hero above-the-fold minimal: no competing large images. If using `ProductPick` in `hero` variant, do not also render an image in `Preamble`.
- Use `ScoreGroup` to communicate multi-axis assessments; support with `Highlight` blocks for key insights.
- Close with `Resources` (actionable links) and `Cta` as needed.

## Recommended Archetypes

### Diagnostic Report (MDX)

```mdx
<Preamble title="Your Assessment Results" subtitle="..." />
<BulletSummary badge="TL;DR" content={["Key finding 1", "Key finding 2", "Key finding 3"]} />
<ScoreGroup title="Multi-Axis Assessment">
  <Score value={72} label="Quality" band="Medium" hint="On track" />
  <Score value={85} label="Readiness" band="High" hint="Great fit" />
</ScoreGroup>
<Highlight variant="success" title="Quick Win Opportunity" badge="High Impact" body="Your team is already using best practices..." />
<Resources title="Implementation Guide" description="Get up and running in 15 minutes" url="https://example.com/guide" />
<Resources title="Migration Playbook" description="Step-by-step transition guide" url="https://example.com/migration" />
<Cta text="Start Free Trial" href="https://example.com/trial" />
```

### Product Recommendation (MDX)

```mdx
<Preamble title="Your Personalized Recommendation" />
<ProductPick
  variant="hero"
  imageMaxHeight={320}
  title="Team Plan"
  subtitle="Best fit for 21-50 developers"
  description="Unlimited AI-powered reviews..."
  image="https://example.com/image.jpg"
  href="https://example.com/team"
/>
<ParagraphSummary body="Why this recommendation + key gains" />
<ScoreGroup title="Your Profile">
  <Score value={91} label="Fit Score" band="High" />
</ScoreGroup>
<Cta text="Get Started" href="https://example.com/start" />
```

## Block Notes

- **BulletSummary**: Use as the TL;DR with bullet points. Takes an array of strings, each rendered as a list item. Keep to 3-5 bullets max.
- **ParagraphSummary**: Use as the TL;DR with plain text. Takes a single body string (no markdown). Keep to 3-5 sentences max.
- **Score + ScoreGroup**: `variant` options — `ring` (default), `bar`, `tile` (letter grade). Prefer `ScoreGroup` to show multiple categories.
- **Resources**: Single resource link card. Use multiple `<Resources />` components (3–6) to create a list of external links.
- **ProductPick**: Default `compact` for runner-ups; `hero` for the primary match; `simple` when imagery isn't valuable.

## LLM Tips

- Never mix `ProductPick(hero)` with a `Preamble` that has an image.
- Prefer `ScoreGroup` over many separate `Score` blocks.
- Keep `BulletSummary` to 3-5 bullets and `ParagraphSummary` to 3-5 sentences; they're TL;DRs.
- Use multiple `<Resources />` components for lists of external links; each requires title, url, and optional description.
