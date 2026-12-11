import type {
  MessageContentType,
  MessageDto,
  MessageRole,
  MessageStatus,
} from '@org/shared';
import type { RawMessageDocument } from './message.schema.js';

export type MessageEntity = Omit<RawMessageDocument, '_id' | 'chatId' | 'parentId'> & {
  _id: string;
  chatId: string;
  parentId?: string;
};

export function toMessageEntity(doc: RawMessageDocument): MessageEntity {
  return {
    ...doc,
    _id: doc._id.toString(),
    chatId: doc.chatId.toString(),
    parentId: doc.parentId ? doc.parentId.toString() : undefined,
    role: doc.role as MessageRole,
    contentType: (doc.contentType ?? 'text') as MessageContentType,
    status: (doc.status ?? 'sent') as MessageStatus,
  };
}

export function toMessageDto(entity: MessageEntity): MessageDto {
  return {
    _id: entity._id,
    chatId: entity.chatId,
    sessionId: entity.sessionId,
    role: entity.role as MessageRole,
    contentType: entity.contentType as MessageContentType,
    content: entity.content,
    contentRendered: entity.contentRendered ?? undefined,
    status: entity.status as MessageStatus,
    attachments: (entity.attachments ?? []).map((a) => ({
      url: a.url,
      filename: a.filename,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
    })),
    parentId: entity.parentId,
    reactions: (entity.reactions as Record<string, string[]> | undefined) ?? {},
    aiMetadata: entity.aiMetadata
      ? {
          model: entity.aiMetadata.model ?? undefined,
          promptTokens: entity.aiMetadata.promptTokens ?? undefined,
          completionTokens: entity.aiMetadata.completionTokens ?? undefined,
          latencyMs: entity.aiMetadata.latencyMs ?? undefined,
        }
      : undefined,
    isDeleted: Boolean(entity.isDeleted),
    deletedAt:
      entity.deletedAt instanceof Date
        ? entity.deletedAt.toISOString()
        : entity.deletedAt
          ? String(entity.deletedAt)
          : undefined,
    isEdited: Boolean(entity.isEdited),
    editedAt:
      entity.editedAt instanceof Date
        ? entity.editedAt.toISOString()
        : entity.editedAt
          ? String(entity.editedAt)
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
