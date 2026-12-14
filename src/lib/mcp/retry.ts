/**
 * One retry for database reads that fail for a passing reason, such as the
 * database waking up after a quiet spell (an upstream 503 or a dropped
 * connection). Errors that would fail again the same way (bad input, missing
 * function, permission) are returned at once.
 */

export interface DbResult<T> {
  data: T | null;
  error: unknown;
  status?: number;
}

/** True for a failure that is likely to pass: no response, a timeout, or a 5xx. */
export function isTransient(status: number | undefined): boolean {
  return status === undefined || status === 0 || status === 408 || status >= 500;
}

export interface RetryOptions {
  /** Total tries, including the first. Default 2. */
  attempts?: number;
  /** Wait before each retry, in milliseconds. Default 400. */
  delayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Runs `run` and, when it fails with a transient error, runs it again. `run`
 * must build a fresh request each time so each try gets its own timeout.
 * Anything `run` throws is passed on, not retried.
 */
export async function withRetry<T>(run: () => PromiseLike<DbResult<T>>, options: RetryOptions = {}): Promise<DbResult<T>> {
  const attempts = Math.max(1, options.attempts ?? 2);
  const delayMs = options.delayMs ?? 400;
  const sleep = options.sleep ?? wait;
  let result = await run();
  for (let tried = 1; tried < attempts && result.error && isTransient(result.status); tried++) {
    await sleep(delayMs);
    result = await run();
  }
  return result;
}
