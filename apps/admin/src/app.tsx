import * as React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Spinner } from '@org/ui';
import { ProtectedRoute } from './components/protected-route';
import { GuestRoute } from './components/guest-route';
import { DashboardLayout } from './layout/dashboard-layout';

const LoginPage = React.lazy(() =>
  import('./pages/auth/login.page').then((m) => ({ default: m.LoginPage })),
);
const DashboardPage = React.lazy(() =>
  import('./pages/dashboard/dashboard.page').then((m) => ({
    default: m.DashboardPage,
  })),
);
const ChunksPage = React.lazy(() =>
  import('./pages/chunks/chunks.page').then((m) => ({ default: m.ChunksPage })),
);
const NewChunkPage = React.lazy(() =>
  import('./pages/chunks/new-chunk.page').then((m) => ({
    default: m.NewChunkPage,
  })),
);
const UploadChunksPage = React.lazy(() =>
  import('./pages/chunks/upload-chunks.page').then((m) => ({
    default: m.UploadChunksPage,
  })),
);
const UsersPage = React.lazy(() =>
  import('./pages/users/users.page').then((m) => ({ default: m.UsersPage })),
);
const SettingsPage = React.lazy(() =>
  import('./pages/settings/settings.page').then((m) => ({
    default: m.SettingsPage,
  })),
);

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Spinner />
    </div>
  );
}

export function App() {
  return (
    <React.Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Guest Routes */}
        <Route element={<GuestRoute redirectTo="/dashboard" />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Protected Admin Routes */}
        <Route element={<ProtectedRoute redirectTo="/login" />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Knowledge Base */}
            <Route path="/chunks" element={<ChunksPage />} />
            <Route path="/chunks/new" element={<NewChunkPage />} />
            <Route path="/chunks/upload" element={<UploadChunksPage />} />

            {/* Manage */}
            <Route path="/users" element={<UsersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </React.Suspense>
  );
}
