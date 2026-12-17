'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@org/shared';
import * as React from 'react';
import { getEnvConfig } from '../../config/env.config';
import { configureApiClient, getApiClient } from '../../http/api-client';

export interface AuthContextValue {
  token: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  setToken: (token: string) => void;
  clearToken: () => void;
  refreshSession: () => Promise<User | null>;
}

export const AuthContext = React.createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: React.ReactNode;
  apiBaseUrl?: string;
}

function safeGetToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('auth_token');
  } catch {
    return null;
  }
}

function safeSetToken(value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('auth_token', value);
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

function safeRemoveToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('auth_token');
  } catch {
    // Ignore storage restrictions
  }
}

export function AuthProvider({ children, apiBaseUrl }: AuthProviderProps) {
  const targetApiBaseUrl = apiBaseUrl || getEnvConfig().apiBaseUrl;
  const queryClient = useQueryClient();
  const [isInitialized, setIsInitialized] = React.useState(false);
  const [hasCookieSession, setHasCookieSession] = React.useState(false);

  const [token, setTokenState] = React.useState<string | null>(() =>
    safeGetToken(),
  );

  const setToken = React.useCallback((newToken: string) => {
    safeSetToken(newToken);
    setTokenState(newToken);
  }, []);

  const clearToken = React.useCallback(() => {
    safeRemoveToken();
    setTokenState(null);
    setHasCookieSession(false);
  }, []);

  const refreshSession = React.useCallback(async (): Promise<User | null> => {
    try {
      const user = (await getApiClient().get('/auth/me', {
        headers: { 'X-Silent-Auth-Probe': '1' },
      })) as unknown as User;
      if (user && user._id) {
        setHasCookieSession(true);
        queryClient.setQueryData(['auth', 'me'], user);
        return user;
      }
    } catch {
      setHasCookieSession(false);
    }
    return null;
  }, [queryClient]);

  React.useEffect(() => {
    configureApiClient({
      baseUrl: targetApiBaseUrl,
      getToken: safeGetToken,
    });

    const existingToken = safeGetToken();

    if (existingToken) {
      setIsInitialized(true);
      return;
    }

    // Probe cookie-based session (e.g. Better Auth Google OAuth) on initial mount
    let active = true;
    void refreshSession().finally(() => {
      if (active) setIsInitialized(true);
    });
    return () => {
      active = false;
    };
  }, [targetApiBaseUrl, refreshSession]);

  // Handle global 401 unauthorized session expiry
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleUnauthorized = () => {
      clearToken();
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [clearToken]);

  const value = React.useMemo(
    () => ({
      token,
      isAuthenticated: Boolean(token || hasCookieSession),
      isInitialized,
      setToken,
      clearToken,
      refreshSession,
    }),
    [token, hasCookieSession, isInitialized, setToken, clearToken, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
