import mongoose, { type UpdateQuery } from 'mongoose';
import {
  escapeRegExp,
  type CreateUserInput,
  type UpdateUserInput,
  type UserRole,
} from '@org/shared';
import { type UserEntity, toUserEntity } from './user.entity.js';
import { type RawUserDocument, UserModel } from './user.schema.js';

export class UserRepository {
  async findById(id: string): Promise<UserEntity | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await UserModel.findById(id).lean<RawUserDocument>().exec();
    return doc ? toUserEntity(doc) : null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase() })
      .lean<RawUserDocument>()
      .exec();
    return doc ? toUserEntity(doc) : null;
  }

  async findByPhone(phone: string): Promise<UserEntity | null> {
    const doc = await UserModel.findOne({ phone: phone.trim() })
      .lean<RawUserDocument>()
      .exec();
    return doc ? toUserEntity(doc) : null;
  }

  async create(data: CreateUserInput): Promise<UserEntity> {
    const doc = await UserModel.create(data);
    return toUserEntity(doc.toObject() as RawUserDocument);
  }

  async updateById(
    id: string,
    data: UpdateUserInput,
  ): Promise<UserEntity | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const update: UpdateQuery<RawUserDocument> = { $set: data };
    const doc = await UserModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    })
      .lean<RawUserDocument>()
      .exec();
    return doc ? toUserEntity(doc) : null;
  }

  async updatePhone(
    id: string,
    phone: string,
    phoneVerified = false,
  ): Promise<UserEntity | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: { phone: phone.trim(), phoneVerified } },
      { new: true },
    )
      .lean<RawUserDocument>()
      .exec();
    return doc ? toUserEntity(doc) : null;
  }

  async setOnlineStatus(id: string, isOnline: boolean): Promise<void> {
    if (!mongoose.isValidObjectId(id)) return;
    await UserModel.findByIdAndUpdate(id, { $set: { isOnline } }).exec();
  }

  async searchUsersWithCursor(
    options: {
      search?: string;
      excludeUserId?: string;
      cursor?: string;
      limit?: number;
    } = {},
  ): Promise<{ items: UserEntity[]; nextCursor?: string; hasMore: boolean }> {
    const limit = Math.min(50, Math.max(1, options.limit ?? 10));
    const filter: Record<string, unknown> = {};

    if (options.excludeUserId && mongoose.isValidObjectId(options.excludeUserId)) {
      filter['_id'] = { $ne: options.excludeUserId };
    }

    if (options.search && options.search.trim().length > 0) {
      const regex = new RegExp(escapeRegExp(options.search.trim()), 'i');
      filter['$or'] = [{ name: regex }, { email: regex }];
    }

    if (options.cursor) {
      if (!mongoose.isValidObjectId(options.cursor)) {
        return { items: [], nextCursor: undefined, hasMore: false };
      }
      filter['_id'] = {
        ...((filter['_id'] as object) || {}),
        $gt: options.cursor,
      };
    }

    const docs = await UserModel.find(filter)
      .sort({ _id: 1 })
      .limit(limit + 1)
      .lean<RawUserDocument[]>()
      .exec();

    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const lastItem = items[items.length - 1];
    const nextCursor =
      hasMore && lastItem ? lastItem._id.toString() : undefined;

    return { items: items.map(toUserEntity), nextCursor, hasMore };
  }

  // ─── Role Methods ───────────────────────────────────────────────────────────

  async updateRole(userId: string, role: UserRole): Promise<UserEntity | null> {
    if (!mongoose.isValidObjectId(userId)) return null;
    const doc = await UserModel.findByIdAndUpdate(
      userId,
      { $set: { role } },
      { new: true },
    )
      .lean<RawUserDocument>()
      .exec();
    return doc ? toUserEntity(doc) : null;
  }

  async countAll(): Promise<number> {
    return UserModel.countDocuments().exec();
  }

  async deleteById(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) return;
    await UserModel.findByIdAndDelete(id).exec();
  }
}
