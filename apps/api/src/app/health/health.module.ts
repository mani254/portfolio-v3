import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import {
  ChatRepository,
  MessageRepository,
  UserRepository,
} from '@org/dal';
import { MailModule } from '../mail/mail.module';
import { HealthController } from './health.controller';
import { DatabaseHealthIndicator } from './indicators/database-health.indicator';

@Module({
  imports: [TerminusModule, MailModule],
  controllers: [HealthController],
  providers: [
    DatabaseHealthIndicator,
    { provide: UserRepository, useFactory: () => new UserRepository() },
    { provide: ChatRepository, useFactory: () => new ChatRepository() },
    { provide: MessageRepository, useFactory: () => new MessageRepository() },
  ],
})
export class HealthModule {}
