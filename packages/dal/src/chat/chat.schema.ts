import mongoose, { type InferSchemaType, Schema, model } from 'mongoose';
import { DB_COLLECTIONS } from '../connection/database.constants.js';

const chatSchema = new Schema(
  {
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: ['ai_assistant', 'support', 'direct'],
      required: true,
      default: 'ai_assistant',
    },
    status: {
      type: String,
      enum: ['open', 'resolved', 'archived'],
      default: 'open',
      index: true,
    },
    title: { type: String, default: null, maxlength: 200 },
    lastMessage: {
      content: { type: String, default: null },
      sentAt: { type: Date, default: null },
      role: {
        type: String,
        enum: ['user', 'assistant', 'system'],
        default: null,
      },
    },
    messageCount: { type: Number, default: 0, min: 0 },
    isRead: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    aiModel: { type: String, default: null },
    metadata: {
      pageUrl: { type: String, default: null },
      referrer: { type: String, default: null },
    },
  },
  {
    timestamps: true,
    collection: DB_COLLECTIONS.CHATS,
  },
);

chatSchema.index({ sessionId: 1, updatedAt: -1 });
chatSchema.index({ status: 1, updatedAt: -1 });
chatSchema.index({ sessionId: 1, type: 1, status: 1 });
chatSchema.index(
  { sessionId: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: { type: 'ai_assistant' },
  },
);

export type RawChatDocument = InferSchemaType<typeof chatSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const ChatModel =
  (mongoose.models['Chat'] as mongoose.Model<RawChatDocument> | undefined) ??
  model<RawChatDocument>('Chat', chatSchema, DB_COLLECTIONS.CHATS);
