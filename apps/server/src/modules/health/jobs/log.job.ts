import { Job, type JobPayload } from '$/core/job';
import type { Job as BullJob } from 'bullmq';

export type LogJobPayload = {
  message: string;
};

export default class LogJob extends Job<LogJobPayload> {
  constructor() {
    super('log-job');
  }

  async handle(job: BullJob<JobPayload<LogJobPayload>>): Promise<void> {
    console.log(`[LogJob] Received job ${job.id}: ${job.data.payload.message}`);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate work
    console.log(`[LogJob] Finished job ${job.id}`);
  }
}
