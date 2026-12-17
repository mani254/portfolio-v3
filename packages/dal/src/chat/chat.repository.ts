import mongoose from 'mongoose';
import type { CreateChatInput } from '@org/shared';
import { type ChatEntity, toChatEntity } from './chat.entity.js';
import { ChatModel, type RawChatDocument } from './chat.schema.js';

export class ChatRepository {
  async findById(id: string): Promise<ChatEntity | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await ChatModel.findById(id).lean<RawChatDocument>().exec();
    return doc ? toChatEntity(doc) : null;
  }

  async findByIdAndSession(
    chatId: string,
    sessionId: string,
  ): Promise<ChatEntity | null> {
    if (!mongoose.isValidObjectId(chatId)) return null;
    const doc = await ChatModel.findOne({ _id: chatId, sessionId })
      .lean<RawChatDocument>()
      .exec();
    return doc ? toChatEntity(doc) : null;
  }

  async findBySessionId(sessionId: string, limit = 20): Promise<ChatEntity[]> {
    const docs = await ChatModel.find({ sessionId })
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean<RawChatDocument[]>()
      .exec();
    return docs.map(toChatEntity);
  }

  async findOrCreateAiChat(sessionId: string, userId?: string): Promise<ChatEntity> {
    const doc = await ChatModel.findOneAndUpdate(
      { sessionId, type: 'ai_assistant' },
      {
        $setOnInsert: {
          sessionId,
          userId: userId && mongoose.isValidObjectId(userId) ? userId : null,
          type: 'ai_assistant',
        },
      },
      { upsert: true, new: true },
    )
      .lean<RawChatDocument>()
      .exec();

    if (!doc) {
      throw new Error('Failed to find or create AI assistant chat');
    }

    return toChatEntity(doc);
  }

  async create(input: CreateChatInput): Promise<ChatEntity> {
    const created = await ChatModel.create({
      sessionId: input.sessionId,
      userId: input.userId ?? null,
      type: input.type ?? 'ai_assistant',
      title: input.title ?? null,
      aiModel: input.aiModel ?? null,
      metadata: input.metadata ?? {},
    });
    return toChatEntity(created.toObject() as RawChatDocument);
  }

  async resetChatCounters(chatId: string): Promise<void> {
    if (!mongoose.isValidObjectId(chatId)) return;
    await ChatModel.findByIdAndUpdate(chatId, {
      $set: { messageCount: 0, lastMessage: null },
    }).exec();
  }

  async countAll(): Promise<number> {
    return ChatModel.countDocuments().exec();
  }
}
