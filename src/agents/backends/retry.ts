/** Exponential backoff delays (ms): 3s -> 6s -> 12s -> 24s. */
export const RETRY_DELAYS = [3_000, 6_000, 12_000, 24_000];

/**
 * Run `fn`, retrying on thrown error with doubling backoff. Total attempts is
 * delays.length + 1; the last error is re-thrown if every attempt fails.
 */
export async function withRetry<T>(
  label: string,
  fn: () => Promise<T>,
  delays: number[] = RETRY_DELAYS
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt === delays.length) break;
      const wait = delays[attempt];
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(
        `[${label}] attempt ${attempt + 1} failed: ${msg.slice(0, 120)} - retrying in ${wait / 1000}s`
      );
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw lastErr;
}
