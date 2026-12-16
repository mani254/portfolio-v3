import { useQuery } from '@tanstack/react-query';
import type { SystemMonitoringOverview } from '@org/shared';
import { monitoringApi } from '../api/monitoring.api';

export const monitoringKeys = {
  all: ['monitoring'] as const,
  overview: () => [...monitoringKeys.all, 'overview'] as const,
};

export function useSystemMonitoringQuery(enabled = true) {
  return useQuery<SystemMonitoringOverview>({
    queryKey: monitoringKeys.overview(),
    queryFn: () => monitoringApi.getOverview(),
    enabled,
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}
