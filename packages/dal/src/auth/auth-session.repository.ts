import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { DB_COLLECTIONS } from '../connection/database.constants.js';

export type BetterAuthProviderId = 'credential' | 'google';

/**
 * Encapsulates direct MongoDB access for Better Auth's `sessions` and
 * `accounts` collections so `apps/api` never imports `mongoose` directly.
 *
 * Better Auth's MongoDB adapter stores `userId` as a BSON ObjectId (for `$lookup`
 * joins against `users._id`). All writes use ObjectId; queries match both
 * ObjectId and legacy string representations.
 */
export class AuthSessionRepository {
  private getDb() {
    return mongoose.connection.db ?? null;
  }

  private toUserIdFilter(userId: string): mongoose.Types.ObjectId | { $in: Array<mongoose.Types.ObjectId | string> } {
    if (mongoose.isValidObjectId(userId)) {
      return { $in: [new mongoose.Types.ObjectId(userId), userId] };
    }
    return new mongoose.Types.ObjectId(userId);
  }

  private toUserObjectId(userId: string): mongoose.Types.ObjectId {
    if (!mongoose.isValidObjectId(userId)) {
      throw new Error(`Invalid userId ObjectId: ${userId}`);
    }
    return new mongoose.Types.ObjectId(userId);
  }

  async createSession(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
    ttlMs = 30 * 24 * 60 * 60 * 1000,
  ): Promise<string> {
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const db = this.getDb();
    if (db) {
      await db.collection(DB_COLLECTIONS.SESSIONS).insertOne({
        userId: this.toUserObjectId(userId),
        token: sessionToken,
        expiresAt: new Date(Date.now() + ttlMs),
        createdAt: new Date(),
        updatedAt: new Date(),
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
      });
    }
    return sessionToken;
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    const db = this.getDb();
    if (!db || !mongoose.isValidObjectId(userId)) return;
    await db
      .collection(DB_COLLECTIONS.SESSIONS)
      .deleteMany({ userId: this.toUserIdFilter(userId) });
  }

  async deleteAccountsByProvider(
    userId: string,
    providerId: BetterAuthProviderId,
  ): Promise<void> {
    const db = this.getDb();
    if (!db || !mongoose.isValidObjectId(userId)) return;
    await db
      .collection(DB_COLLECTIONS.ACCOUNTS)
      .deleteMany({ userId: this.toUserIdFilter(userId), providerId });
  }

  async ensureGoogleAccountLinked(
    userId: string,
    googleSub: string,
  ): Promise<boolean> {
    const db = this.getDb();
    if (!db) return false;
    const userObjectId = this.toUserObjectId(userId);
    const accounts = db.collection(DB_COLLECTIONS.ACCOUNTS);
    const existing = await accounts.findOne({
      userId: this.toUserIdFilter(userId),
      providerId: 'google',
    });
    if (existing) return false;

    await accounts.insertOne({
      userId: userObjectId,
      accountId: googleSub,
      providerId: 'google',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return true;
  }

  /**
   * Updates an existing credential account password or creates a new credential
   * account (e.g. when a Google-only user sets a password).
   * Returns `true` if a new credential account was created.
   */
  async upsertCredentialPassword(
    userId: string,
    hashedPassword: string,
  ): Promise<boolean> {
    const db = this.getDb();
    if (!db) return false;
    const userObjectId = this.toUserObjectId(userId);
    const accounts = db.collection(DB_COLLECTIONS.ACCOUNTS);
    const existing = await accounts.findOne({
      userId: this.toUserIdFilter(userId),
      providerId: 'credential',
    });

    if (existing) {
      await accounts.updateOne(
        { _id: existing._id },
        {
          $set: {
            userId: userObjectId,
            password: hashedPassword,
            updatedAt: new Date(),
          },
        },
      );
      return false;
    }

    await accounts.insertOne({
      userId: userObjectId,
      accountId: userObjectId.toString(),
      providerId: 'credential',
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return true;
  }
}
