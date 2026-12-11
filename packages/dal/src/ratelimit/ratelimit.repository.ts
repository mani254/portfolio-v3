import type { RateLimitAction } from '@org/shared';
import type { RateLimitConsumeResult } from './ratelimit.entity.js';
import { RateLimitModel } from './ratelimit.schema.js';

export class RateLimitRepository {
  async consume(
    sessionId: string,
    action: RateLimitAction,
    limit: number,
    windowSeconds: number,
  ): Promise<RateLimitConsumeResult> {
    const now = new Date();
    const existing = await RateLimitModel.findOne({ sessionId, action }).exec();

    if (!existing || existing.resetsAt <= now) {
      const resetsAt = new Date(now.getTime() + windowSeconds * 1000);
      const remaining = Math.max(0, limit - 1);

      await RateLimitModel.findOneAndUpdate(
        { sessionId, action },
        {
          $set: {
            tokens: remaining,
            limit,
            windowSeconds,
            resetsAt,
          },
        },
        { upsert: true, new: true },
      ).exec();

      return { allowed: true, remaining, resetsAt };
    }

    if (existing.tokens <= 0) {
      return {
        allowed: false,
        remaining: 0,
        resetsAt: existing.resetsAt,
      };
    }

    const updated = await RateLimitModel.findOneAndUpdate(
      { _id: existing._id, tokens: { $gt: 0 } },
      { $inc: { tokens: -1 } },
      { new: true },
    ).exec();

    if (!updated) {
      return {
        allowed: false,
        remaining: 0,
        resetsAt: existing.resetsAt,
      };
    }

    return {
      allowed: true,
      remaining: updated.tokens,
      resetsAt: updated.resetsAt,
    };
  }
}
