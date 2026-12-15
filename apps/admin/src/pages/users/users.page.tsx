import * as React from 'react';
import { Users } from 'lucide-react';
import { useUsersQuery } from '@org/internal-sdk';
import {
  Badge,
  SearchInput,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableEmptyState,
  TableHead,
  TableHeader,
  TableRow,
} from '@org/ui';

export function UsersPage() {
  const [search, setSearch] = React.useState('');
  const { data, isLoading } = useUsersQuery(search);
  const users = data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Users</h1>
          <p className="text-xs text-zinc-500">
            View Better Auth registered accounts, roles, and online status.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-zinc-200/90 shadow-2xs">
        <div className="w-full sm:w-80">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search users by name or email (min 3 chars)..."
          />
        </div>

        <div className="text-xs text-zinc-500 font-mono">
          {users.length} {users.length === 1 ? 'user' : 'users'}
        </div>
      </div>

      <TableContainer>
        {isLoading ? (
          <div className="py-16 flex justify-center">
            <Spinner />
          </div>
        ) : users.length === 0 ? (
          <TableEmptyState
            icon={Users}
            title="No users found"
            description="No user accounts match the current search filter."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u._id}>
                  <TableCell className="font-medium text-zinc-900">
                    {u.name}
                  </TableCell>
                  <TableCell className="text-zinc-500">{u.email}</TableCell>
                  <TableCell>
                    <Badge
                      variant={u.role === 'admin' ? 'default' : 'secondary'}
                    >
                      {u.role || 'user'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={u.isOnline ? 'success' : 'outline'}>
                      {u.isOnline ? 'Online' : 'Offline'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TableContainer>
    </div>
  );
}
