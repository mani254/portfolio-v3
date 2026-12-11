import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchChatMessagesApi, fetchChatsApi } from '../api/chat.api';

export const CHAT_KEYS = {
  all: ['chats'] as const,
  list: (sessionId: string) => [...CHAT_KEYS.all, 'list', sessionId] as const,
  messages: (chatId: string) => [...CHAT_KEYS.all, 'messages', chatId] as const,
};

export function useChatsQuery(sessionId?: string) {
  return useQuery({
    queryKey: CHAT_KEYS.list(sessionId ?? ''),
    queryFn: () => fetchChatsApi(sessionId ?? ''),
    enabled: Boolean(sessionId),
  });
}

export function useChatMessagesQuery(chatId?: string, limit = 50) {
  return useInfiniteQuery({
    queryKey: CHAT_KEYS.messages(chatId ?? ''),
    queryFn: ({ pageParam }) =>
      fetchChatMessagesApi(chatId ?? '', {
        cursor: pageParam as string | undefined,
        limit,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(chatId),
  });
}
