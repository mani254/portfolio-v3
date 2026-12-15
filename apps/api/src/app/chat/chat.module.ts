import { Module } from '@nestjs/common';
import {
  ChatRepository,
  MessageRepository,
  UserRepository,
} from '@org/dal';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';

@Module({
  controllers: [ChatController],
  providers: [
    ChatService,
    ChatGateway,
    {
      provide: ChatRepository,
      useFactory: () => new ChatRepository(),
    },
    {
      provide: MessageRepository,
      useFactory: () => new MessageRepository(),
    },
    {
      provide: UserRepository,
      useFactory: () => new UserRepository(),
    },
  ],
  exports: [ChatService],
})
export class ChatModule {}
