'use client';

import { getEnvConfig, useAuth } from '@org/internal-sdk';
import {
  WS_EVENTS,
  type MessageContentType,
  type MessageRole,
  type MessageStatus,
} from '@org/shared';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const SESSION_KEY = 'portfolio_chat_session_id';

export interface ChatMessage {
  _id: string;
  role: MessageRole;
  content: string;
  contentType: MessageContentType;
  status: MessageStatus;
  createdAt: string;
  isThinking?: boolean;
}

interface UseChatReturn {
  messages: ChatMessage[];
  sendMessage: (content: string) => Promise<void>;
  clearChat: () => Promise<void>;
  currentChatId: string | null;
  isConnected: boolean;
  isAiGenerating: boolean;
  connectionError: string | null;
}

let memorySessionId = '';

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let sid = window.localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `anon_${crypto.randomUUID()}`
          : `anon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    if (!memorySessionId) {
      memorySessionId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `anon_${crypto.randomUUID()}`
          : `anon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    }
    return memorySessionId;
  }
}

export function useChat(): UseChatReturn {
  const { token: authToken, isAuthenticated } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const chatIdRef = useRef<string | null>(null);
  const activeStreamIdRef = useRef<string | null>(null);

  useEffect(() => {
    chatIdRef.current = currentChatId;
  }, [currentChatId]);

  useEffect(() => {
    const sessionId = getOrCreateSessionId();
    if (!sessionId) return;

    const { socketUrl } = getEnvConfig();

    const socket = io(`${socketUrl}/chat`, {
      auth: {
        sessionId,
        ...(authToken ? { token: authToken } : {}),
      },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 10000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setConnectionError(null);

      socket.emit(
        WS_EVENTS.CHAT_INIT,
        {},
        (res: { ok: boolean; chatId?: string }) => {
          if (res?.ok && res.chatId) {
            setCurrentChatId(res.chatId);
          }
        },
      );
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      setIsConnected(false);
      setConnectionError(err.message);
    });

    socket.on(
      WS_EVENTS.CHAT_HISTORY,
      ({ messages: history }: { chatId: string; messages: ChatMessage[] }) => {
        setMessages(history);
      },
    );

    socket.on(WS_EVENTS.CHAT_CLEARED, () => {
      setMessages([]);
    });

    socket.on(
      WS_EVENTS.CHAT_MESSAGE_NEW,
      (msg: ChatMessage & { clientId?: string }) => {
        if (msg.role === 'user') {
          setMessages((prev) => {
            const isDuplicate = prev.some(
              (m) =>
                m._id === msg._id ||
                (msg.clientId && m._id === msg.clientId) ||
                (m.status === 'sending' && m.content === msg.content),
            );
            if (isDuplicate) return prev;
            return [...prev, msg];
          });
        }
      },
    );

    socket.on(
      WS_EVENTS.CHAT_AI_THINKING,
      ({ isThinking }: { chatId: string; isThinking: boolean }) => {
        if (isThinking) {
          setIsAiGenerating(true);
          setMessages((prev) => {
            if (prev.some((m) => m.isThinking)) return prev;
            return [
              ...prev,
              {
                _id: '__thinking__',
                role: 'assistant',
                content: '',
                contentType: 'text',
                status: 'sending',
                isThinking: true,
                createdAt: new Date().toISOString(),
              },
            ];
          });
        } else {
          setMessages((prev) => prev.filter((m) => !m.isThinking));
        }
      },
    );

    socket.on(
      WS_EVENTS.CHAT_AI_DONE,
      ({
        content,
        messageId,
        streamId,
      }: {
        chatId: string;
        messageId: string;
        streamId?: string;
        content: string;
      }) => {
        activeStreamIdRef.current = null;
        setIsAiGenerating(false);
        setMessages((prev) => {
          const filtered = prev.filter(
            (m) => !m.isThinking && m._id !== streamId,
          );
          return [
            ...filtered,
            {
              _id: messageId,
              role: 'assistant',
              content,
              contentType: 'markdown',
              status: 'delivered',
              createdAt: new Date().toISOString(),
            },
          ];
        });
      },
    );

    socket.on(
      WS_EVENTS.CHAT_AI_CHUNK,
      ({ messageId, delta }: { chatId: string; messageId: string; delta: string }) => {
        activeStreamIdRef.current = messageId;
        setMessages((prev) => {
          const existingIndex = prev.findIndex((m) => m._id === messageId);
          if (existingIndex !== -1) {
            const updated = [...prev];
            updated[existingIndex] = {
              ...updated[existingIndex],
              content: updated[existingIndex].content + delta,
            };
            return updated;
          }
          const filtered = prev.filter((m) => !m.isThinking);
          return [
            ...filtered,
            {
              _id: messageId,
              role: 'assistant',
              content: delta,
              contentType: 'markdown',
              status: 'delivered',
              createdAt: new Date().toISOString(),
            },
          ];
        });
      },
    );

    socket.on(WS_EVENTS.CHAT_AI_ERROR, () => {
      const failedStreamId = activeStreamIdRef.current;
      activeStreamIdRef.current = null;
      setIsAiGenerating(false);
      setMessages((prev) => [
        ...prev.filter(
          (m) =>
            !m.isThinking &&
            m._id !== failedStreamId &&
            !m._id.startsWith('ai_'),
        ),
        {
          _id:
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? `err_${crypto.randomUUID()}`
              : `err_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          role: 'assistant',
          content: 'Sorry, something went wrong. Please try again.',
          contentType: 'text',
          status: 'failed',
          createdAt: new Date().toISOString(),
        },
      ]);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      activeStreamIdRef.current = null;
      setIsConnected(false);
      setIsAiGenerating(false);
    };
  }, [authToken, isAuthenticated]);

  const clearChat = useCallback(async (): Promise<void> => {
    const socket = socketRef.current;
    const chatId = chatIdRef.current;
    if (!socket?.connected || !chatId) return Promise.resolve();

    return new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(), 5000);
      socket.emit(
        WS_EVENTS.CHAT_CLEAR,
        { chatId },
        (res: { ok: boolean }) => {
          clearTimeout(timeout);
          if (res?.ok) {
            setMessages([]);
          }
          resolve();
        },
      );
    });
  }, []);

  const sendMessage = useCallback(async (content: string): Promise<void> => {
    const socket = socketRef.current;
    if (!socket?.connected || !content.trim()) return;

    const chatId = chatIdRef.current;
    if (!chatId) return;

    const optimisticId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `opt_${crypto.randomUUID()}`
        : `opt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    setMessages((prev) => [
      ...prev,
      {
        _id: optimisticId,
        role: 'user',
        content: content.trim(),
        contentType: 'text',
        status: 'sending',
        createdAt: new Date().toISOString(),
      },
    ]);

    socket.emit(
      WS_EVENTS.CHAT_MESSAGE,
      { chatId, content: content.trim(), clientId: optimisticId },
      (res: {
        ok: boolean;
        messageId?: string;
        error?: string;
        message?: string;
      }) => {
        if (res?.ok && res.messageId) {
          setMessages((prev) =>
            prev.map((m) =>
              m._id === optimisticId
                ? { ...m, _id: res.messageId!, status: 'sent' as const }
                : m,
            ),
          );
        } else if (res?.message) {
          setMessages((prev) => [
            ...prev.map((m) =>
              m._id === optimisticId ? { ...m, status: 'failed' as const } : m,
            ),
            {
              _id:
                typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                  ? `sys_${crypto.randomUUID()}`
                  : `sys_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
              role: 'assistant',
              content: `⚠️ ${res.message}`,
              contentType: 'text',
              status: 'failed' as const,
              createdAt: new Date().toISOString(),
            },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m._id === optimisticId ? { ...m, status: 'failed' as const } : m,
            ),
          );
        }
      },
    );
  }, []);

  return useMemo(
    () => ({
      messages,
      sendMessage,
      clearChat,
      currentChatId,
      isConnected,
      isAiGenerating,
      connectionError,
    }),
    [
      messages,
      sendMessage,
      clearChat,
      currentChatId,
      isConnected,
      isAiGenerating,
      connectionError,
    ],
  );
}
