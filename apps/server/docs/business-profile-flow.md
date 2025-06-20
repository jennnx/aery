# Business Profile Creation and Summary Generation Flow

This document outlines the end-to-end process for creating a business profile, from the initial API call to the asynchronous jobs that perform AI-powered profiling and summary generation.

## End-to-End Flow

The entire process is designed to be asynchronous to provide a non-blocking user experience. The user provides a website URL, and a series of background jobs handle the rest.

### 1. Initial Trigger

- **Action**: A user creates a new Business Profile and triggers the profiling process, usually by clicking a "Start Profiling" button.
- **Endpoint**: This action calls `POST /api/business-profile/:id/start-profiling`.
- **Result**: The route handler for this endpoint dispatches a `ProfileBusinessJob` to a BullMQ queue. The ID of this job is saved in Redis so the client can poll for progress.

### 2. The `ProfileBusinessJob`

This job orchestrates the entire AI profiling pipeline. It reports its progress at each step, which the client can display to the user.

**Job Steps:**

1.  **Classify Business Entity (Progress: 25%)**

    - The job first calls the `AIBusinessProfilingService.classifyBusinessEntity` method.
    - This service uses an LLM (e.g., Gemini Flash) to determine if the provided URL belongs to a legitimate business and whether it's a "well-known" entity.
    - The result determines the next step:
      - `ABORT`: If not a legitimate entity, the job stops.
      - `RESEARCH`: If it's a legitimate but not well-known entity, it requires web research.
      - `ANALYZE_WITHOUT_RESEARCH`: If it's a well-known entity, the job can proceed directly to analysis.

2.  **Perform Business Research (Optional, Progress: 60%)**

    - If the strategy is `RESEARCH`, the job calls `AIBusinessProfilingService.performBusinessResearch`.
    - This service uses a research-focused provider (e.g., Perplexity) to generate a detailed report on the business.
    - This step is skipped for well-known entities.

3.  **Translate to Structured Data (Progress: 85%)**

    - The job calls `AIBusinessProfilingService.translateToBusinessProfileData`.
    - This service uses the research report (if available) or the URL to generate structured data about the business, such as its overview, customer profiles, and brand tone, using an LLM.
    - The result is validated against the `BusinessProfileDataSchema` (a Zod schema).

4.  **Save Profile Data**

    - The structured data is saved to the `BusinessProfile` model in the database.
    - The `isProfilingComplete` flag is set to `true`.

5.  **Generate AI Summary (Progress: 90%)**

    - After the core data is saved, the job calls `AIBusinessProfilingService.generateSummary`.
    - This service takes key fields from the newly saved profile and uses an LLM to generate a concise, user-facing summary (elevator pitch, value props, etc.).
    - This step is designed to be non-critical; if it fails, it logs an error but does **not** fail the entire job.

6.  **Save Summary & Complete (Progress: 100%)**
    - The generated summary is saved to the `summary` JSON field in the `BusinessProfile` model.
    - The job completes.

## Summary Regeneration

The summary is designed to be dynamic and can be regenerated in two ways:

1.  **Automatic Regeneration on Update**:

    - When a user updates their business profile via `PUT /api/business-profile/:id`, the `BusinessProfileService.update` method is called.
    - This service checks if any key fields (e.g., `businessOverview`, `category`) have changed using the `shouldRegenerateSummary` helper.
    - If a significant change is detected, a summary regeneration is triggered asynchronously ("fire-and-forget"). The client does not have to wait for this to complete.

2.  **Manual Regeneration**:
    - A user can trigger a regeneration at any time by calling `POST /api/business-profile/:id/regenerate-summary`.
    - This is useful if the initial generation failed or if they want to get a fresh perspective from the AI.
