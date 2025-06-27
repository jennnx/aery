import { AppError } from './errors';

/**
 * Result type for safe operations - Either success with data or failure with AppError
 * @template T - The type of the success value
 */
export type Safe<T> = [true, T] | [false, AppError];

/**
 * Wraps sync/async operations to catch errors and return a tuple result.
 * Converts any thrown errors to AppError instances for consistent error handling.
 *
 * @template T - The type of the value returned on success
 * @param {Function | Promise} promiseOrFunction - Sync function or async promise to wrap
 * @returns {Safe<T> | Promise<Safe<T>>} Tuple of [success, value] or [false, error]
 *
 * @example
 * // Sync usage
 * const [ok, data] = safe(() => JSON.parse(jsonString));
 *
 * @example
 * // Async usage
 * const [ok, user] = await safe(prisma.user.findFirst());
 */
export function safe<T>(fn: () => T): Safe<T>;
export function safe<T>(promise: Promise<T>): Promise<Safe<T>>;
export function safe<T>(
  promiseOrFunction: Promise<T> | (() => T)
): Safe<T> | Promise<Safe<T>> {
  if (typeof promiseOrFunction === 'function') {
    return safeParse(promiseOrFunction);
  }

  return safeParseAsync(promiseOrFunction);
}

/**
 * Internal async handler for promises
 * @private
 */
async function safeParseAsync<T>(promise: Promise<T>): Promise<Safe<T>> {
  try {
    const res = await promise;
    return [true, res];
  } catch (error) {
    return [
      false,
      error instanceof AppError ? error : AppError.fromUnknown(error),
    ];
  }
}

/**
 * Internal sync handler for functions
 * @private
 */
function safeParse<T>(fn: () => T): Safe<T> {
  try {
    const res = fn();
    return [true, res];
  } catch (error) {
    return [
      false,
      error instanceof AppError ? error : AppError.fromUnknown(error),
    ];
  }
}
