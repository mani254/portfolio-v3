import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../../app/redis/redis.constants';
import {
  RATE_LIMIT_KEY,
  type RateLimitOptions,
} from '../decorators/rate-limit.decorator';

interface MemoryBucket {
  count: number;
  resetAtMs: number;
}

const ATOMIC_INCR_WITH_TTL_LUA = `
local current = redis.call('INCR', KEYS[1])
local ttl = redis.call('TTL', KEYS[1])
if current == 1 or ttl < 0 then
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
  ttl = tonumber(ARGV[1])
end
return { current, ttl }
`;

/**
 * Distributed Redis-backed HTTP rate limiter with an automatic in-memory fallback
 * if Redis is unavailable. Only enforces routes decorated with `@RateLimit(...)`.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger(RateLimitGuard.name);
  private readonly memoryBuckets = new Map<string, MemoryBucket>();

  constructor(
    private readonly reflector: Reflector,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions | undefined>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!options) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<
      FastifyRequest & { user?: { _id?: string } }
    >();
    const reply = http.getResponse<FastifyReply>();

    const prefix =
      options.keyPrefix ||
      `${context.getClass().name}:${context.getHandler().name}`;
    const clientIp = request.ip || 'unknown';
    const actor = request.user?._id ? `u:${request.user._id}` : `ip:${clientIp}`;
    const windowIdx = Math.floor(Date.now() / (options.windowSeconds * 1000));
    const bucketKey = `http_rl:${prefix}:${actor}:${windowIdx}`;

    const { count, resetAfterSec } = await this.incrementBucket(
      bucketKey,
      options.windowSeconds,
    );

    const remaining = Math.max(0, options.limit - count);
    reply.header('X-RateLimit-Limit', String(options.limit));
    reply.header('X-RateLimit-Remaining', String(remaining));

    if (count > options.limit) {
      const retryAfter = Math.max(1, Math.ceil(resetAfterSec));
      reply.header('Retry-After', String(retryAfter));
      throw new HttpException(
        `Too many requests. Please try again in ${retryAfter} seconds.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private async incrementBucket(
    key: string,
    windowSeconds: number,
  ): Promise<{ count: number; resetAfterSec: number }> {
    if (this.redis.status === 'ready') {
      try {
        const res = (await this.redis.eval(
          ATOMIC_INCR_WITH_TTL_LUA,
          1,
          key,
          String(windowSeconds + 2),
        )) as [number, number];
        const count = Number(res?.[0] ?? 1);
        const ttl = Number(res?.[1] ?? windowSeconds);

        return {
          count,
          resetAfterSec: ttl > 0 ? ttl : windowSeconds,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Redis rate limit fallback to memory: ${msg}`);
      }
    }

    const now = Date.now();
    if (this.memoryBuckets.size > 5000) {
      for (const [k, v] of this.memoryBuckets.entries()) {
        if (v.resetAtMs <= now) this.memoryBuckets.delete(k);
      }
    }

    const existing = this.memoryBuckets.get(key);
    if (!existing || existing.resetAtMs <= now) {
      const resetAtMs = now + windowSeconds * 1000;
      this.memoryBuckets.set(key, { count: 1, resetAtMs });
      return { count: 1, resetAfterSec: windowSeconds };
    }

    existing.count += 1;
    return {
      count: existing.count,
      resetAfterSec: Math.max(1, (existing.resetAtMs - now) / 1000),
    };
  }
}
