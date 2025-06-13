import type { Queue, Job as BullJob, JobsOptions } from 'bullmq';
import type { Redis } from 'ioredis';
import { createQueue } from './queue';
import { createRedisClient } from './redis';
import { loadEnv } from './env';

// A map to store queue instances
const queueInstances = new Map<string, Queue>();
let redisInstance: Redis | null = null;

function getRedis() {
  if (!redisInstance) {
    const env = loadEnv();
    redisInstance = createRedisClient(env);
  }
  return redisInstance;
}

function getQueue(queueName: string): Queue {
  if (!queueInstances.has(queueName)) {
    const queue = createQueue(queueName, getRedis());
    queueInstances.set(queueName, queue);
  }
  return queueInstances.get(queueName) as Queue;
}

export type JobPayload<T> = {
  payload: T;
};

export abstract class Job<T> {
  readonly jobName: string;
  private readonly queue: Queue;

  constructor(jobName: string) {
    this.jobName = jobName;
    this.queue = getQueue(this.jobName);
  }

  abstract handle(job: BullJob<JobPayload<T>>): Promise<void>;

  async dispatch(payload: T, options?: JobsOptions): Promise<BullJob> {
    const job = await this.queue.add(this.jobName, { payload }, options);
    return job;
  }
}
