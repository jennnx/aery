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
- ATTENTION: We use Pinia Colada, NOT TanStack Vue Query. Do not hallucinate options. The APIs are different; you MUST use key/query instead of queryKey/queryFn. For polling, there is NO refetchInterval; you must use the autoRefetch: true option with staleTime (this requires the auto-refetch plugin). If ever in doubt, check the docs at https://pinia-colada.esm.dev/ or ask the user before writing code. Assume that if you don't see a certain pattern being used in the codebase, it's because it's not supported (or has a different signature, in which case you should ask the user).
