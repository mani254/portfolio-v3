import { INestApplicationContext, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { Redis } from 'ioredis';
import { Server, ServerOptions } from 'socket.io';

export class RedisIoAdapter extends IoAdapter {
  protected override readonly logger = new Logger(RedisIoAdapter.name);
  private adapterConstructor?: ReturnType<typeof createAdapter>;

  constructor(
    app: INestApplicationContext,
    private readonly configService: ConfigService,
  ) {
    super(app);
  }

  async connectToRedis(): Promise<void> {
    const host = this.configService.get<string>('redis.host') ?? 'localhost';
    const port = this.configService.get<number>('redis.port') ?? 6379;
    const password = this.configService.get<string>('redis.password');
    const db = this.configService.get<number>('redis.db') ?? 0;

    const pubClient = new Redis({
      host,
      port,
      password: password || undefined,
      db,
      lazyConnect: true,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });

    const subClient = pubClient.duplicate({
      lazyConnect: true,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });

    // Attach no-op error handlers so failed offline probes never emit unhandled error events.
    pubClient.on('error', () => undefined);
    subClient.on('error', () => undefined);

    try {
      await Promise.all([pubClient.connect(), subClient.connect()]);
      this.adapterConstructor = createAdapter(pubClient, subClient);
      this.logger.log(
        `✅ Redis WebSocket Pub/Sub Adapter initialized at ${host}:${port}`,
      );
    } catch (err: unknown) {
      pubClient.disconnect();
      subClient.disconnect();
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.warn(
        `Failed to initialize Redis Pub/Sub Adapter: ${msg}. Falling back to in-memory adapter.`,
      );
    }
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const rawCors = this.configService.get<string>('app.corsOrigin') ?? '*';
    const origin =
      rawCors === '*'
        ? true
        : rawCors
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean);

    const server = super.createIOServer(port, {
      ...options,
      cors: {
        origin,
        credentials: true,
      },
    });

    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }

    return server;
  }
}
