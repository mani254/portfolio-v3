import {
  Controller,
  Get,
  Inject,
  UseGuards,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import {
  ChatRepository,
  getDatabaseConnection,
  MessageRepository,
  UserRepository,
} from '@org/dal';
import type { ServiceHealthEntry, SystemMonitoringOverview } from '@org/shared';
import type { Redis } from 'ioredis';
import { AiService } from '../ai/ai.service';
import { Public } from '../auth/decorators/public.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';
import { MailService } from '../mail/mail.service';
import { REDIS_CLIENT } from '../redis/redis.constants';
import { RedisPresenceService } from '../redis/redis-presence.service';
import { DatabaseHealthIndicator } from './indicators/database-health.indicator';

@ApiTags('health')
@Controller({ path: 'health', version: [VERSION_NEUTRAL, '1'] })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: DatabaseHealthIndicator,
    private readonly configService: ConfigService,
    private readonly aiService: AiService,
    private readonly mailService: MailService,
    private readonly redisPresenceService: RedisPresenceService,
    private readonly userRepository: UserRepository,
    private readonly chatRepository: ChatRepository,
    private readonly messageRepository: MessageRepository,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  /**
   * GET /api/v1/health & GET /api/health
   *
   * Returns API status and MongoDB connection state without requiring authentication.
   */
  @Public()
  @Get()
  @HealthCheck()
  @ApiOkResponse({ description: 'Service is healthy' })
  check() {
    return this.health.check([() => this.db.isHealthy('database')]);
  }

  /**
   * GET /api/v1/health/overview
   *
   * Admin-only deep system monitoring snapshot (DB, Redis, Vector Store, Mail, memory, counts).
   */
  @ApiBearerAuth('access-token')
  @UseGuards(AdminGuard)
  @Get('overview')
  @ApiOperation({ summary: 'Get detailed system health and runtime metrics (Admin)' })
  @ApiOkResponse({ description: 'Detailed system monitoring metrics' })
  async getOverview(): Promise<SystemMonitoringOverview> {
    const dbStart = Date.now();
    const conn = getDatabaseConnection();
    let dbReady = conn.readyState === 1;
    if (dbReady && conn.db) {
      try {
        await conn.db.admin().ping();
      } catch {
        dbReady = false;
      }
    }
    const database: ServiceHealthEntry = {
      name: 'MongoDB',
      status: dbReady ? 'up' : 'down',
      latencyMs: Date.now() - dbStart,
      details: dbReady ? 'Connected' : 'Disconnected',
    };

    const redisStart = Date.now();
    let redisEntry: ServiceHealthEntry;
    if (this.redis.status === 'ready') {
      try {
        await this.redis.ping();
        redisEntry = {
          name: 'Redis',
          status: 'up',
          latencyMs: Date.now() - redisStart,
          details: 'Connected (Pub/Sub & Cache)',
        };
      } catch (err: unknown) {
        redisEntry = {
          name: 'Redis',
          status: 'degraded',
          details: err instanceof Error ? err.message : 'Ping failed',
        };
      }
    } else {
      redisEntry = {
        name: 'Redis',
        status: 'degraded',
        details: `Fallback mode (${this.redis.status})`,
      };
    }

    const vectorMode = this.aiService.getVectorStoreMode();
    let vectorStore: ServiceHealthEntry;
    if (vectorMode === 'local') {
      vectorStore = {
        name: 'Vector Store',
        status: 'up',
        details: `Local store (${this.aiService.getLocalVectorStore().length} chunks)`,
      };
    } else {
      const chromaStart = Date.now();
      const chromaUp = await this.aiService.isChromaReachable();
      vectorStore = {
        name: 'ChromaDB',
        status: chromaUp ? 'up' : 'down',
        latencyMs: Date.now() - chromaStart,
        details: chromaUp
          ? `Collection "${this.aiService.getCollectionName()}"`
          : 'Unreachable',
      };
    }

    const mailConfigured = this.mailService.getIsConfigured();
    const mail: ServiceHealthEntry = {
      name: 'SMTP Mail',
      status: mailConfigured ? 'up' : 'degraded',
      details: mailConfigured ? 'Configured' : 'Credentials missing',
    };

    const [onlineUsersCount, totalUsersCount, totalChatsCount, totalMessagesCount] =
      await Promise.all([
        this.redisPresenceService.getOnlineUsersCount(),
        dbReady ? this.userRepository.countAll() : Promise.resolve(0),
        dbReady ? this.chatRepository.countAll() : Promise.resolve(0),
        dbReady ? this.messageRepository.countAll() : Promise.resolve(0),
      ]);

    const mem = process.memoryUsage();
    const overallStatus =
      database.status === 'down'
        ? 'down'
        : redisEntry.status !== 'up' ||
            vectorStore.status !== 'up' ||
            mail.status !== 'up'
          ? 'degraded'
          : 'up';

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      environment: this.configService.get<string>('app.nodeEnv') || 'development',
      memoryMb: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
      },
      services: {
        database,
        redis: redisEntry,
        vectorStore,
        mail,
      },
      metrics: {
        onlineUsersCount,
        totalUsersCount,
        totalChatsCount,
        totalMessagesCount,
      },
    };
  }
}
