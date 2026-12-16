export type ServiceHealthState = 'up' | 'degraded' | 'down';

export interface ServiceHealthEntry {
  name: string;
  status: ServiceHealthState;
  latencyMs?: number;
  details?: string;
}

export interface SystemMonitoringOverview {
  status: ServiceHealthState;
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  memoryMb: {
    rss: number;
    heapUsed: number;
    heapTotal: number;
  };
  services: {
    database: ServiceHealthEntry;
    redis: ServiceHealthEntry;
    vectorStore: ServiceHealthEntry;
    mail: ServiceHealthEntry;
  };
  metrics: {
    onlineUsersCount: number;
    totalUsersCount: number;
    totalChatsCount: number;
    totalMessagesCount: number;
  };
}
