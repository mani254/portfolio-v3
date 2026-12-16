import type { SystemMonitoringOverview } from '@org/shared';
import { getApiClient } from '../../http/api-client';

export const monitoringApi = {
  getOverview: async (): Promise<SystemMonitoringOverview> => {
    return getApiClient().get('/health/overview');
  },
};
