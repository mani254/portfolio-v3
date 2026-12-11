import type { ChatDto, ChatStatus, ChatType, MessageRole } from '@org/shared';
import type { RawChatDocument } from './chat.schema.js';

export type ChatEntity = Omit<RawChatDocument, '_id' | 'userId'> & {
  _id: string;
  userId?: string;
};

export function toChatEntity(doc: RawChatDocument): ChatEntity {
  return {
    ...doc,
    _id: doc._id.toString(),
    userId: doc.userId ? doc.userId.toString() : undefined,
    type: doc.type as ChatType,
    status: doc.status as ChatStatus,
  };
}

export function toChatDto(entity: ChatEntity): ChatDto {
  return {
    _id: entity._id,
    sessionId: entity.sessionId,
    userId: entity.userId,
    type: entity.type as ChatType,
    status: entity.status as ChatStatus,
    title: entity.title ?? undefined,
    lastMessage:
      entity.lastMessage?.content && entity.lastMessage.sentAt && entity.lastMessage.role
        ? {
            content: entity.lastMessage.content,
            sentAt:
              entity.lastMessage.sentAt instanceof Date
                ? entity.lastMessage.sentAt.toISOString()
                : String(entity.lastMessage.sentAt),
            role: entity.lastMessage.role as MessageRole,
          }
        : undefined,
    messageCount: entity.messageCount ?? 0,
    isRead: entity.isRead ?? false,
    tags: entity.tags ?? [],
    aiModel: entity.aiModel ?? undefined,
    metadata: entity.metadata
      ? {
          pageUrl: entity.metadata.pageUrl ?? undefined,
          referrer: entity.metadata.referrer ?? undefined,
        }
      : undefined,
    createdAt:
      entity.createdAt instanceof Date
        ? entity.createdAt.toISOString()
        : String(entity.createdAt),
    updatedAt:
      entity.updatedAt instanceof Date
        ? entity.updatedAt.toISOString()
        : String(entity.updatedAt),
  };
}
