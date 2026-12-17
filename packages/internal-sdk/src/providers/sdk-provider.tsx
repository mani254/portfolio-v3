'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { AuthProvider } from '../auth/context/auth-provider';
import { SocketProvider } from '../socket/socket-context';
import { getEnvConfig } from '../config/env.config';

export interface SdkProviderProps {
  children: React.ReactNode;
  apiBaseUrl?: string;
  socketUrl?: string;
  queryClient?: QueryClient;
  enableSocket?: boolean;
}

export function SdkProvider({
  children,
  apiBaseUrl,
  socketUrl,
  queryClient: providedQueryClient,
  enableSocket = false,
}: SdkProviderProps) {
  const [fallbackQueryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  const queryClient = providedQueryClient ?? fallbackQueryClient;
  const envConfig = getEnvConfig();
  const targetApiBaseUrl = apiBaseUrl || envConfig.apiBaseUrl;
  const targetSocketUrl = socketUrl || envConfig.socketUrl;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider apiBaseUrl={targetApiBaseUrl}>
        {enableSocket ? (
          <SocketProvider url={targetSocketUrl}>{children}</SocketProvider>
        ) : (
          children
        )}
      </AuthProvider>
    </QueryClientProvider>
  );
}
