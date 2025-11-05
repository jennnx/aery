# Blocks Composition Guide

**Important:** This guide is for LLM consumption. LLMs generate results as **MDX strings** (not .mdx files). The MDX string is compiled server-side and rendered client-side.

This guide focuses on how to compose blocks to produce clear, modern report pages for B2B "lead magnet" results. Prefer tokens and keep layouts calm and spacious.

## Key Principles

- Start with either `preamble -> snapshot` or `preamble -> productPick`.
- Keep the hero above-the-fold minimal: no competing large images. If using `ProductPick` in `hero` variant, do not also render an image in `Preamble`.
- Use `ScoreGroup` to communicate multi-axis assessments; support with `Highlight` blocks for key insights.
- Close with `Resources` (actionable links) and `Cta` as needed.

## Recommended Archetypes

### Diagnostic Report (MDX)

```mdx
<Preamble title="Your Assessment Results" subtitle="..." />
<SnapShot badge="TL;DR">
Key finding summary here
</SnapShot>
<ScoreGroup title="Multi-Axis Assessment">
  <Score value={72} label="Quality" band="Medium" hint="On track" />
  <Score value={85} label="Readiness" band="High" hint="Great fit" />
</ScoreGroup>
<Highlight variant="success" title="Quick Win Opportunity" badge="High Impact">
Your team is already using best practices...
</Highlight>
<Resources title="Implementation Guide" description="Get up and running in 15 minutes" url="https://example.com/guide" />
<Resources title="Migration Playbook" description="Step-by-step transition guide" url="https://example.com/migration" />
<Cta label="Start Free Trial" href="https://example.com/trial">
Try all features in a sandboxed environment. No credit card required.
</Cta>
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
<SnapShot>
Why this recommendation + key gains
</SnapShot>
<ScoreGroup title="Your Profile">
  <Score value={91} label="Fit Score" band="High" />
</ScoreGroup>
<Cta label="Get Started" href="https://example.com/start" />
```

## Block Notes

- **SnapShot**: Use as the TL;DR, not a sidebar. Keep content concise (bulleted or short paragraphs).
- **Score + ScoreGroup**: `variant` options — `ring` (default), `bar`, `tile` (letter grade). Prefer `ScoreGroup` to show multiple categories.
- **ProsCons**: Keep each side to 3–5 bullets; avoid essays. Use after `ScoreGroup/Highlight`.
- **Resources**: Single resource link card. Use multiple `<Resources />` components (3–6) to create a list of external links.
- **ProductPick**: Default `compact` for runner-ups; `hero` for the primary match; `simple` when imagery isn't valuable.

## LLM Tips

- Never mix `ProductPick(hero)` with a `Preamble` that has an image.
- Prefer `ScoreGroup` over many separate `Score` blocks.
- Keep `SnapShot` to ≤ 5 lines; it's a TL;DR.
- Use multiple `<Resources />` components for lists of external links; each requires title, url, and optional description.
