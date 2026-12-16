import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { UserEntity } from '@org/dal';
import type { ChatDto, ChatMessagesPage } from '@org/shared';
import { OptionalAuth, RateLimit } from '../../common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ChatService } from './chat.service';

@ApiTags('Portfolio AI Chat')
@OptionalAuth()
@RateLimit({ limit: 60, windowSeconds: 60, keyPrefix: 'chats' })
@Controller({ path: 'chats', version: '1' })
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  private resolveAuthorizedSessionId(
    sessionId?: string,
    user?: UserEntity,
  ): string {
    const trimmed = sessionId?.trim();
    if (!trimmed) {
      if (user) {
        return `user:${user._id}`;
      }
      throw new BadRequestException('sessionId is required');
    }

    if (trimmed.startsWith('user:')) {
      const targetUserId = trimmed.slice('user:'.length);
      if (!user || user._id !== targetUserId) {
        throw new ForbiddenException(
          'Access denied for this user chat session',
        );
      }
    }

    return trimmed;
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List chats for the current visitor or user session' })
  @ApiQuery({ name: 'sessionId', required: false, type: String })
  async listChats(
    @Query('sessionId') sessionId?: string,
    @CurrentUser() user?: UserEntity,
  ): Promise<ChatDto[]> {
    const authorizedSessionId = this.resolveAuthorizedSessionId(sessionId, user);
    return this.chatService.getSessionChats(authorizedSessionId);
  }

  @Get(':chatId/messages')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get cursor-paginated chat message history' })
  @ApiQuery({ name: 'sessionId', required: false, type: String })
  @ApiQuery({ name: 'cursor', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMessages(
    @Param('chatId') chatId: string,
    @Query('sessionId') sessionId?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: UserEntity,
  ): Promise<ChatMessagesPage> {
    const authorizedSessionId = this.resolveAuthorizedSessionId(sessionId, user);
    await this.chatService.verifyChatAccess(
      chatId,
      authorizedSessionId,
      user?._id,
    );
    const parsedLimit = limit !== undefined ? Number(limit) : 50;
    const safeLimit = Number.isFinite(parsedLimit) ? parsedLimit : 50;
    return this.chatService.getChatMessages(chatId, cursor, safeLimit);
  }
}
