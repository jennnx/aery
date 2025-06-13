import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export function createQueue(name: string, connection: Redis): Queue {
  return new Queue(name, {
    connection,
    prefix: 'aery:jobs',
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  });
}

export type { Queue };
