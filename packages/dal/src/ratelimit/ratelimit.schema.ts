import mongoose, { type InferSchemaType, Schema, model } from 'mongoose';
import { DB_COLLECTIONS } from '../connection/database.constants.js';

const rateLimitSchema = new Schema(
  {
    sessionId: { type: String, required: true },
    action: {
      type: String,
      enum: [
        'send_message',
        'create_chat',
        'auth_attempt',
        'file_upload',
        'contact_submit',
      ],
      required: true,
    },
    tokens: { type: Number, required: true, min: 0 },
    limit: { type: Number, required: true },
    windowSeconds: { type: Number, required: true },
    resetsAt: { type: Date, required: true },
  },
  {
    timestamps: true,
    collection: DB_COLLECTIONS.RATE_LIMITS,
  },
);

rateLimitSchema.index({ sessionId: 1, action: 1 }, { unique: true });
rateLimitSchema.index({ resetsAt: 1 }, { expireAfterSeconds: 0 });

export type RawRateLimitDocument = InferSchemaType<typeof rateLimitSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const RateLimitModel =
  (mongoose.models['RateLimit'] as
    | mongoose.Model<RawRateLimitDocument>
    | undefined) ??
  model<RawRateLimitDocument>(
    'RateLimit',
    rateLimitSchema,
    DB_COLLECTIONS.RATE_LIMITS,
  );
