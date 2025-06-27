import type { Job as BullJob, JobsOptions, Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import { loadEnv } from '../infrastructure/env';
import { createQueue } from './queue';
import { createRedisClient } from '../services/redis';
import type { AppBindings } from '../app/types';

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
  protected readonly bindings: AppBindings;

  constructor(jobName: string, bindings: AppBindings) {
    this.jobName = jobName;
    this.bindings = bindings;
    this.queue = getQueue(this.jobName);
  }

  abstract handle(job: BullJob<JobPayload<T>>): Promise<void>;

  async dispatch(payload: T, options?: JobsOptions): Promise<BullJob> {
    const job = await this.queue.add(this.jobName, { payload }, options);
    return job;
  }
}
