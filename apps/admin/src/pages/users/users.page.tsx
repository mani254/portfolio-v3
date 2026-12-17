import * as React from 'react';
import { RefreshCw, Users } from 'lucide-react';
import { useInfiniteUsersQuery } from '@org/internal-sdk';
import {
  Badge,
  Button,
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
  const [debouncedSearch, setDebouncedSearch] = React.useState('');

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteUsersQuery(debouncedSearch);

  const users = React.useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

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
          {hasNextPage ? '+' : ''}
        </div>
      </div>

      <TableContainer>
        {isLoading ? (
          <div className="py-16 flex justify-center">
            <Spinner />
          </div>
        ) : isError ? (
          <TableEmptyState
            icon={Users}
            title="Failed to load users"
            description={
              error instanceof Error
                ? error.message
                : 'Unable to fetch user accounts from the server.'
            }
            action={
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </Button>
            }
          />
        ) : users.length === 0 ? (
          <TableEmptyState
            icon={Users}
            title="No users found"
            description="No user accounts match the current search filter."
          />
        ) : (
          <>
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

            {hasNextPage && (
              <div className="p-3 border-t border-zinc-100 flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchNextPage()}
                  isLoading={isFetchingNextPage}
                >
                  Load More Users
                </Button>
              </div>
            )}
          </>
        )}
      </TableContainer>
    </div>
  );
}
