import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  Edit2,
  PlusCircle,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useChunksQuery, useDeleteChunkMutation, useUpdateChunkMutation, useBulkDeleteChunksMutation, type ChunkDto } from '@org/internal-sdk';
import {
  Badge,
  Button,
  Checkbox,
  CopyButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  SearchInput,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableEmptyState,
  TableHead,
  TableHeader,
  TablePagination,
  TableRow,
  Textarea,
  notify,
} from '@org/ui';

export function ChunksPage() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());

  const [editingChunk, setEditingChunk] = React.useState<ChunkDto | null>(null);
  const [editText, setEditText] = React.useState('');
  const [deletingChunk, setDeletingChunk] = React.useState<ChunkDto | null>(
    null,
  );

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    setSelectedIds(new Set());
  }, [page, debouncedSearch]);

  const { data, isLoading, isFetching, isError, error, refetch } = useChunksQuery({
    page,
    limit: 15,
    search: debouncedSearch || undefined,
  });

  const updateMutation = useUpdateChunkMutation();
  const deleteMutation = useDeleteChunkMutation();
  const bulkDeleteMutation = useBulkDeleteChunksMutation();

  const chunks = data?.items ?? [];
  const meta = data?.meta;

  const allSelected =
    chunks.length > 0 && chunks.every((c) => selectedIds.has(c.id));
  const someSelected =
    chunks.some((c) => selectedIds.has(c.id)) && !allSelected;

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(chunks.map((c) => c.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const openEditDialog = (chunk: ChunkDto) => {
    setEditingChunk(chunk);
    setEditText(chunk.text);
  };

  const handleSaveEdit = () => {
    if (!editingChunk || !editText.trim()) return;
    updateMutation.mutate(
      { id: editingChunk.id, payload: { text: editText.trim() } },
      {
        onSuccess: () => {
          notify.success('Chunk Updated', 'Re-embedded and saved to vector store.');
          setEditingChunk(null);
        },
        onError: (err) => notify.apiError(err, 'Update Failed'),
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!deletingChunk) return;
    deleteMutation.mutate(deletingChunk.id, {
      onSuccess: () => {
        notify.success('Chunk Deleted', `Removed ${deletingChunk.id}.`);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(deletingChunk.id);
          return next;
        });
        setDeletingChunk(null);
        if (chunks.length === 1 && page > 1) {
          setPage((p) => Math.max(1, p - 1));
        }
      },
      onError: (err) => notify.apiError(err, 'Delete Failed'),
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    bulkDeleteMutation.mutate(
      { ids },
      {
        onSuccess: (res) => {
          notify.success(
            'Chunks Deleted',
            `Removed ${res.deleted} chunk(s) from ChromaDB.`,
          );
          setSelectedIds(new Set());
          if (ids.length >= chunks.length && page > 1) {
            setPage((p) => Math.max(1, p - 1));
          }
        },
        onError: (err) => notify.apiError(err, 'Bulk Delete Failed'),
      },
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Knowledge Base</h1>
          <p className="text-xs text-zinc-500">
            Search, edit, and manage embedded vector chunks for Jarvis AI.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectedIds.size > 0 && (
            <Button
              variant="danger"
              size="sm"
              onClick={handleBulkDelete}
              isLoading={bulkDeleteMutation.isPending}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete ({selectedIds.size})</span>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`}
            />
            <span>Refresh</span>
          </Button>
          <Link to="/chunks/upload">
            <Button variant="outline" size="sm">
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Bulk Upload</span>
            </Button>
          </Link>
          <Link to="/chunks/new">
            <Button variant="primary" size="sm">
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Chunk</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-zinc-200/90 shadow-2xs">
        <div className="w-full sm:w-96">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search knowledge chunks..."
          />
        </div>
        <div className="text-xs text-zinc-500 font-mono shrink-0">
          {meta?.total ?? 0} total
        </div>
      </div>

      {/* Chunks Table */}
      <TableContainer>
        {isLoading ? (
          <div className="py-16 flex justify-center">
            <Spinner />
          </div>
        ) : isError ? (
          <TableEmptyState
            icon={Database}
            title="Failed to load chunks"
            description={
              error instanceof Error
                ? error.message
                : 'Unable to fetch knowledge chunks from the server.'
            }
            action={
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </Button>
            }
          />
        ) : chunks.length === 0 ? (
          <TableEmptyState
            icon={Database}
            title="No chunks found"
            description={
              debouncedSearch
                ? 'Try clearing or adjusting your search query.'
                : 'Add your first chunk or upload a .txt knowledge file.'
            }
            action={
              <Link to="/chunks/new">
                <Button variant="primary" size="sm">
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add Chunk</span>
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleSelectAll}
                      title="Select all chunks on page"
                    />
                  </TableHead>
                  <TableHead className="w-48">Chunk ID</TableHead>
                  <TableHead>Content</TableHead>
                  <TableHead className="w-40 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {chunks.map((chunk) => (
                  <TableRow key={chunk.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(chunk.id)}
                        onChange={(checked) => toggleSelectOne(chunk.id, checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{chunk.id}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xl">
                      <p className="text-zinc-800 leading-relaxed whitespace-pre-wrap break-words">
                        {chunk.text}
                      </p>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <CopyButton
                          value={chunk.text}
                          label="Copy"
                          className="h-7 px-2 text-[11px]"
                        />
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEditDialog(chunk)}
                          aria-label="Edit chunk"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeletingChunk(chunk)}
                          aria-label="Delete chunk"
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <TablePagination
              totalResults={meta?.total ?? 0}
              pageSize={meta?.limit ?? 15}
              currentPage={meta?.page ?? page}
              onPageChange={setPage}
            />
          </>
        )}
      </TableContainer>

      {/* Edit Dialog */}
      <Dialog
        open={Boolean(editingChunk)}
        onOpenChange={(open) => !open && setEditingChunk(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Knowledge Chunk</DialogTitle>
            <DialogDescription>
              Updating this text will regenerate its Gemini embedding in ChromaDB.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Textarea
              rows={5}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              placeholder="Chunk text..."
            />
            <div className="text-[11px] text-zinc-400 text-right font-mono">
              {editText.length} characters
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditingChunk(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveEdit}
              isLoading={updateMutation.isPending}
              disabled={!editText.trim()}
            >
              Save &amp; Re-embed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingChunk)}
        onOpenChange={(open) => !open && setDeletingChunk(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Knowledge Chunk</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently remove this chunk from the vector store?
            </DialogDescription>
          </DialogHeader>
          {deletingChunk && (
            <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700">
              {deletingChunk.text}
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingChunk(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmDelete}
              isLoading={deleteMutation.isPending}
            >
              Delete Chunk
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
