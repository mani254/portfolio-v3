import { Inject, Injectable, Logger } from '@nestjs/common';
import { UserRepository } from '@org/dal';
import { Redis } from 'ioredis';
import { REDIS_CLIENT, REDIS_KEY_PREFIX } from './redis.constants';

@Injectable()
export class RedisPresenceService {
  private readonly logger = new Logger(RedisPresenceService.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly userRepository: UserRepository,
  ) {}

  /**
   * Set user status to ONLINE when a socket or REST auth occurs.
   * Supports multi-device tracking (increments active socket count).
   */
  async setUserOnline(userId: string, socketId?: string): Promise<void> {
    if (this.redis.status === 'ready') {
      try {
        const userSocketsKey = `${REDIS_KEY_PREFIX.USER_SOCKETS_PREFIX}${userId}:sockets`;
        const heartbeatKey = `${REDIS_KEY_PREFIX.HEARTBEAT_PREFIX}${userId}`;

        if (socketId) {
          await this.redis.sadd(userSocketsKey, socketId);
        }
        await this.redis.sadd(REDIS_KEY_PREFIX.ONLINE_USERS_SET, userId);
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

  /**
   * Set user status to OFFLINE when socket disconnects or REST logout occurs.
   * Decrements multi-device socket count.
   */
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
          await this.redis.srem(REDIS_KEY_PREFIX.ONLINE_USERS_SET, userId);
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

  /**
   * Refresh presence heartbeat TTL
   */
  async heartbeat(userId: string): Promise<void> {
    try {
      const heartbeatKey = `${REDIS_KEY_PREFIX.HEARTBEAT_PREFIX}${userId}`;
      await this.redis.set(heartbeatKey, 'active', 'EX', 60);
      await this.redis.sadd(REDIS_KEY_PREFIX.ONLINE_USERS_SET, userId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error refreshing heartbeat for [${userId}]: ${msg}`);
    }
  }

  /**
   * Fast O(1) check if user is online in Redis
   */
  async isUserOnline(userId: string): Promise<boolean> {
    try {
      const isMember = await this.redis.sismember(
        REDIS_KEY_PREFIX.ONLINE_USERS_SET,
        userId,
      );
      return isMember === 1;
    } catch {
      return false;
    }
  }

  /**
   * Instant lookup of all currently online user IDs from Redis
   */
  async getOnlineUserIds(): Promise<string[]> {
    try {
      if (this.redis.status !== 'ready') return [];
      return await this.redis.smembers(REDIS_KEY_PREFIX.ONLINE_USERS_SET);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Error fetching online user IDs from Redis: ${msg}`);
      return [];
    }
  }

  async getOnlineUsersCount(): Promise<number> {
    try {
      if (this.redis.status !== 'ready') return 0;
      return await this.redis.scard(REDIS_KEY_PREFIX.ONLINE_USERS_SET);
    } catch {
      return 0;
    }
  }
}
