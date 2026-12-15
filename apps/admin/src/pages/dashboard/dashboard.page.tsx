import { Link } from 'react-router-dom';
import {
  Database,
  ExternalLink,
  Layers,
  PlusCircle,
  RefreshCw,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useChunkStatsQuery, useUsersQuery } from '@org/internal-sdk';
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

export function DashboardPage() {
  const {
    data: stats,
    isLoading: statsLoading,
    isFetching: statsFetching,
    refetch: refetchStats,
  } = useChunkStatsQuery();

  const { data: usersData, isLoading: usersLoading } = useUsersQuery();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">System Overview</h1>
          <p className="text-xs text-zinc-500">
            Monitor Jarvis AI retrieval corpus, registered users, and Payload CMS content.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetchStats()}
            disabled={statsFetching}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${statsFetching ? 'animate-spin' : ''}`}
            />
            <span>Sync Stats</span>
          </Button>
          <Link to="/chunks/new">
            <Button variant="primary" size="sm">
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Chunk</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
              <span>Collection: {stats?.collectionName || 'portfolio'}</span>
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
              {usersLoading ? (
                <Spinner size="sm" />
              ) : (
                (usersData?.items.length ?? 0)
              )}
            </div>
            <p className="text-[11px] text-zinc-500">
              Better Auth unified accounts &amp; sessions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500">
              Editorial &amp; Portfolio CMS
            </CardTitle>
            <Layers className="w-4 h-4 text-zinc-400" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-sm font-semibold text-zinc-900">
              Payload CMS v3 + Cloudflare R2
            </div>
            <p className="text-[11px] text-zinc-500">
              Articles, Projects, Technologies, Experience, Education, Resume
            </p>
          </CardContent>
        </Card>
      </div>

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
            <CardTitle>Payload CMS Studio</CardTitle>
            <CardDescription>
              Manage blog articles, courses, projects, experience, and resume assets.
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
