import { Inject, Injectable, Logger } from '@nestjs/common';
import { UserRepository } from '@org/dal';
import { Redis } from 'ioredis';
import { REDIS_CLIENT, REDIS_KEY_PREFIX } from './redis.constants';

const ONLINE_TTL_MS = 60_000;

@Injectable()
export class RedisPresenceService {
  private readonly logger = new Logger(RedisPresenceService.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly userRepository: UserRepository,
  ) {}

  private get onlineZsetKey(): string {
    return `${REDIS_KEY_PREFIX.ONLINE_USERS_SET}:zset`;
  }

  async setUserOnline(userId: string, socketId?: string): Promise<void> {
    if (this.redis.status === 'ready') {
      try {
        const userSocketsKey = `${REDIS_KEY_PREFIX.USER_SOCKETS_PREFIX}${userId}:sockets`;
        const heartbeatKey = `${REDIS_KEY_PREFIX.HEARTBEAT_PREFIX}${userId}`;
        const expiresAt = Date.now() + ONLINE_TTL_MS;

        if (socketId) {
          await this.redis.sadd(userSocketsKey, socketId);
          await this.redis.expire(userSocketsKey, 3600);
        }
        await this.redis.zadd(this.onlineZsetKey, expiresAt, userId);
        await this.redis.set(heartbeatKey, 'active', 'EX', 60);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        this.logger.warn(`Redis setUserOnline fallback for [${userId}]: ${msg}`);
      }
    }

    try {
      await this.userRepository.setOnlineStatus(userId, true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Mongo setUserOnline failed for [${userId}]: ${msg}`);
    }
  }

  async setUserOffline(userId: string, socketId?: string): Promise<void> {
    let remainingSockets = 0;

    if (this.redis.status === 'ready') {
      try {
        const userSocketsKey = `${REDIS_KEY_PREFIX.USER_SOCKETS_PREFIX}${userId}:sockets`;
        const heartbeatKey = `${REDIS_KEY_PREFIX.HEARTBEAT_PREFIX}${userId}`;

        if (socketId) {
          await this.redis.srem(userSocketsKey, socketId);
        }

        remainingSockets = await this.redis.scard(userSocketsKey);

        if (remainingSockets === 0) {
          await this.redis.zrem(this.onlineZsetKey, userId);
          await this.redis.del(heartbeatKey);
          await this.redis.del(userSocketsKey);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        this.logger.warn(`Redis setUserOffline fallback for [${userId}]: ${msg}`);
      }
    }

    if (remainingSockets === 0) {
      try {
        await this.userRepository.setOnlineStatus(userId, false);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Mongo setUserOffline failed for [${userId}]: ${msg}`);
      }
    }
  }

  async heartbeat(userId: string): Promise<void> {
    if (this.redis.status !== 'ready') return;
    try {
      const heartbeatKey = `${REDIS_KEY_PREFIX.HEARTBEAT_PREFIX}${userId}`;
      const expiresAt = Date.now() + ONLINE_TTL_MS;
      await this.redis.set(heartbeatKey, 'active', 'EX', 60);
      await this.redis.zadd(this.onlineZsetKey, expiresAt, userId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error refreshing heartbeat for [${userId}]: ${msg}`);
    }
  }

  async isUserOnline(userId: string): Promise<boolean> {
    if (this.redis.status !== 'ready') return false;
    try {
      const score = await this.redis.zscore(this.onlineZsetKey, userId);
      if (score === null) return false;
      return Number(score) > Date.now();
    } catch {
      return false;
    }
  }

  private async pruneExpired(): Promise<void> {
    await this.redis.zremrangebyscore(this.onlineZsetKey, '-inf', Date.now());
  }

  async getOnlineUserIds(): Promise<string[]> {
    if (this.redis.status !== 'ready') return [];
    try {
      await this.pruneExpired();
      return await this.redis.zrange(this.onlineZsetKey, 0, -1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching online user IDs from Redis: ${msg}`);
      return [];
    }
  }

  async getOnlineUsersCount(): Promise<number> {
    if (this.redis.status !== 'ready') return 0;
    try {
      await this.pruneExpired();
      return await this.redis.zcard(this.onlineZsetKey);
    } catch {
      return 0;
    }
  }
}
