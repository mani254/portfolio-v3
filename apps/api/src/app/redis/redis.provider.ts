import { Logger, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';

const logger = new Logger('RedisProvider');

export const redisProvider: Provider = {
  provide: REDIS_CLIENT,
  inject: [ConfigService],
  useFactory: (configService: ConfigService): Redis => {
    const host = configService.get<string>('redis.host') ?? 'localhost';
    const port = configService.get<number>('redis.port') ?? 6379;
    const password = configService.get<string>('redis.password');
    const db = configService.get<number>('redis.db') ?? 0;

    let loggedOffline = false;
    const redis = new Redis({
      host,
      port,
      password: password || undefined,
      db,
      lazyConnect: true,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy(times) {
        if (times > 3) {
          return null;
        }
        return Math.min(times * 500, 2000);
      },
    });

    redis.on('connect', () => {
      loggedOffline = false;
      logger.log(
        `✅ Connected to Redis instance at ${host}:${port} (db: ${db})`,
      );
    });

    redis.on('error', (err) => {
      if (!loggedOffline) {
        loggedOffline = true;
        logger.warn(
          `Redis unavailable at ${host}:${port} (${err.message || 'offline'}). Operating with in-memory/DB fallbacks.`,
        );
      }
    });

    // Attempt non-blocking connection during bootstrap
    redis.connect().catch((err) => {
      logger.warn(
        `Initial Redis connection failed: ${err.message}. Retries active.`,
      );
    });

    return redis;
  },
};
