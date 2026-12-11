import type { ChatDto, ChatMessagesPage } from '@org/shared';
import { getApiClient } from '../../http/api-client';

export async function fetchChatsApi(sessionId: string): Promise<ChatDto[]> {
  const client = getApiClient();
  return client.get<unknown, ChatDto[]>('/chats', { params: { sessionId } });
}

export async function fetchChatMessagesApi(
  chatId: string,
  params?: { cursor?: string; limit?: number },
): Promise<ChatMessagesPage> {
  const client = getApiClient();
  return client.get<unknown, ChatMessagesPage>(
    `/chats/${encodeURIComponent(chatId)}/messages`,
    { params },
  );
}
