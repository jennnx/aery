import { Worker } from 'bullmq';
import fg from 'fast-glob';
import type { Logger } from 'pino';
import { createBindings } from './bindings';
import type { Env } from './env';
import { Job } from './job';

export class WorkerService {
  public workers: Worker[] = [];

  constructor(
    private logger: Logger,
    private env: Env
  ) {}

  async start() {
    this.logger.info('Starting worker service...');
    const jobFiles = await fg('src/modules/**/*.job.ts', {
      absolute: true,
    });
    const bindings = createBindings();

    for (const file of jobFiles) {
      this.logger.debug(`Found job file: ${file}`);
      const module = await import(file);
      const JobClass = module.default;

      if (
        JobClass &&
        Object.prototype.isPrototypeOf.call(Job.prototype, JobClass.prototype)
      ) {
        const jobInstance = new JobClass(bindings) as Job<unknown>;
        this.logger.debug(`Starting worker for job: ${jobInstance.jobName}`);

        const worker = new Worker(
          jobInstance.jobName,
          jobInstance.handle.bind(jobInstance),
          {
            connection: {
              host: this.env.REDIS_HOST,
              port: this.env.REDIS_PORT,
              password: this.env.REDIS_PASSWORD,
            },
            prefix: 'aery:jobs',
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
