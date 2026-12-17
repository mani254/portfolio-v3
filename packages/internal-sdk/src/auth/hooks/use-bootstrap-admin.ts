import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AuthResponse,
  BootstrapAdminRequest,
  BootstrapAdminStatusResponse,
} from '@org/shared';
import { authApi } from '../api/auth.api';
import { useAuth } from './use-auth';

export const bootstrapStatusQueryKey = ['auth', 'bootstrap-status'] as const;

export function useBootstrapStatusQuery() {
  return useQuery<BootstrapAdminStatusResponse>({
    queryKey: bootstrapStatusQueryKey,
    queryFn: () => authApi.getBootstrapStatus(),
    staleTime: 30_000,
    retry: 1,
  });
}

export function useBootstrapMasterAdminMutation() {
  const { setToken } = useAuth();
  const queryClient = useQueryClient();

  return useMutation<AuthResponse, Error, BootstrapAdminRequest>({
    mutationFn: (payload) => authApi.bootstrapMasterAdmin(payload),
    onSuccess: (res) => {
      if (res.token) {
        setToken(res.token);
      }
      if (res.user) {
        queryClient.setQueryData(['auth', 'me'], res.user);
      }
      queryClient.setQueryData<BootstrapAdminStatusResponse>(
        bootstrapStatusQueryKey,
        { canBootstrap: false },
      );
    },
  });
}
