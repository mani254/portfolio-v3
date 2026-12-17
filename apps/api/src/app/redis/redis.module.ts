import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { disconnectDatabase, UserRepository } from '@org/dal';
import type { Redis } from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { redisProvider } from './redis.provider';
import { RedisPresenceService } from './redis-presence.service';

@Global()
@Module({
  providers: [
    redisProvider,
    RedisPresenceService,
    {
      provide: UserRepository,
      useFactory: () => new UserRepository(),
    },
  ],
  exports: [REDIS_CLIENT, RedisPresenceService],
})
export class RedisModule implements OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async onModuleDestroy(): Promise<void> {
    try {
      if (this.redis.status !== 'end') {
        await this.redis.quit();
      }
    } catch {
      this.redis.disconnect();
    }
    await disconnectDatabase().catch(() => undefined);
  }
}
