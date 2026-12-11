import mongoose, { type InferSchemaType, Schema, model } from 'mongoose';
import { DB_COLLECTIONS } from '../connection/database.constants.js';

const attachmentSchema = new Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const messageSchema = new Schema(
  {
    chatId: {
      type: Schema.Types.ObjectId,
      ref: 'Chat',
      required: true,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    contentType: {
      type: String,
      enum: ['text', 'markdown', 'image', 'file', 'code'],
      default: 'text',
    },
    content: {
      type: String,
      required: true,
      maxlength: 32_000,
    },
    contentRendered: { type: String, default: null },
    status: {
      type: String,
      enum: ['sending', 'sent', 'delivered', 'failed'],
      default: 'sent',
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
      index: true,
    },
    reactions: {
      type: Schema.Types.Mixed,
      default: {},
    },
    aiMetadata: {
      model: { type: String, default: null },
      promptTokens: { type: Number, default: null },
      completionTokens: { type: Number, default: null },
      latencyMs: { type: Number, default: null },
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: DB_COLLECTIONS.MESSAGES,
  },
);

messageSchema.index({ chatId: 1, _id: -1 });
messageSchema.index({ chatId: 1, isDeleted: 1, _id: -1 });
messageSchema.index({ parentId: 1, _id: 1 }, { sparse: true });
messageSchema.index({ content: 'text' });

export type RawMessageDocument = InferSchemaType<typeof messageSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const MessageModel =
  (mongoose.models['Message'] as mongoose.Model<RawMessageDocument> | undefined) ??
  model<RawMessageDocument>('Message', messageSchema, DB_COLLECTIONS.MESSAGES);
