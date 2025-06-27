import cron, { type ScheduledTask } from 'node-cron';
import type { Logger } from '../infrastructure/logger';

export interface CronJob {
  name: string;
  schedule: string;
  handler: () => void | Promise<void>;
  running?: boolean;
  lastRun?: Date;
  nextRun?: Date;
}

export class CronManager {
  private jobs = new Map<string, { task: ScheduledTask; job: CronJob }>();

  constructor(private logger: Logger) {}

  register(job: CronJob) {
    if (this.jobs.has(job.name)) {
      this.logger.warn(`Cron job ${job.name} already registered, skipping`);
      return;
    }

    const task = cron.schedule(job.schedule, async () => {
      this.logger.info(`Running cron job: ${job.name}`);
      job.lastRun = new Date();
      job.running = true;

      try {
        await job.handler();
        this.logger.info(`Cron job ${job.name} completed successfully`);
      } catch (error) {
        this.logger.error(`Cron job ${job.name} failed:`, error);
      } finally {
        job.running = false;
      }
    });

    this.jobs.set(job.name, { task, job });
    this.logger.debug(
      `Registered cron job: ${job.name} with schedule: ${job.schedule}`
    );
  }

  start(jobName?: string) {
    if (jobName) {
      const entry = this.jobs.get(jobName);
      if (!entry) {
        throw new Error(`Cron job ${jobName} not found`);
      }
      entry.task.start();
      this.logger.debug(`Started cron job: ${jobName}`);
      return;
    }

    // Start all jobs
    for (const [name, { task }] of this.jobs) {
      task.start();
      this.logger.debug(`Started cron job: ${name}`);
    }
  }

  stop(jobName?: string) {
    if (jobName) {
      const entry = this.jobs.get(jobName);
      if (!entry) {
        throw new Error(`Cron job ${jobName} not found`);
      }
      entry.task.stop();
      this.logger.debug(`Stopped cron job: ${jobName}`);
      return;
    }

    // Stop all jobs
    for (const [name, { task }] of this.jobs) {
      task.stop();
      this.logger.debug(`Stopped cron job: ${name}`);
    }
  }

  validate(schedule: string): boolean {
    return cron.validate(schedule);
  }
}

export function createCronManager(logger: Logger): CronManager {
  return new CronManager(logger);
}
