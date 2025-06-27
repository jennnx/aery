import type { AppBindings } from '$/core/app/types';
import { Job, type JobPayload } from '$/core/jobs/job';
import { faker } from '@faker-js/faker';
import type { Job as BullJob } from 'bullmq';
import { createMockBindings } from '../helpers';

export type TestJobPayload = {
  message: string;
  userId?: string;
  delay?: number;
};

export type FailingJobPayload = {
  shouldFail: boolean;
  errorMessage: string;
};

export class TestJob extends Job<TestJobPayload> {
  public processedJobs: BullJob<JobPayload<TestJobPayload>>[] = [];

  constructor(
    bindings: AppBindings = createMockBindings(),
    jobName = 'test-job'
  ) {
    super(jobName, bindings);
  }

  async handle(job: BullJob<JobPayload<TestJobPayload>>): Promise<void> {
    this.processedJobs.push(job);
    const { message, delay = 0 } = job.data.payload;

    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // Simulate processing
    console.log(`[TestJob] Processing: ${message}`);
  }
}

export class FailingJob extends Job<FailingJobPayload> {
  constructor(bindings: AppBindings = createMockBindings()) {
    super('failing-job', bindings);
  }

  async handle(job: BullJob<JobPayload<FailingJobPayload>>): Promise<void> {
    const { shouldFail, errorMessage } = job.data.payload;

    if (shouldFail) {
      throw new Error(errorMessage);
    }

    console.log('[FailingJob] Success!');
  }
}

export class InvalidJob {
  // This class does NOT extend Job - used for testing invalid job detection
  handle() {
    return Promise.resolve();
  }
}

export function buildTestJobPayload(
  overrides?: Partial<TestJobPayload>
): TestJobPayload {
  return {
    message: faker.lorem.sentence(),
    userId: faker.string.uuid(),
    delay: faker.number.int({ min: 0, max: 100 }),
    ...overrides,
  };
}

export function buildFailingJobPayload(
  overrides?: Partial<FailingJobPayload>
): FailingJobPayload {
  return {
    shouldFail: faker.datatype.boolean(),
    errorMessage: faker.lorem.sentence(),
    ...overrides,
  };
}
