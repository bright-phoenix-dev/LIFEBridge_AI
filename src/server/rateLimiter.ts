interface RateLimitConfig {
  windowMs: number;
  maxPerIp: number;
  maxGlobal: number;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  windowMs: 60_000,
  maxPerIp: 10,
  maxGlobal: 120,
};

/** In-memory sliding-window rate limiter enforcing per-IP and global caps. */
export class SlidingWindowRateLimiter {
  private readonly ipHits = new Map<string, number[]>();
  private globalHits: number[] = [];
  private readonly config: RateLimitConfig;

  public constructor(config: Partial<RateLimitConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /** Checks and records a request; returns whether it is allowed and Retry-After seconds. */
  public check(
    ip: string,
    now: number = Date.now(),
  ): {
    allowed: boolean;
    retryAfterSec: number;
  } {
    const cutoff = now - this.config.windowMs;
    this.globalHits = this.globalHits.filter((ts) => ts > cutoff);

    const hits = (this.ipHits.get(ip) ?? []).filter((ts) => ts > cutoff);
    if (this.globalHits.length >= this.config.maxGlobal || hits.length >= this.config.maxPerIp) {
      const oldest = hits[0] ?? this.globalHits[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.config.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    hits.push(now);
    this.ipHits.set(ip, hits);
    this.globalHits.push(now);
    return { allowed: true, retryAfterSec: 0 };
  }

  /** Resets limiter state (used in unit/integration tests). */
  public reset(): void {
    this.ipHits.clear();
    this.globalHits = [];
  }
}

/** Shared module-level rate limiter instance. */
export const analyzeRateLimiter = new SlidingWindowRateLimiter();
