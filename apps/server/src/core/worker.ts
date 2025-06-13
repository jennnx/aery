import { Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import fg from 'fast-glob';
import type { Logger } from 'pino';
import { Job } from './job';

export class WorkerService {
  public workers: Worker[] = [];

  constructor(
    private redis: Redis,
    private logger: Logger
  ) {}

  async start() {
    this.logger.info('Starting worker service...');
    const jobFiles = await fg('src/modules/**/*.job.ts', {
      absolute: true,
    });

    for (const file of jobFiles) {
      this.logger.debug(`Found job file: ${file}`);
      const module = await import(file);
      const JobClass = module.default;

      if (
        JobClass &&
        Object.prototype.isPrototypeOf.call(Job.prototype, JobClass.prototype)
      ) {
        const jobInstance = new JobClass() as Job<unknown>;
        this.logger.debug(`Starting worker for job: ${jobInstance.jobName}`);

        const worker = new Worker(
          jobInstance.jobName,
          jobInstance.handle.bind(jobInstance),
          {
            connection: this.redis,
          }
        );
        this.workers.push(worker);
      }
    }
    this.logger.info('Worker service started.');
  }

  async stop() {
    this.logger.info('Stopping worker service...');
    await Promise.all(this.workers.map(worker => worker.close()));
    this.logger.info('Worker service stopped.');
  }
}
