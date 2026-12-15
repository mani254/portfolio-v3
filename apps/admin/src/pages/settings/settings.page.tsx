import { ExternalLink, Server } from 'lucide-react';
import { getEnvConfig, useChunkStatsQuery } from '@org/internal-sdk';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@org/ui';

const CMS_URL = (
  import.meta.env.VITE_CMS_URL || 'http://localhost:3001'
).replace(/\/$/, '');

export function SettingsPage() {
  const { apiBaseUrl, socketUrl } = getEnvConfig();
  const { data: stats } = useChunkStatsQuery();

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-zinc-900">Settings</h1>
        <p className="text-xs text-zinc-500">
          Connected workspace endpoints and runtime environment status.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Connected Infrastructure</CardTitle>
            <CardDescription>
              Configured from the single root environment file.
            </CardDescription>
          </div>
          <Server className="w-4 h-4 text-zinc-400" />
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-zinc-100">
            <span className="text-zinc-500">NestJS API Base URL</span>
            <Badge variant="secondary">{apiBaseUrl}</Badge>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-zinc-100">
            <span className="text-zinc-500">Socket.IO Gateway URL</span>
            <Badge variant="secondary">{socketUrl}</Badge>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-zinc-100">
            <span className="text-zinc-500">Payload CMS URL</span>
            <Badge variant="secondary">{CMS_URL}</Badge>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-zinc-500">Vector Store Mode</span>
            <Badge variant="success">
              {stats?.vectorStore?.toUpperCase() || 'CHROMA'} (
              {stats?.collectionName || 'portfolio'})
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Site &amp; Editorial Settings</CardTitle>
          <CardDescription>
            Manage site metadata, social links, SEO defaults, and resume PDF inside Payload CMS.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <a href={`${CMS_URL}/admin/globals/site-settings`} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm">
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Payload Site Settings</span>
            </Button>
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
