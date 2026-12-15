import { Global, Module } from '@nestjs/common';
import { MessageRepository } from '@org/dal';
import { AiService } from './ai.service';

@Global()
@Module({
  providers: [
    AiService,
    {
      provide: MessageRepository,
      useFactory: () => new MessageRepository(),
    },
  ],
  exports: [AiService],
})
export class AiModule {}
