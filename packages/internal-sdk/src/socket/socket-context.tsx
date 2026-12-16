'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../auth/hooks/use-auth';
import { getEnvConfig } from '../config/env.config';

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
});

export interface SocketProviderProps {
  children: React.ReactNode;
  url?: string;
  token?: string | null;
}

const resolveSocketUrl = (customUrl?: string): string => {
  const targetUrl = customUrl || getEnvConfig().socketUrl;
  return targetUrl.replace(/\/$/, '');
};

export const SocketProvider: React.FC<SocketProviderProps> = ({
  children,
  url,
  token: propToken,
}) => {
  const { token: authToken, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const effectiveToken = propToken ?? authToken;

  useEffect(() => {
    if (!isAuthenticated && !effectiveToken) {
      setIsConnected(false);
      setSocket(null);
      return;
    }

    const socketUrl = resolveSocketUrl(url);
    const socketInstance = io(socketUrl, {
      auth: effectiveToken ? { token: effectiveToken } : undefined,
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketInstance.on('connect', () => {
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
    });

    socketInstance.on('connect_error', (err) => {
      console.warn('[Socket] Connection error:', err.message);
      setIsConnected(false);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.removeAllListeners();
      socketInstance.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [url, effectiveToken, isAuthenticated]);

  const value = useMemo(
    () => ({ socket, isConnected }),
    [socket, isConnected],
  );

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export function useSocket(): SocketContextValue {
  return useContext(SocketContext);
}
