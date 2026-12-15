'use client';

import {
  useAuth as useSdkAuth,
  useCurrentUser,
  useLogout,
} from '@org/internal-sdk';

export function useAuth() {
  const { isAuthenticated, isInitialized } = useSdkAuth();
  const { data: user, isLoading, refetch } = useCurrentUser();
  const logoutMutation = useLogout();

  return {
    user: user ?? null,
    isLoading: isLoading || !isInitialized,
    isAuth: isAuthenticated && Boolean(user),
    fetchMe: refetch,
    logout: () => logoutMutation.mutateAsync(),
  };
}
