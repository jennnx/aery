# Design Guidelines for Aery

## TLDR

If you don't take away anything else from this document, here are the 3 important TLDRs:

- Do not hard-code colors, fonts or spacing. Use our provided theme variables defined in globals.css.
- Our design north star is Stripe. Our UI/UX should be calm and invisible—prioritizing clarity, speed, and trust through ruthless simplicity, generous whitespace, crisp hierarchy, and subtle, purposeful motion.
- Create and reuse shadcn components in our `/ui` packages

## Key Design Principles

### Clean, Modern UI Design Principles (Inspired by Stripe)

#### 1. Embrace White Space

Avoid clutter by using generous spacing between elements. Ample padding and margins give content room to breathe, making layouts feel clean and digestible. Stripe’s interfaces use plenty of white space to appear simple and approachable.

#### 2. Clear Visual Hierarchy

Guide user attention with a clear hierarchy. Emphasize key headings or actions with larger size or bolder weight, while secondary information is smaller or lighter. A clear visual hierarchy ensures users immediately see what’s important without confusion.

#### 3. Legible Typography & Contrast

Use clean, easy-to-read fonts at comfortable sizes. Ensure text has strong contrast against its background for readability (e.g., dark text on a light background). Avoid pure black on stark white—slightly softer dark text feels more polished and reduces eye strain.

#### 4. Cohesive, Minimal Color Palette

Stick to a limited set of complementary colors aligned with your brand. Use mostly neutral tones with one accent color for emphasis. Use vibrant colors sparingly to highlight important elements or calls-to-action, keeping the overall look elegant and uncluttered.

#### 5. Consistency & Design System

Maintain consistency in styling and components. Use a defined design system or style guide for spacing, font sizes, and UI elements so everything feels unified. Consistent alignment and spacing across the app create a polished, professional appearance.

#### 6. Familiar UI Patterns

Use common interface patterns (navigation bars, cards, modals, etc.) that users already understand. Standard UI patterns make the experience intuitive—Stripe’s UIs feel easy because they don’t reinvent the wheel, they just execute patterns exceptionally well.

#### 7. Minimalism with Purpose

Remove unnecessary elements and focus on primary content or actions. A clean interface like Stripe’s is straightforward and uncluttered, yet still visually engaging. Avoid the generic, cookie-cutter look of default Material or Bootstrap themes by adding subtle custom touches that reflect your brand’s personality.

#### 8. Microinteractions & Feedback

Incorporate subtle animations and hover effects to make the UI feel responsive and alive. Small feedback cues (button hover highlights, smooth transitions, etc.) add polish without overwhelming the user. Use effects like soft shadows or gentle gradients sparingly to introduce depth and visual interest.

#### 9. Iterative Refinement

Achieving a high-quality UI often requires refining in layers. Don’t expect a perfect design in one shot—start with a rough layout, then progressively fine-tune spacing, alignment, and details. This iterative approach leads to a cohesive, modern interface that looks as polished as Stripe’s.

## Stripe-Clean UI: Tailwind Cheat Sheet (Web, Aesthetics-First)

**Critical Note**: The guideline below refer specifically to Stripe. For our app, we should use the variables defined in our `globals.css` file.

### Layout & Rhythm

- **Page shells:**
  - `mx-auto max-w-screen-lg px-6` (marketing)
  - `max-w-screen-xl` (docs/dash)
- **Section rhythm:**
  - `py-12 md:py-16`
  - Stacks use `space-y-6` (content) / `space-y-8` (page sections)
- Favor white space over chrome to create clarity.

- **Grid defaults:**
  - `grid grid-cols-1 gap-6`
  - Promote to `md:grid-cols-2 lg:grid-cols-3` only when needed.
  - Keep gaps generous to preserve hierarchy.
  - Hierarchy comes from scale, contrast, and grouping—use spacing first.

### Type Scale & Hierarchy

- **Body:**
  - `text-[15px] leading-6 text-slate-700` (marketing: `text-base`)
- **Headings:**
  - H1: `text-3xl/9 font-semibold tracking-tight text-slate-900`
  - H2: `text-2xl/8 font-semibold tracking-tight text-slate-900`
  - H3: `text-xl/7 font-semibold text-slate-900/90`
- De-emphasize via weight/tone first (e.g., `text-slate-500`), not just tiny sizes.

### Color & Tone

- **Palette:**
  - Neutrals as the canvas (`slate-50/100/200/700/900`)
  - One accent (e.g., indigo, violet, or brand)
  - Links/CTAs use the accent
  - Most surfaces stay white/near-white for a minimalist feel
- **Gradients:**
  - Use in small badges/hero flourishes:  
    `bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white`

### Surfaces, Borders, Shadows

- **Default surface:**
  - `rounded-xl border border-slate-200 bg-white shadow-sm`
- Separate regions with spacing or subtle borders; avoid heavy outlines.
- Prefer `ring-1 ring-slate-200/80` or a soft shadow over thick borders.

### Micro-Polish

- **Motion:**
  - `transition`, `duration-150`, `ease-out` on interactive elements.
- **Icon buttons:**
  - 10px target padding: `p-2 rounded-md hover:bg-slate-100`
- **Empty/loading:**
  - Skeletons with `animate-pulse bg-slate-200` on rounded blocks.
- **Density toggles:**
  - Compact lists drop to `py-2 text-[13px] leading-5`—keep section spacing large so the page still breathes.

### What to Avoid (the “Early-2010s Bootstrap Look”)

- Deep drop-shadows
- Thick borders
- Saturated backgrounds everywhere
- Crammed content
- Gradient CTAs on every component
- Default component spacing with no breathing room

Minimalism removes noise; show only what supports the task.
