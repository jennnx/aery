import { Job, type JobPayload } from '$/core/jobs/job';
import type { AppBindings } from '$/core/app/types';
import type { Job as BullJob } from 'bullmq';

export type LogJobPayload = {
  message: string;
};

export default class LogJob extends Job<LogJobPayload> {
  constructor(bindings: AppBindings) {
    super('log-job', bindings);
  }

  async handle(job: BullJob<JobPayload<LogJobPayload>>): Promise<void> {
    console.log(`[LogJob] Received job ${job.id}: ${job.data.payload.message}`);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate work
    console.log(`[LogJob] Finished job ${job.id}`);
  }
}
