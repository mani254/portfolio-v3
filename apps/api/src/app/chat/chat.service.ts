import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  ChatRepository,
  MessageRepository,
  toChatDto,
  toMessageDto,
} from '@org/dal';
import type {
  ChatDto,
  ChatMessagesPage,
  CreateMessageInput,
  MessageDto,
} from '@org/shared';
import type { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.constants';

const WINDOW_SEC = 60;
const DAILY_WINDOW_SEC = 24 * 60 * 60;
const AI_LOCK_KEY = (chatId: string) => `ai:lock:${chatId}`;
const CHAT_HISTORY_KEY = (chatId: string) => `chat:history:${chatId}`;

export type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSec: number };

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly chatRepository: ChatRepository,
    private readonly messageRepository: MessageRepository,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async getSessionChats(sessionId: string): Promise<ChatDto[]> {
    if (!sessionId?.trim()) {
      throw new BadRequestException('sessionId is required');
    }
    const entities = await this.chatRepository.findBySessionId(sessionId);
    return entities.map(toChatDto);
  }

  async getChatMessages(
    chatId: string,
    cursor?: string,
    limit = 50,
  ): Promise<ChatMessagesPage> {
    const safeLimit = Number.isFinite(limit)
      ? Math.min(Math.max(1, Math.trunc(limit)), 100)
      : 50;
    const { messages, nextCursor } = await this.messageRepository.findByChatId(
      chatId,
      { cursor, limit: safeLimit },
    );
    return {
      messages: messages.map(toMessageDto),
      nextCursor,
    };
  }

  async verifyChatAccess(
    chatId: string,
    sessionId: string,
    userId?: string,
  ): Promise<ChatDto> {
    const chat = await this.chatRepository.findById(chatId);
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    const ownsBySession = chat.sessionId === sessionId;
    const ownsByUser = Boolean(userId && chat.userId === userId);
    if (!ownsBySession && !ownsByUser) {
      throw new ForbiddenException('You do not have access to this chat');
    }

    return toChatDto(chat);
  }

  async findOrCreateAiChat(
    sessionId: string,
    userId?: string,
  ): Promise<ChatDto> {
    const chat = await this.chatRepository.findOrCreateAiChat(
      sessionId,
      userId,
    );
    return toChatDto(chat);
  }

  async findChatByIdAndSession(
    chatId: string,
    sessionId: string,
  ): Promise<ChatDto | null> {
    const chat = await this.chatRepository.findByIdAndSession(chatId, sessionId);
    return chat ? toChatDto(chat) : null;
  }

  async clearChat(chatId: string, sessionId: string): Promise<boolean> {
    const chat = await this.chatRepository.findByIdAndSession(chatId, sessionId);
    if (!chat) return false;

    await this.messageRepository.deleteByChatId(chatId);
    await this.chatRepository.resetChatCounters(chatId);

    if (this.redis.status === 'ready') {
      await this.redis.del(CHAT_HISTORY_KEY(chatId));
    }

    return true;
  }

  async persistMessage(input: CreateMessageInput): Promise<MessageDto> {
    const entity = await this.messageRepository.create(input);
    const dto = toMessageDto(entity);

    if (
      this.redis.status === 'ready' &&
      (input.role === 'user' || input.role === 'assistant')
    ) {
      const key = CHAT_HISTORY_KEY(input.chatId);
      try {
        // Only append to an already-warm history cache; if cold, let getChatContext
        // hydrate the full 20-message window from MongoDB on next read.
        const exists = await this.redis.exists(key);
        if (exists > 0) {
          const pipeline = this.redis.pipeline();
          pipeline.rpush(
            key,
            JSON.stringify({ role: input.role, content: input.content }),
          );
          pipeline.ltrim(key, -20, -1);
          pipeline.expire(key, 3600);
          await pipeline.exec();
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Failed to cache chat history: ${msg}`);
      }
    }

    return dto;
  }

  private async atomicIncrWithTtl(
    key: string,
    ttlSeconds: number,
  ): Promise<number | null> {
    if (this.redis.status !== 'ready') return null;
    try {
      const res = (await this.redis.eval(
        `local c = redis.call('INCR', KEYS[1])
         if c == 1 or redis.call('TTL', KEYS[1]) < 0 then
           redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
         end
         return c`,
        1,
        key,
        String(ttlSeconds),
      )) as number;
      return Number(res);
    } catch {
      return null;
    }
  }

  async checkBurstRateLimit(
    sessionId: string,
    maxPerWindow = 20,
  ): Promise<RateLimitResult> {
    const window = Math.floor(Date.now() / (WINDOW_SEC * 1000));
    const key = `rate:${sessionId}:${window}`;
    const count = await this.atomicIncrWithTtl(key, WINDOW_SEC + 5);
    if (count === null) {
      return { allowed: true, remaining: maxPerWindow };
    }

    if (count > maxPerWindow) {
      return {
        allowed: false,
        retryAfterSec: WINDOW_SEC - (Date.now() % (WINDOW_SEC * 1000)) / 1000,
      };
    }

    return { allowed: true, remaining: maxPerWindow - count };
  }

  async checkDailyAiLimit(
    sessionId: string,
    maxPerDay = 50,
  ): Promise<RateLimitResult> {
    const day = Math.floor(Date.now() / (DAILY_WINDOW_SEC * 1000));
    const key = `daily_rate:${sessionId}:${day}`;
    const count = await this.atomicIncrWithTtl(key, DAILY_WINDOW_SEC + 60);
    if (count === null) {
      return { allowed: true, remaining: maxPerDay };
    }

    if (count > maxPerDay) {
      return {
        allowed: false,
        retryAfterSec:
          DAILY_WINDOW_SEC - (Date.now() % (DAILY_WINDOW_SEC * 1000)) / 1000,
      };
    }

    return { allowed: true, remaining: maxPerDay - count };
  }

  async acquireAiLock(chatId: string): Promise<boolean> {
    if (this.redis.status !== 'ready') {
      return true;
    }
    try {
      const lock = await this.redis.set(AI_LOCK_KEY(chatId), '1', 'EX', 60, 'NX');
      return lock === 'OK';
    } catch {
      return true;
    }
  }

  async releaseAiLock(chatId: string): Promise<void> {
    if (this.redis.status !== 'ready') {
      return;
    }
    try {
      await this.redis.del(AI_LOCK_KEY(chatId));
    } catch {
      // Lock has 60s TTL fallback
    }
  }
}
