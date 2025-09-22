# Magic UI Landing Page Summary

## Template Overview

Magic UI provides a premium SaaS landing page template that we can remix freely, and it currently strings together a hero with product CTAs, a trust-by-logos grid, an interactive bento feature tour, social proof (quote + testimonials), a feature slideshow, a growth capabilities grid, pricing with billing toggle, FAQ accordion, full-bleed CTA banner, and a credentials-rich footer.

## Hero Section

What: Introduces the product vision with a badge-style hook, aspirational headline, supporting copy, and two CTAs that anchor the experience.
Layout: Centered vertical stack over a radial gradient with pill badge, headline, paragraph, button pair, and an embedded video panel immediately below.
String args:

- Badge label text
- Hero headline
- Supporting paragraph copy
- Primary CTA label and link URL
- Secondary CTA label and link URL
- Hero video embed URL and thumbnail alt text

## Company Showcase

What: Signals social proof by displaying partner/customer logos with a hover reveal.
Layout: Single-row grid of logo tiles inside a bordered strip, prefaced by a centered tagline.
String args:

- Section tagline text ("Trusted by fast-growing startups")
- Per logo: destination link URL and logo asset (SVG or image markup)

## Bento Section

What: Highlights four marquee capabilities with animated visuals and descriptive captions.
Layout: Two-column “bento” grid of tall tiles framed by decorative borders, each tile stacking its interactive visual over title and description copy.
String args:

- Section title
- Section description
- For each of the four tiles: feature title and description

## Quote Section

What: Provides a marquee testimonial quote to reinforce trust and momentum.
Layout: Full-width accent block featuring a paragraph quote above an author row with avatar and credentials.
String args:

- Quote text
- Author name
- Author role/title
- Author headshot image URL

## Feature Section

What: Walks through the primary workflow in four steps, pairing copy with visuals in an auto-advancing carousel.
Layout: Section header atop a horizontal feature slideshow with timeline accents that rotate through cards with imagery.
String args:

- Section title
- Section description
- For each of the four feature slides: step title, explanatory paragraph, and supporting image (or video) URL

## Growth Section

What: Explains platform pillars around security, scalability, automation, and collaboration.
Layout: Decorative bordered grid (two columns on desktop) where each cell layers a motion graphic above a title and supporting blurb.
String args:

- Section title
- Section description
- For each growth tile: title and supporting paragraph

## Pricing Section

What: Presents three pricing tiers with a monthly/yearly toggle and plan detail lists.
Layout: Section header, pill-style billing toggle, then a three-column card grid with price, description, CTA button, and feature checklist per tier.
String args:

- Section title
- Section description
- For each pricing tier: plan name, monthly price, yearly price, billing period label, plan description, CTA button label, CTA link URL, feature list entries

## Testimonial Section

What: Showcases a large gallery of customer testimonials to build credibility at scale.
Layout: Section intro copy followed by vertically scrolling marquee columns of testimonial cards with quote text and author meta.
String args:

- Section heading text (currently hard-coded as "Empower Your Workflow with AI")
- Section description paragraph
- For each testimonial card: customer name, role/title, headshot image URL, rich testimonial copy

## FAQ Section

What: Answers common questions about the product to pre-empt objections.
Layout: Centered section header above a single-expand accordion list of question/answer pairs.
String args:

- Section title
- Section description
- For each FAQ item: question text and answer paragraph

## CTA Section

What: Delivers the final conversion push with a bold headline, background art, and primary CTA.
Layout: Full-width banner with background image, oversized centered headline, CTA button, and subtext stacked near the bottom.
String args:

- CTA headline
- Background image path
- CTA button label and link URL
- Subtext copy beneath the button

## Footer Section

What: Wraps up with brand summary, compliance badges, navigation columns, and an animated wordmark backdrop.
Layout: Two-row footer—top row splits brand column and three link columns; bottom row overlays a flickering grid animation with gradient fade.
String args:

- Brand name text ("Aery")
- Footer description copy (reuses hero description)
- For each footer column: column title and each link’s label + URL
- Flickering grid text for desktop ("Streamline your workflow") and tablet ("Aery")
