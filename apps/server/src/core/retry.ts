export type RetryOptions = {
  /**
   * The maximum number of retries to perform after the initial attempt.
   * For example, `retries = 1` will run the operation **up to two times**
   * (initial attempt + 1 retry).
   */
  retries: number;

  /**
   * Base delay in milliseconds before the first retry. Subsequent retries
   * increase linearly (delay * attempt).
   * Defaults to `0` (no delay).
   */
  delayMs?: number;

  /**
   * Optional pino-compatible logger to record retry attempts.
   */
  logger?: import('pino').Logger;
};

/**
 * Execute an async operation with simple retry semantics.
 *
 * The operation is invoked immediately. If it throws, the function waits
 * `delayMs * attempt` milliseconds (where the first retry is attempt = 1)
 * before trying again, until the maximum number of retries is reached.
 *
 * If all attempts fail, the last error is re-thrown.
 */
export async function retry<T>(
  operation: () => Promise<T>,
  { retries, delayMs = 0, logger }: RetryOptions
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      attempt += 1;
      return await operation();
    } catch (error) {
      if (attempt > retries) {
        // No more retries left — re-throw the last error
        throw error;
      }

      logger?.warn(
        {
          attempt,
          retries,
          error: error instanceof Error ? error.message : error,
        },
        'Retryable operation failed, will retry'
      );

      // Optional delay before the next attempt
      if (delayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
      }
    }
  }
}
