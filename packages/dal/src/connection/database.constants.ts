/**
 * Database constants used across the DAL.
 * Keep all MongoDB collection names and configuration constants here
 * so they remain the single source of truth.
 */

export const DB_COLLECTIONS = {
  USERS: 'users',
  OTPS: 'otps',
  CHATS: 'chats',
  MESSAGES: 'messages',
  RATE_LIMITS: 'rate_limits',
  SESSIONS: 'sessions',
  ACCOUNTS: 'accounts',
} as const;

export type DbCollection = (typeof DB_COLLECTIONS)[keyof typeof DB_COLLECTIONS];
