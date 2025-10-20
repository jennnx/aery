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
<Snapshot badge="TL;DR">
Key finding summary here
</Snapshot>
<ScoreGroup title="Multi-Axis Assessment">
  <Score value={72} label="Quality" band="Intermediate" hint="On track" />
  <Score value={85} label="Readiness" band="High" hint="Great fit" />
</ScoreGroup>
<Highlight variant="success" title="Quick Win Opportunity" badge="High Impact">
Your team is already using best practices...
</Highlight>
<Resources title="Next Steps">
[Implementation Guide](https://example.com/guide)

Get up and running in 15 minutes.

---

[Migration Playbook](https://example.com/migration)

Step-by-step transition guide.
</Resources>
<Cta label="Start Free Trial" href="https://example.com/trial">
Try all features in a sandboxed environment. No credit card required.
</Cta>
```

### Product Recommendation (MDX)

```mdx
<Preamble title="Your Personalized Recommendation" />
<ProductPick
  variant="hero"
  imageFit="contain"
  imageMaxHeight={320}
  title="Team Plan"
  subtitle="Best fit for 21-50 developers"
  description="Unlimited AI-powered reviews..."
  image="https://example.com/image.jpg"
  href="https://example.com/team"
/>
<Snapshot>
Why this recommendation + key gains
</Snapshot>
<ScoreGroup title="Your Profile">
  <Score value={91} label="Fit Score" band="High" />
</ScoreGroup>
<Cta label="Get Started" href="https://example.com/start" />
```

## Block Notes

- **Snapshot**: Use as the TL;DR, not a sidebar. Keep content concise (bulleted or short paragraphs).
- **Score + ScoreGroup**: `variant` options — `ring` (default), `bar`, `tile` (letter grade). Prefer `ScoreGroup` to show multiple categories.
- **ProsCons**: Keep each side to 3–5 bullets; avoid essays. Use after `ScoreGroup/Highlight`.
- **Resources**: Present 3–6 Items; variants should be `muted` or `outline`. Link the whole Item; avoid inline buttons.
- **ProductPick**: Default `compact` for runner-ups; `hero` for the primary match; `simple` when imagery isn't valuable.

## LLM Tips

- Never mix `ProductPick(hero)` with a `Preamble` that has an image.
- Prefer `ScoreGroup` over many separate `Score` blocks.
- Keep `Snapshot` to ≤ 5 lines; it's a TL;DR.
- Use `Resources` with linked text entries; avoid raw list bullets.
