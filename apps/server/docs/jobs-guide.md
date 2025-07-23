# Background Jobs Guide

> Last updated: January 29, 2025

Create background job files in module job directories. Jobs must be registered in the job registry to work in production.

## Creating a New Job

### 1. Create the Job File

Create a new job file in your module's `jobs/` directory following the naming pattern `[job-name].job.ts`.

### 2. Implement the Job Handler

Create the job class extending the base `Job` class. Fill in your job's logic in the `handle` method.

```typescript
// src/modules/product/jobs/sync-inventory.job.ts
import { Job, type JobPayload } from "$/core/job";
import type { Job as BullJob } from "bullmq";

export type SyncInventoryPayload = { productId: string };

export default class SyncInventoryJob extends Job<SyncInventoryPayload> {
  constructor() {
    super("sync-inventory");
  }

  async handle(job: BullJob<JobPayload<SyncInventoryPayload>>): Promise<void> {
    const { productId } = job.data.payload;
    // Your business logic here...
  }
}
```

### 3. Register the Job (REQUIRED)

Add your job to the job registry in `src/core/job-registry.ts`:

```typescript
import SyncInventoryJob from "$/modules/product/jobs/sync-inventory.job";

export const jobClasses = [
  // ... existing jobs
  SyncInventoryJob,
];
```

This step is **critical** for production deployments. Without it, your job won't be included in the bundle and will fail at runtime.

### 4. Dispatch the Job

Instantiate your job class and call `.dispatch()` from anywhere in your app (e.g., in a service).

```typescript
// e.g., in product.service.ts
import SyncInventoryJob from "../jobs/sync-inventory.job";

const job = new SyncInventoryJob();
await job.dispatch({ productId: "some-product-id" });
```

## Cron Jobs

Cron infrastructure exists but no jobs registered yet. To add cron jobs, use the CronManager in `core/cron-jobs.ts`.

## Email System

Email infrastructure configured in `core/mail.ts`. To send emails, use the mail client directly in services.
