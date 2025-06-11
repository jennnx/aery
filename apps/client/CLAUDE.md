# Context & Information on the Aery Zen codebase

This is the frontend of Aery's codebase (codename Zen).
It is part of a Monorepo that includes the backend, as well as other utilities.

## App Context

Aery is a B2B AI SaaS that helps businesses create high-conversion lead magnets with just a few clicks.

It offers the following essential features:

- Create lead magnets _automatically_ via AI that understands your business and audience.
- Edit lead magnets effortlessly with a natural chat-based workflow.
- Deploy lead magnets to your website with a simple JS embed, or use our hosted website.
- Use automatic scoring to prioritize leads and focus on the most qualified ones.
- View advanced insights on your lead magnets, including conversion rates, top-performing content, and more.
- Sync your leads with your favorite CRM.

## Tech Stack

- Vue 3 with Pinia and TypeScript
- Tailwind v4 CSS for styling
- Vite for building
- Vue Router for routing

## Code Guidelines

- We use Tailwind v4. All styles are defined in the main css file and processed as a simple vite preprocessor. Do NOT create a tailwind.config.ts file.
- Do NOT create tests or documentation files unless explicitly asked.
