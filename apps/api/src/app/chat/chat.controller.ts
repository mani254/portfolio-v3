import { Controller, Get, HttpCode, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ChatDto, ChatMessagesPage } from '@org/shared';
import { Public } from '../auth/decorators/public.decorator';
import { ChatService } from './chat.service';

@ApiTags('Portfolio AI Chat')
@Public()
@Controller({ path: 'chats', version: '1' })
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List chats for the current visitor or user session' })
  @ApiQuery({ name: 'sessionId', required: true, type: String })
  async listChats(@Query('sessionId') sessionId: string): Promise<ChatDto[]> {
    return this.chatService.getSessionChats(sessionId);
  }

  @Get(':chatId/messages')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get cursor-paginated chat message history' })
  @ApiQuery({ name: 'cursor', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMessages(
    @Param('chatId') chatId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
  ): Promise<ChatMessagesPage> {
    return this.chatService.getChatMessages(chatId, cursor, limit);
  }
}
