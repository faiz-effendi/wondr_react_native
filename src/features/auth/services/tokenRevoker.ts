import { ApiError } from '@/lib/http/httpClient';
import { logoutCustomer } from '../api/customerAuthApi';

/** Delays between attempts while a revocation keeps failing; the last one repeats. */
const RETRY_MS = [5_000, 15_000, 60_000, 120_000];

/** A failed revocation is retried unless the server can never accept the request (4xx other than 408/429). */
function isPermanentFailure(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    err.status >= 400 &&
    err.status < 500 &&
    err.status !== 408 &&
    err.status !== 429
  );
}

/**
 * Revokes refresh tokens on the server in the background and retries while the device is offline.
 * Memory only: a token is never written back to the device after logout.
 */
export class TokenRevoker {
  private pending = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private attempt = 0;
  private running = false;
  /** Another flush was asked for while one was running. */
  private runAgain = false;

  revoke(token: string): void {
    this.pending.add(token);
    this.attempt = 0;
    void this.flush();
  }

  /** Tries the leftovers now instead of waiting for the timer. */
  retry(): void {
    if (this.pending.size > 0) void this.flush();
  }

  private async flush(): Promise<void> {
    if (this.running) {
      this.runAgain = true;
      return;
    }
    this.running = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    let failed = false;
    try {
      do {
        this.runAgain = false;
        for (const token of [...this.pending]) {
          try {
            // POST /wondr/auth/logout is idempotent and answers { revoked: true } even for an unknown token.
            await logoutCustomer(token);
            this.pending.delete(token);
          } catch (err) {
            if (isPermanentFailure(err)) this.pending.delete(token);
            else failed = true;
          }
        }
      } while (this.runAgain);
    } finally {
      this.running = false;
    }
    if (failed && this.pending.size > 0) {
      const delay = RETRY_MS[Math.min(this.attempt, RETRY_MS.length - 1)] ?? 120_000;
      this.attempt += 1;
      this.timer = setTimeout(() => {
        this.timer = null;
        void this.flush();
      }, delay);
    }
  }
}
