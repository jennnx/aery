# Aery Web App Instructions

## Overview

This repostiroy hosts the web app for Aery. It's the surface where our users (marketers and business owners) can create quizzes, manage their profiles, and view their analytics.

## High-Level Structure

Everything lives in `src/features.` Each feature is organized into its own directory.

Here is a sample, common directory structure:

`src/features/billing`:

- `components/`: Contains the components for the billing feature.
- `hooks/`: Contains the hooks for the billing feature.
- `lib/`: Contains the utility functions for the billing feature.
- `README.md`: Contains the README for the billing feature.
- `types.ts`: Contains the types for the billing feature.
- `index.ts`: Contains the barrel export for the billing feature.

Truly shared code live in `src/components`, `src/hooks`, and `src/lib`.
This is reserved for common components and logic that is used across multiple features or core to the app itself.

## Coding Guidelines

### `/pages`

- The pages directory hosts all our top-level pages.
- Keep each fild as a single-line barrel export.
- Write the actual page component under the `/features` directory.

### On Code Quality

- Please refactor aggressively. For example, if you have a `Dashboard` component, you do _not_ want to make it more than 200 lines of code. Refactor it into 3 or 4 smaller, separate files and components.
