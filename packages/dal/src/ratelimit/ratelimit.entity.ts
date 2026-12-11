import type { RateLimitAction } from '@org/shared';
import type { RawRateLimitDocument } from './ratelimit.schema.js';

export type RateLimitEntity = Omit<RawRateLimitDocument, '_id'> & {
  _id: string;
};

export interface RateLimitConsumeResult {
  allowed: boolean;
  remaining: number;
  resetsAt: Date;
}

export function toRateLimitEntity(doc: RawRateLimitDocument): RateLimitEntity {
  return {
    ...doc,
    _id: doc._id.toString(),
    action: doc.action as RateLimitAction,
  };
}
