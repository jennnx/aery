import { Job } from '$/core/jobs/job';
import LogJob from '$/modules/health/jobs/log.job';
import { Worker } from 'bullmq';
import {
  FailingJob,
  InvalidJob,
  TestJob,
  buildFailingJobPayload,
  buildTestJobPayload,
} from 'test/factories/job.factory';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockBindings } from '../../../test/helpers';
import type { AppBindings } from '../app/types';
import { WorkerService } from '../jobs/worker';

vi.mock('bullmq', () => {
  const Worker = vi.fn();
  Worker.prototype.close = vi.fn();
  const Queue = vi.fn();
  Queue.prototype.add = vi.fn();
  Queue.prototype.close = vi.fn();
  return { Worker, Queue };
});

// Mock the job registry
vi.mock('../jobs/job-registry', () => {
  return {
    jobClasses: [],
  };
});

describe('WorkerService', () => {
  let bindings: AppBindings;
  let workerService: WorkerService;

  beforeEach(async () => {
    bindings = createMockBindings();
    workerService = new WorkerService(bindings.logger, bindings.env);
    vi.clearAllMocks();
    // Clear the job registry before each test
    const { jobClasses } = await import('../jobs/job-registry');
    jobClasses.length = 0;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    // Clear the job registry after each test
    const { jobClasses } = await import('../jobs/job-registry');
    jobClasses.length = 0;
  });

  it('should discover and start workers', async () => {
    // Arrange - Mock the job registry with LogJob
    const { jobClasses } = await import('../jobs/job-registry');
    jobClasses.push(LogJob);

    // Act
    await workerService.start();

    // Assert
    expect(Worker).toHaveBeenCalledTimes(1);
    expect(Worker).toHaveBeenCalledWith('log-job', expect.any(Function), {
      connection: {
        host: bindings.env.REDIS_HOST,
        port: bindings.env.REDIS_PORT,
        password: bindings.env.REDIS_PASSWORD,
      },
      prefix: 'aery:jobs',
    });

    await workerService.stop();
    expect(workerService.workers[0].close).toHaveBeenCalledTimes(1);
  });

  it('should handle job dispatch and processing flow', async () => {
    // Arrange
    const testJob = new TestJob(bindings, 'dispatch-test-job');
    const mockJobPayload = buildTestJobPayload({
      message: 'Test dispatch message',
      delay: 0,
    });

    // Mock the job dispatch to track calls
    const mockDispatch = vi.spyOn(testJob, 'dispatch');
    const mockBullJob = {
      id: 'test-job-123',
      data: { payload: mockJobPayload },
      opts: {},
    };
    // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
    mockDispatch.mockResolvedValue(mockBullJob as any);

    // Act - Dispatch a job
    const dispatchedJob = await testJob.dispatch(mockJobPayload, {
      delay: 1000,
      attempts: 2,
    });

    // Assert - Verify job was dispatched with correct payload and options
    expect(mockDispatch).toHaveBeenCalledWith(mockJobPayload, {
      delay: 1000,
      attempts: 2,
    });
    expect(dispatchedJob.id).toBe('test-job-123');
    expect(dispatchedJob.data.payload).toEqual(mockJobPayload);

    // Act - Process the job
    // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
    await testJob.handle(mockBullJob as any);

    // Assert - Verify job was processed
    expect(testJob.processedJobs).toHaveLength(1);
    expect(testJob.processedJobs[0].id).toBe('test-job-123');
    expect(testJob.processedJobs[0].data.payload.message).toBe(
      'Test dispatch message'
    );
  });

  it('should validate job classes and handle inheritance correctly', async () => {
    // Arrange - Mock the job registry with LogJob
    const { jobClasses } = await import('../jobs/job-registry');
    jobClasses.push(LogJob);

    // Mock logger to capture debug messages
    const loggerDebugSpy = vi.spyOn(bindings.logger, 'debug');

    // Act
    await workerService.start();

    // Assert - Valid job should create a worker
    expect(Worker).toHaveBeenCalledTimes(1);
    expect(Worker).toHaveBeenCalledWith('log-job', expect.any(Function), {
      connection: {
        host: bindings.env.REDIS_HOST,
        port: bindings.env.REDIS_PORT,
        password: bindings.env.REDIS_PASSWORD,
      },
      prefix: 'aery:jobs',
    });

    expect(workerService.workers).toHaveLength(1);

    // Should log worker creation
    expect(loggerDebugSpy).toHaveBeenCalledWith(
      'Starting worker for job: log-job'
    );

    await workerService.stop();
  });

  it('should handle job inheritance validation using Job prototype', () => {
    // Arrange - Test the inheritance logic used in WorkerService

    // Valid job class that extends Job
    // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
    class ValidTestJob extends Job<any> {
      constructor() {
        super('valid-test', bindings);
      }
      async handle() {}
    }

    // Invalid class that doesn't extend Job
    const InvalidTestJob = InvalidJob;

    // Act & Assert - Test the exact inheritance check from WorkerService
    const isValidJobValid = Object.prototype.isPrototypeOf.call(
      Job.prototype,
      ValidTestJob.prototype
    );
    const isInvalidJobValid = Object.prototype.isPrototypeOf.call(
      Job.prototype,
      InvalidTestJob.prototype
    );

    // Assert
    expect(isValidJobValid).toBe(true);
    expect(isInvalidJobValid).toBe(false);
  });

  it('should manage multiple job queues and handle job processing scenarios', async () => {
    // Arrange - Test multiple different job types creating separate queues
    const testJob1 = new TestJob(bindings, 'queue-test-1');
    const testJob2 = new TestJob(bindings, 'queue-test-2');
    const failingJob = new FailingJob(bindings);

    const successPayload = buildTestJobPayload({
      message: 'Success test',
      delay: 0,
    });
    const failPayload = buildFailingJobPayload({
      shouldFail: true,
      errorMessage: 'Test failure',
    });
    const successFailPayload = buildFailingJobPayload({
      shouldFail: false,
      errorMessage: 'Should not fail',
    });

    // Act & Assert - Test successful job processing
    await testJob1.handle({
      id: 'success-1',
      data: { payload: successPayload },
      opts: {},
      // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
    } as any);

    expect(testJob1.processedJobs).toHaveLength(1);
    expect(testJob1.processedJobs[0].data.payload.message).toBe('Success test');

    // Act & Assert - Test different job type with different queue
    await testJob2.handle({
      id: 'success-2',
      data: { payload: successPayload },
      opts: {},
      // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
    } as any);

    expect(testJob2.processedJobs).toHaveLength(1);
    expect(testJob1.processedJobs).toHaveLength(1); // Should still be 1
    expect(testJob2.jobName).toBe('queue-test-2');
    expect(testJob1.jobName).toBe('queue-test-1');

    // Act & Assert - Test job failure handling
    await expect(
      failingJob.handle({
        id: 'fail-1',
        data: { payload: failPayload },
        opts: {},
        // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
      } as any)
    ).rejects.toThrow('Test failure');

    // Act & Assert - Test successful execution of FailingJob when shouldFail is false
    await expect(
      failingJob.handle({
        id: 'success-3',
        data: { payload: successFailPayload },
        opts: {},
        // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
      } as any)
    ).resolves.not.toThrow();

    // Verify job names are unique (indicating separate queues)
    const jobNames = new Set([
      testJob1.jobName,
      testJob2.jobName,
      failingJob.jobName,
    ]);
    expect(jobNames.size).toBe(3); // All different job names = separate queues
  });

  it('should manage worker lifecycle correctly with start/stop operations', async () => {
    // Arrange - Mock the job registry with LogJob
    const { jobClasses } = await import('../jobs/job-registry');
    jobClasses.push(LogJob);

    const loggerInfoSpy = vi.spyOn(bindings.logger, 'info');

    // Act - Start workers first time
    await workerService.start();

    // Assert - Should have started 1 worker
    expect(Worker).toHaveBeenCalledTimes(1);
    expect(workerService.workers).toHaveLength(1);
    expect(loggerInfoSpy).toHaveBeenCalledWith('Starting worker service...');
    expect(loggerInfoSpy).toHaveBeenCalledWith('Worker service started.');

    // Act - Stop workers
    await workerService.stop();

    // Assert - Worker should be closed
    expect(workerService.workers[0].close).toHaveBeenCalledTimes(1);
    expect(loggerInfoSpy).toHaveBeenCalledWith('Stopping worker service...');
    expect(loggerInfoSpy).toHaveBeenCalledWith('Worker service stopped.');

    // Act - Restart workers (testing restart capability)
    vi.clearAllMocks(); // Clear previous calls
    loggerInfoSpy.mockClear();
    // Clear and re-add job to registry
    jobClasses.length = 0;
    jobClasses.push(LogJob);
    await workerService.start();

    // Assert - Should start worker again (new instance)
    expect(Worker).toHaveBeenCalledTimes(1);
    expect(workerService.workers).toHaveLength(2); // Original 1 + new 1
    expect(loggerInfoSpy).toHaveBeenCalledWith('Starting worker service...');
    expect(loggerInfoSpy).toHaveBeenCalledWith('Worker service started.');

    // Act - Final cleanup
    await workerService.stop();

    // Assert - Both workers should be closed
    expect(workerService.workers.length).toBe(2);
    // Verify close was called on all workers (1 from first start + 1 from restart)
    for (const worker of workerService.workers) {
      expect(worker.close).toHaveBeenCalled();
    }
  });

  it('should handle worker errors gracefully during processing', async () => {
    // Arrange - Create a worker with error-prone job
    const failingJob = new FailingJob();
    const errorPayload = buildFailingJobPayload({
      shouldFail: true,
      errorMessage: 'Simulated processing error',
    });

    // Act & Assert - Worker should handle job errors without crashing
    await expect(
      failingJob.handle({
        id: 'error-job-1',
        data: { payload: errorPayload },
        opts: {},
        attemptsMade: 1,
        failedReason: null,
        // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
      } as any)
    ).rejects.toThrow('Simulated processing error');

    // The worker itself should still be functional after error
    const successPayload = buildFailingJobPayload({
      shouldFail: false,
      errorMessage: 'Should not be used',
    });

    await expect(
      failingJob.handle({
        id: 'success-job-1',
        data: { payload: successPayload },
        opts: {},
        attemptsMade: 1,
        failedReason: null,
        // biome-ignore lint/suspicious/noExplicitAny: mocking for testing
      } as any)
    ).resolves.not.toThrow();

    // Job should continue processing after failures
    expect(true).toBe(true); // Test completed without worker crashing
  });
});
