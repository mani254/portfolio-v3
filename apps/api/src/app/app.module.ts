import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { ConfigModule } from '../config/config.module';
import {
  HttpExceptionFilter,
  LoggerModule,
  LoggingInterceptor,
  RateLimitGuard,
  TransformInterceptor,
} from '../common';

import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { AuthGuard } from './auth/guards/auth.guard';
import { RedisModule } from './redis/redis.module';
import { WebSocketModule } from './websocket/websocket.module';
import { UserModule } from './user/user.module';
import { AiModule } from './ai/ai.module';
import { ChunksModule } from './chunks/chunks.module';
import { ChatModule } from './chat/chat.module';
import { ContactModule } from './contact/contact.module';

@Module({
  imports: [
    // Infrastructure (always first)
    ConfigModule,
    LoggerModule,

    // Feature modules
    HealthModule,
    AuthModule,
    RedisModule,
    WebSocketModule,
    UserModule,
    AiModule,
    ChunksModule,
    ChatModule,
    ContactModule,
  ],
  providers: [
    // Global exception filter — formats all errors to ApiErrorResponse
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    // Global logging interceptor — logs method + url + duration
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    // Global transform interceptor — wraps responses in ApiSuccessResponse
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    // Global auth guard — @Public() and @OptionalAuth() control access
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    // Global rate limit guard — enforces @RateLimit(...) metadata
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
})
export class AppModule {}
