import { Link } from 'react-router-dom';
import {
  Activity,
  Cpu,
  Database,
  ExternalLink,
  HardDrive,
  Layers,
  Mail,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Server,
  UploadCloud,
  Users,
} from 'lucide-react';
import {
  type ServiceHealthEntry,
  useChunkStatsQuery,
  useSystemMonitoringQuery,
  useUsersQuery,
} from '@org/internal-sdk';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from '@org/ui';

const CMS_URL = (
  import.meta.env.VITE_CMS_URL || 'http://localhost:3001'
).replace(/\/$/, '');

function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m ${totalSeconds % 60}s`;
}

function getStatusVariant(status: ServiceHealthEntry['status']) {
  if (status === 'up') return 'success' as const;
  if (status === 'degraded') return 'warning' as const;
  return 'destructive' as const;
}

export function DashboardPage() {
  const {
    data: stats,
    isLoading: statsLoading,
    isFetching: statsFetching,
    refetch: refetchStats,
  } = useChunkStatsQuery();

  const { data: usersData, isLoading: usersLoading } = useUsersQuery();
  const {
    data: monitoring,
    isLoading: monitoringLoading,
    isFetching: monitoringFetching,
    refetch: refetchMonitoring,
  } = useSystemMonitoringQuery();

  const isRefreshing = statsFetching || monitoringFetching;

  const handleSync = () => {
    void refetchStats();
    void refetchMonitoring();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-zinc-900">System Overview</h1>
            {monitoring && (
              <Badge variant={getStatusVariant(monitoring.status)}>
                API {monitoring.status.toUpperCase()}
              </Badge>
            )}
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Monitor infrastructure health, Jarvis AI retrieval corpus, active users, and Payload CMS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSync}
            disabled={isRefreshing}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            <span>Refresh Telemetry</span>
          </Button>
          <Link to="/chunks/new">
            <Button variant="primary" size="sm">
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Chunk</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Core Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500">
              Knowledge Chunks
            </CardTitle>
            <Database className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold text-zinc-900">
              {statsLoading ? <Spinner size="sm" /> : (stats?.total ?? 0)}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <Badge variant="success">
                {stats?.vectorStore?.toUpperCase() || 'CHROMA'}
              </Badge>
              <span>{stats?.collectionName || 'portfolio'}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500">
              Registered Users
            </CardTitle>
            <Users className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold text-zinc-900">
              {usersLoading && monitoringLoading ? (
                <Spinner size="sm" />
              ) : (
                (monitoring?.metrics.totalUsersCount ??
                usersData?.items.length ??
                0)
              )}
            </div>
            <p className="text-[11px] text-zinc-500">
              <span className="font-medium text-emerald-600">
                {monitoring?.metrics.onlineUsersCount ?? 0} online
              </span>{' '}
              via Better Auth &amp; Redis presence
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500">
              AI Conversations
            </CardTitle>
            <MessageSquare className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold text-zinc-900">
              {monitoringLoading ? (
                <Spinner size="sm" />
              ) : (
                (monitoring?.metrics.totalChatsCount ?? 0)
              )}
            </div>
            <p className="text-[11px] text-zinc-500">
              {monitoring?.metrics.totalMessagesCount ?? 0} total messages stored
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500">
              API Runtime
            </CardTitle>
            <Cpu className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold text-zinc-900">
              {monitoringLoading ? (
                <Spinner size="sm" />
              ) : monitoring ? (
                formatUptime(monitoring.uptimeSeconds)
              ) : (
                '—'
              )}
            </div>
            <p className="text-[11px] text-zinc-500">
              Heap {monitoring?.memoryMb.heapUsed ?? 0}MB / RSS{' '}
              {monitoring?.memoryMb.rss ?? 0}MB ({monitoring?.environment ?? 'dev'})
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Infrastructure Health Matrix */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-zinc-500" />
              <span>Service &amp; Infrastructure Health</span>
            </CardTitle>
            <CardDescription>
              Live status and latency across MongoDB, Redis, Vector Store, and SMTP Mail.
            </CardDescription>
          </div>
          {monitoring && (
            <span className="text-[11px] font-mono text-zinc-400">
              Updated {new Date(monitoring.timestamp).toLocaleTimeString()}
            </span>
          )}
        </CardHeader>
        <CardContent>
          {monitoringLoading ? (
            <div className="py-8 flex justify-center">
              <Spinner />
            </div>
          ) : monitoring ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  entry: monitoring.services.database,
                  icon: HardDrive,
                },
                {
                  entry: monitoring.services.redis,
                  icon: Server,
                },
                {
                  entry: monitoring.services.vectorStore,
                  icon: Database,
                },
                {
                  entry: monitoring.services.mail,
                  icon: Mail,
                },
              ].map(({ entry, icon: Icon }) => (
                <div
                  key={entry.name}
                  className="p-3 rounded-lg border border-zinc-200/80 bg-zinc-50/50 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                      <Icon className="w-3.5 h-3.5 text-zinc-500" />
                      {entry.name}
                    </span>
                    <Badge variant={getStatusVariant(entry.status)}>
                      {entry.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {entry.details || 'Operational'}
                    {typeof entry.latencyMs === 'number'
                      ? ` (${entry.latencyMs}ms)`
                      : ''}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Telemetry unavailable. Ensure API server is running.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Knowledge Base Management</CardTitle>
            <CardDescription>
              Curate, edit, or bulk-import chunks embedded with Gemini into ChromaDB.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link to="/chunks">
              <Button variant="outline" size="sm">
                <Database className="w-3.5 h-3.5" />
                <span>Browse All Chunks</span>
              </Button>
            </Link>
            <Link to="/chunks/upload">
              <Button variant="secondary" size="sm">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Bulk Upload .txt</span>
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-500" />
              <span>Payload CMS Studio</span>
            </CardTitle>
            <CardDescription>
              Manage blog articles, courses, projects, experience, and Cloudflare R2 media.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <a href={`${CMS_URL}/admin`} target="_blank" rel="noreferrer">
              <Button variant="primary" size="sm">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Payload CMS</span>
              </Button>
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
