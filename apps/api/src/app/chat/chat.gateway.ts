import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { UserRepository } from '@org/dal';
import { WS_EVENTS } from '@org/shared';
import { Server, Socket } from 'socket.io';
import { toWebHeaders } from '../../common';
import { AiService } from '../ai/ai.service';
import { auth } from '../auth/better-auth.config';
import { ChatService } from './chat.service';

interface ChatSocketIdentity {
  sessionId: string;
  userId?: string;
}

@WebSocketGateway({
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly chatService: ChatService,
    private readonly aiService: AiService,
    private readonly userRepository: UserRepository,
  ) {}

  private async resolveIdentity(
    client: Socket,
  ): Promise<ChatSocketIdentity | null> {
    const handshake = client.handshake;
    const rawSessionId =
      (handshake.auth?.['sessionId'] as string | undefined) ||
      (handshake.query?.['sessionId'] as string | undefined);
    const trimmedSessionId = rawSessionId?.trim();
    const rawAuthHeader = handshake.headers?.['authorization'];
    const headerToken =
      typeof rawAuthHeader === 'string'
        ? rawAuthHeader.replace(/^bearer\s+/i, '').trim()
        : undefined;
    const token =
      (typeof handshake.auth?.['token'] === 'string'
        ? handshake.auth['token'].trim()
        : undefined) ||
      headerToken ||
      (typeof handshake.query?.['token'] === 'string'
        ? handshake.query['token'].trim()
        : undefined);

    if (token || handshake.headers.cookie) {
      try {
        const headers = toWebHeaders(handshake.headers);
        if (token) {
          headers.set('authorization', `Bearer ${token}`);
        }
        const session = await auth.api.getSession({ headers });
        if (session?.user) {
          const user =
            (session.user.id
              ? await this.userRepository.findById(session.user.id)
              : null) ??
            (session.user.email
              ? await this.userRepository.findByEmail(session.user.email)
              : null);

          if (user) {
            const safeSession =
              trimmedSessionId && !trimmedSessionId.startsWith('user:')
                ? trimmedSessionId
                : `user:${user._id}`;
            return {
              sessionId: safeSession,
              userId: user._id,
            };
          }
        }
      } catch {
        // Invalid token/cookie — fall through only if an anonymous (non-user:) sessionId was sent
      }
    }

    // Never allow an unauthenticated client to claim a `user:*` session namespace
    if (trimmedSessionId && !trimmedSessionId.startsWith('user:')) {
      return { sessionId: trimmedSessionId };
    }

    return null;
  }

  async handleConnection(client: Socket): Promise<void> {
    const identity = await this.resolveIdentity(client);
    if (!identity) {
      client.emit(WS_EVENTS.WS_ERROR, {
        code: 'UNAUTHORIZED',
        message: 'A valid sessionId or auth token is required.',
      });
      client.disconnect(true);
      return;
    }

    client.data.chatIdentity = identity;
    this.logger.log(
      `Chat socket connected: ${client.id} (session: ${identity.sessionId})`,
    );
  }

  handleDisconnect(client: Socket): void {
    const identity = client.data.chatIdentity as ChatSocketIdentity | undefined;
    if (identity) {
      this.logger.log(
        `Chat socket disconnected: ${client.id} (session: ${identity.sessionId})`,
      );
    }
  }

  @SubscribeMessage(WS_EVENTS.CHAT_INIT)
  async handleInit(@ConnectedSocket() client: Socket) {
    const identity = client.data.chatIdentity as ChatSocketIdentity | undefined;
    if (!identity) {
      return { ok: false, error: 'UNAUTHORIZED' };
    }

    try {
      const chat = await this.chatService.findOrCreateAiChat(
        identity.sessionId,
        identity.userId,
      );
      await client.join(chat._id);

      const { messages } = await this.chatService.getChatMessages(chat._id, undefined, 50);
      client.emit(WS_EVENTS.CHAT_HISTORY, { chatId: chat._id, messages });
      return { ok: true, chatId: chat._id };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[chat:init] failed: ${msg}`);
      client.emit(WS_EVENTS.WS_ERROR, {
        code: 'CHAT_INIT_FAILED',
        message: 'Could not initialize chat.',
      });
      return { ok: false, error: 'CHAT_INIT_FAILED' };
    }
  }

  @SubscribeMessage(WS_EVENTS.CHAT_CLEAR)
  async handleClear(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { chatId?: string } | null | undefined,
  ) {
    const identity = client.data.chatIdentity as ChatSocketIdentity | undefined;
    const chatId =
      payload && typeof payload.chatId === 'string' ? payload.chatId.trim() : '';
    if (!identity || !chatId) {
      return { ok: false, error: 'UNAUTHORIZED' };
    }

    try {
      const cleared = await this.chatService.clearChat(
        chatId,
        identity.sessionId,
      );
      if (!cleared) {
        return { ok: false, error: 'CHAT_NOT_FOUND' };
      }

      client.to(chatId).emit(WS_EVENTS.CHAT_CLEARED, {
        chatId,
      });
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[chat:clear] failed: ${msg}`);
      return { ok: false, error: 'CHAT_CLEAR_FAILED' };
    }
  }

  @SubscribeMessage(WS_EVENTS.CHAT_MESSAGE)
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload:
      | {
          chatId?: string;
          content?: string;
          contentType?: 'text' | 'markdown' | 'image' | 'file' | 'code';
          clientId?: string;
        }
      | null
      | undefined,
  ) {
    const identity = client.data.chatIdentity as ChatSocketIdentity | undefined;
    if (!identity) {
      return { ok: false, error: 'UNAUTHORIZED' };
    }

    if (!payload || typeof payload !== 'object') {
      return { ok: false, error: 'INVALID_PAYLOAD' };
    }

    const chatId = typeof payload.chatId === 'string' ? payload.chatId.trim() : '';
    const content = typeof payload.content === 'string' ? payload.content : '';
    const allowedContentTypes = new Set([
      'text',
      'markdown',
      'image',
      'file',
      'code',
    ] as const);
    const contentType =
      payload.contentType && allowedContentTypes.has(payload.contentType)
        ? payload.contentType
        : 'text';
    const clientId =
      typeof payload.clientId === 'string' ? payload.clientId : undefined;

    if (!chatId) {
      return { ok: false, error: 'CHAT_NOT_FOUND' };
    }

    try {
      const burst = await this.chatService.checkBurstRateLimit(
        identity.sessionId,
        20,
      );
      if (!burst.allowed) {
        const message = `Slow down! Please wait ${Math.ceil(burst.retryAfterSec)}s before sending another message.`;
        client.emit(WS_EVENTS.WS_ERROR, { code: 'RATE_LIMITED', message });
        return {
          ok: false,
          error: 'RATE_LIMITED',
          retryAfterSec: burst.retryAfterSec,
          message,
        };
      }

      const chat = await this.chatService.findChatByIdAndSession(
        chatId,
        identity.sessionId,
      );
      if (!chat) {
        client.emit(WS_EVENTS.WS_ERROR, {
          code: 'CHAT_NOT_FOUND',
          message: 'Chat not found or access denied.',
        });
        return { ok: false, error: 'CHAT_NOT_FOUND' };
      }

      if (chat.type === 'ai_assistant') {
        const daily = await this.chatService.checkDailyAiLimit(
          identity.sessionId,
          50,
        );
        if (!daily.allowed) {
          const hours = Math.ceil(daily.retryAfterSec / 3600);
          const message = `Daily limit reached (50 messages). Please try again in ${hours} hours or leave your contact details so Manikanta can reach out!`;
          client.emit(WS_EVENTS.WS_ERROR, {
            code: 'DAILY_LIMIT_EXCEEDED',
            message,
          });
          return {
            ok: false,
            error: 'DAILY_LIMIT_EXCEEDED',
            retryAfterSec: daily.retryAfterSec,
            message,
          };
        }
      }

      const trimmed = content?.trim();
      if (!trimmed) {
        client.emit(WS_EVENTS.WS_ERROR, {
          code: 'EMPTY_MESSAGE',
          message: 'Message cannot be empty.',
        });
        return { ok: false, error: 'EMPTY_MESSAGE' };
      }
      if (trimmed.length > 32_000) {
        client.emit(WS_EVENTS.WS_ERROR, {
          code: 'MESSAGE_TOO_LONG',
          message: 'Message exceeds maximum length.',
        });
        return { ok: false, error: 'MESSAGE_TOO_LONG' };
      }
      if (chat.status !== 'open') {
        client.emit(WS_EVENTS.WS_ERROR, {
          code: 'CHAT_CLOSED',
          message: 'This chat is closed.',
        });
        return { ok: false, error: 'CHAT_CLOSED' };
      }

      const userMessage = await this.chatService.persistMessage({
        chatId,
        sessionId: identity.sessionId,
        role: 'user',
        contentType,
        content: trimmed,
        status: 'sent',
      });

      client.to(chatId).emit(WS_EVENTS.CHAT_MESSAGE_NEW, {
        ...userMessage,
        clientId,
      });

      if (chat.type === 'ai_assistant') {
        void this.processAiReply(
          chatId,
          identity.sessionId,
          trimmed,
          chat.aiModel ?? 'llama-3.1-8b-instant',
        );
      }

      return { ok: true, messageId: userMessage._id };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[chat:message] failed: ${msg}`);
      client.emit(WS_EVENTS.WS_ERROR, {
        code: 'MESSAGE_FAILED',
        message: 'Could not send message.',
      });
      return { ok: false, error: 'MESSAGE_FAILED' };
    }
  }

  private async processAiReply(
    chatId: string,
    sessionId: string,
    content: string,
    aiModel: string,
  ): Promise<void> {
    let acquired = false;
    try {
      acquired = await this.chatService.acquireAiLock(chatId);
      if (!acquired) {
        this.server.to(chatId).emit(WS_EVENTS.WS_ERROR, {
          code: 'AI_BUSY',
          message: 'Jarvis is still finishing the previous response.',
        });
        return;
      }

      this.server.to(chatId).emit(WS_EVENTS.CHAT_AI_THINKING, {
        chatId,
        isThinking: true,
      });

      const streamId = `ai_${Date.now()}`;
      let isFirstChunk = true;

      const fullResponse = await this.aiService.generateAIResponse(
        content,
        aiModel,
        chatId,
        (delta) => {
          if (isFirstChunk) {
            this.server.to(chatId).emit(WS_EVENTS.CHAT_AI_THINKING, {
              chatId,
              isThinking: false,
            });
            isFirstChunk = false;
          }
          this.server.to(chatId).emit(WS_EVENTS.CHAT_AI_CHUNK, {
            chatId,
            messageId: streamId,
            delta,
          });
        },
      );

      const aiMessage = await this.chatService.persistMessage({
        chatId,
        sessionId,
        role: 'assistant',
        contentType: 'markdown',
        content: fullResponse,
        status: 'delivered',
        aiMetadata: { model: aiModel },
      });

      this.server.to(chatId).emit(WS_EVENTS.CHAT_AI_THINKING, {
        chatId,
        isThinking: false,
      });
      this.server.to(chatId).emit(WS_EVENTS.CHAT_AI_DONE, {
        chatId,
        messageId: aiMessage._id,
        streamId,
        content: fullResponse,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[chat:ai] generation error: ${msg}`);
      this.server.to(chatId).emit(WS_EVENTS.CHAT_AI_THINKING, {
        chatId,
        isThinking: false,
      });
      this.server.to(chatId).emit(WS_EVENTS.CHAT_AI_ERROR, { chatId });
    } finally {
      if (acquired) {
        await this.chatService.releaseAiLock(chatId);
      }
    }
  }

  @SubscribeMessage(WS_EVENTS.CHAT_TYPING)
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { chatId?: string; isTyping?: boolean } | null | undefined,
  ): void {
    const identity = client.data.chatIdentity as ChatSocketIdentity | undefined;
    const chatId =
      payload && typeof payload.chatId === 'string' ? payload.chatId.trim() : '';
    if (!identity || !chatId || !client.rooms.has(chatId)) return;

    client.to(chatId).emit(WS_EVENTS.CHAT_TYPING, {
      chatId,
      sessionId: identity.sessionId,
      isTyping: Boolean(payload?.isTyping),
    });
  }
}
