import { describe, expect, it } from 'vitest';
import { SlidingWindowRateLimiter } from '../../src/server/rateLimiter.js';

describe('SlidingWindowRateLimiter', () => {
  it('enforces per-IP and global caps, returns Retry-After, and resets cleanly', () => {
    const limiter = new SlidingWindowRateLimiter({
      windowMs: 10_000,
      maxPerIp: 2,
      maxGlobal: 3,
    });

    expect(limiter.check('1.1.1.1', 1000)).toEqual({ allowed: true, retryAfterSec: 0 });
    expect(limiter.check('1.1.1.1', 2000)).toEqual({ allowed: true, retryAfterSec: 0 });

    const ipBlocked = limiter.check('1.1.1.1', 3000);
    expect(ipBlocked.allowed).toBe(false);
    expect(ipBlocked.retryAfterSec).toBeGreaterThanOrEqual(1);

    expect(limiter.check('2.2.2.2', 4000)).toEqual({ allowed: true, retryAfterSec: 0 });
    const globalBlocked = limiter.check('3.3.3.3', 5000);
    expect(globalBlocked.allowed).toBe(false);

    limiter.reset();
    expect(limiter.check('1.1.1.1', 5001)).toEqual({ allowed: true, retryAfterSec: 0 });
  });
});
