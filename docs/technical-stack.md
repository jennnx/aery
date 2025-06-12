# Zen Application: Tech Stack & Architecture

**Last Updated:** June 11, 2025

## 1. Overview

Zen is a modern, full-stack monorepo application managed with pnpm. It features a Vue.js client and a Hono backend, with a strong emphasis on TypeScript, performance, and a streamlined developer experience.

## 2. Frontend Architecture (`apps/client`)

The frontend is a pure client-side rendered Single Page Application (SPA).

- **Build & Dev:** Vite
- **Framework:** Vue 3 (Composition API with TypeScript)
- **State Management:** Pinia
- **Routing:** Vue Router
- **Styling:** Tailwind CSS v4 with `tailwind-merge` & `clsx`
- **UI Components:** Reka UI (built on Radix Vue)
- **Icons:** Lucide Vue Next
- **Language:** TypeScript (strict)
- **Testing:**
  - **Unit & Component:** Vitest with `@vue/test-utils`
  - **E2E:** Playwright
- **Code Quality:** ESLint, Prettier, and Oxlint (Biome does not yet support `.vue` files)

## 3. Backend Architecture (`apps/server`)

- **Runtime:** Node.js 22+
- **Framework:** Hono
- **Build System:** Rspack
- **API Layer:** REST-like handlers with Zod for request validation.
- **Database:**
  - **Provider:** PostgreSQL
  - **ORM & Migrations:** Prisma
- **Authentication:** WorkOS
- **Asynchronous Jobs:** BullMQ
- **Cache:** Redis (via `ioredis`)
- **Email:** Resend
- **Language:** TypeScript
- **Testing:** Vitest
- **Logging & Analytics:**
  - **Logging:** Pino
  - **Event Tracking:** PostHog (planned)

## 4. DevOps & Infrastructure

- **Source Control:** GitHub
- **CI/CD:** GitHub Actions (planned)
  - Automated testing (frontend & backend)
  - Automated deployments to preview and production environments
- **Code Quality (Monorepo):** Biome for consistent formatting and linting across the project.
- **Deployment - Frontend:**
  - **Provider:** Cloudflare Workers (using Workers Static Assets)
  - **Architecture:** No SSR, client-server only
- **Deployment - Backend:**
  - **Provider:** VPS via Hostinger
  - **Web Server:** Nginx
  - **Process Manager:** Supervisor, PM2, or similar
- **Secrets Management:**
  - **Local:** `.env` files
  - **Production:** Environment variables on hosting platforms
- **Environments:**
  - **Development:** Local developer machines
  - **Preview:** Feature branch deployments via GitHub Actions (planned)
  - **Production:** Cloudflare (frontend) & VPS (backend)
