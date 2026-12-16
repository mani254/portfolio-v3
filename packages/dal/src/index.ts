// @org/dal — Public API
//
// This is the ONLY import path for database operations.
//
// What is exported:
//   - Repositories  (UserRepository, OtpRepository, ChatRepository, MessageRepository, RateLimitRepository)
//   - Entities      (UserEntity, OtpEntity, ChatEntity, MessageEntity, RateLimitEntity)
//   - Connection    (connectDatabase, disconnectDatabase)

// ─── Connection ───────────────────────────────────────────────────────────────
export {
  connectDatabase,
  DB_COLLECTIONS,
  disconnectDatabase,
  getDatabaseConnection,
} from './connection/index.js';
export type { DbCollection } from './connection/index.js';

// ─── Auth Sessions & Accounts (Better Auth) ─────────────────────────────────
export {
  AuthSessionRepository,
  type BetterAuthProviderId,
} from './auth/index.js';

// ─── Users ────────────────────────────────────────────────────────────────────
export {
  generateAccessibleColor,
  toUserEntity,
  UserRepository,
} from './users/index.js';
export type { UserEntity } from './users/index.js';

// ─── OTP ──────────────────────────────────────────────────────────────────────
export {
  compareOtp,
  hashOtp,
  isOtpExpired,
  OtpRepository,
  toOtpEntity,
  type CreateOtpInput,
  type OtpCooldownResult,
  type VerifyOtpInput,
  type VerifyOtpResult,
} from './otp/index.js';
export type { OtpEntity } from './otp/index.js';

// ─── Chat & Messages ──────────────────────────────────────────────────────────
export {
  ChatRepository,
  toChatDto,
  toChatEntity,
  type ChatEntity,
} from './chat/index.js';

export {
  MessageRepository,
  toMessageDto,
  toMessageEntity,
  type MessageEntity,
} from './message/index.js';

// ─── Rate Limits ──────────────────────────────────────────────────────────────
export {
  RateLimitRepository,
  toRateLimitEntity,
  type RateLimitConsumeResult,
  type RateLimitEntity,
} from './ratelimit/index.js';
