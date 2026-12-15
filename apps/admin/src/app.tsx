import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/protected-route';
import { GuestRoute } from './components/guest-route';
import { DashboardLayout } from './layout/dashboard-layout';
import { LoginPage } from './pages/auth/login.page';
import { DashboardPage } from './pages/dashboard/dashboard.page';
import { ChunksPage } from './pages/chunks/chunks.page';
import { NewChunkPage } from './pages/chunks/new-chunk.page';
import { UploadChunksPage } from './pages/chunks/upload-chunks.page';
import { UsersPage } from './pages/users/users.page';
import { SettingsPage } from './pages/settings/settings.page';

export function App() {
  return (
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
  );
}
