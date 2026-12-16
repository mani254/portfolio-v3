import mongoose from 'mongoose';
import type { CreateMessageInput } from '@org/shared';
import { ChatModel } from '../chat/chat.schema.js';
import { type MessageEntity, toMessageEntity } from './message.entity.js';
import { MessageModel, type RawMessageDocument } from './message.schema.js';

export class MessageRepository {
  async create(input: CreateMessageInput): Promise<MessageEntity> {
    const doc = await MessageModel.create({
      chatId: input.chatId,
      sessionId: input.sessionId,
      role: input.role,
      content: input.content,
      contentType: input.contentType ?? 'text',
      contentRendered: input.contentRendered ?? null,
      status: input.status ?? 'sent',
      attachments: input.attachments ?? [],
      parentId: input.parentId ?? null,
      aiMetadata: input.aiMetadata ?? {},
    });

    const entity = toMessageEntity(doc.toObject() as RawMessageDocument);

    // Keep Chat.lastMessage and messageCount synchronized
    const preview =
      entity.content.length > 150
        ? `${entity.content.slice(0, 150)}…`
        : entity.content;

    await ChatModel.findByIdAndUpdate(input.chatId, {
      $set: {
        lastMessage: {
          content: preview,
          sentAt: doc.createdAt,
          role: entity.role,
        },
      },
      $inc: { messageCount: 1 },
    }).exec();

    return entity;
  }

  async findByChatId(
    chatId: string,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<{ messages: MessageEntity[]; nextCursor: string | null }> {
    if (!mongoose.isValidObjectId(chatId)) {
      return { messages: [], nextCursor: null };
    }

    const limit = Math.min(Math.max(1, options.limit ?? 50), 100);
    const query: Record<string, unknown> = { chatId, isDeleted: false };

    if (options.cursor) {
      if (!mongoose.isValidObjectId(options.cursor)) {
        return { messages: [], nextCursor: null };
      }
      query['_id'] = { $lt: options.cursor };
    }

    const docs = await MessageModel.find(query)
      .sort({ _id: -1 })
      .limit(limit)
      .lean<RawMessageDocument[]>()
      .exec();

    const ordered = docs.reverse().map(toMessageEntity);
    const nextCursor = docs.length === limit ? ordered[0]?._id ?? null : null;

    return { messages: ordered, nextCursor };
  }

  async deleteByChatId(chatId: string): Promise<void> {
    if (!mongoose.isValidObjectId(chatId)) return;
    await MessageModel.deleteMany({ chatId }).exec();
  }

  async countAll(): Promise<number> {
    return MessageModel.countDocuments({ isDeleted: false }).exec();
  }
}
