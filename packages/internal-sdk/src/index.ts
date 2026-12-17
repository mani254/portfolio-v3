'use client';

// Config & HTTP & Errors
export * from './config/env.config';
export * from './http/api-client';
export * from './http/api-error';

// Utilities
export * from './utils';

// Auth Context & API
export * from './auth/context/auth-provider';
export * from './auth/api/auth.api';

// Auth TanStack Query Hooks
export * from './auth/hooks/use-auth';
export * from './auth/hooks/use-current-user';
export * from './auth/hooks/use-login';
export * from './auth/hooks/use-register';
export * from './auth/hooks/use-send-otp';
export * from './auth/hooks/use-verify-otp';
export * from './auth/hooks/use-forgot-password';
export * from './auth/hooks/use-logout';
export * from './auth/hooks/use-google-login';
export * from './auth/hooks/use-phone-verification';
export * from './auth/hooks/use-admin-auth';
export * from './auth/hooks/use-admin-login';
export * from './auth/hooks/use-bootstrap-admin';

// User API & TanStack Query Hooks
export * from './user/api/user.api';
export * from './user/hooks/use-users';

// Chunks API & TanStack Query Hooks
export * from './chunks/api/chunks.api';
export * from './chunks/hooks/use-chunks';

// Chat API & TanStack Query Hooks
export * from './chat/api/chat.api';
export * from './chat/hooks/use-chats';

// Contact API & TanStack Query Hooks
export * from './contact/api/contact.api';
export * from './contact/hooks/use-send-contact';

// System Monitoring API & TanStack Query Hooks
export * from './monitoring/api/monitoring.api';
export * from './monitoring/hooks/use-monitoring';

// Socket Context & Hooks
export * from './socket/socket-context';

// SDK Provider
export * from './providers/sdk-provider';

// Re-export @org/shared types for convenient consumption in apps
export type {
  User,
  AuthResponse,
  AuthMessageResponse,
  LoginRequest,
  RegisterRequest,
  SendOtpRequest,
  SendOtpResponse,
  SendPhoneOtpRequest,
  SendPhoneOtpResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
  VerifyPhoneOtpRequest,
  VerifyPhoneOtpResponse,
  ForgotPasswordRequest,
  OtpPurpose,
  BootstrapAdminRequest,
  BootstrapAdminStatusResponse,
  UserSummary,
  ChatDto,
  ChatMessagesPage,
  MessageDto,
  ChunkDto,
  ChunkListMeta,
  ChunkListQuery,
  ChunkListResponse,
  ChunkStatsDto,
  ChunkUploadResponse,
  CreateChunkRequest,
  UpdateChunkRequest,
  BulkAddChunksRequest,
  BulkDeleteChunksRequest,
  SendContactEmailRequest,
  SendContactEmailResponse,
  ServiceHealthState,
  ServiceHealthEntry,
  SystemMonitoringOverview,
} from '@org/shared';
