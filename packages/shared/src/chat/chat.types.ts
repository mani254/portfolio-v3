export type ChatType = 'ai_assistant' | 'support' | 'direct';
export type ChatStatus = 'open' | 'resolved' | 'archived';

export type MessageRole = 'user' | 'assistant' | 'system';
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'failed';
export type MessageContentType = 'text' | 'markdown' | 'image' | 'file' | 'code';

export type RateLimitAction =
  | 'send_message'
  | 'create_chat'
  | 'auth_attempt'
  | 'file_upload'
  | 'contact_submit';

export interface MessageAttachment {
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface MessageAiMetadata {
  model?: string;
  promptTokens?: number;
  completionTokens?: number;
  latencyMs?: number;
}

export interface ChatLastMessage {
  content: string;
  sentAt: string;
  role: MessageRole;
}

export interface ChatMetadata {
  pageUrl?: string;
  referrer?: string;
}

export interface ChatDto {
  _id: string;
  sessionId: string;
  userId?: string;
  type: ChatType;
  status: ChatStatus;
  title?: string;
  lastMessage?: ChatLastMessage;
  messageCount: number;
  isRead: boolean;
  tags: string[];
  aiModel?: string;
  metadata?: ChatMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface MessageDto {
  _id: string;
  chatId: string;
  sessionId: string;
  role: MessageRole;
  contentType: MessageContentType;
  content: string;
  contentRendered?: string;
  status: MessageStatus;
  attachments: MessageAttachment[];
  parentId?: string;
  reactions?: Record<string, string[]>;
  aiMetadata?: MessageAiMetadata;
  isDeleted: boolean;
  deletedAt?: string;
  isEdited: boolean;
  editedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateChatInput {
  sessionId: string;
  userId?: string;
  type?: ChatType;
  title?: string;
  aiModel?: string;
  metadata?: ChatMetadata;
}

export interface CreateMessageInput {
  chatId: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  contentType?: MessageContentType;
  contentRendered?: string;
  status?: MessageStatus;
  attachments?: MessageAttachment[];
  parentId?: string;
  aiMetadata?: MessageAiMetadata;
}

export interface ChatMessagesPage {
  messages: MessageDto[];
  nextCursor: string | null;
}
