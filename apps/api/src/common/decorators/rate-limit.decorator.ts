import { SetMetadata } from '@nestjs/common';

export interface RateLimitOptions {
  /** Maximum requests allowed within the window */
  limit: number;
  /** Time window duration in seconds */
  windowSeconds: number;
  /** Optional prefix to isolate rate-limit buckets per endpoint */
  keyPrefix?: string;
}

export const RATE_LIMIT_KEY = 'rateLimit';

/**
 * Enforces sliding/fixed window HTTP rate limiting via RateLimitGuard.
 */
export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);
