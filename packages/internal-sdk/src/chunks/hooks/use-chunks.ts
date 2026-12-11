import type {
  BulkAddChunksRequest,
  BulkDeleteChunksRequest,
  ChunkListQuery,
  CreateChunkRequest,
  UpdateChunkRequest,
} from '@org/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  bulkAddChunksApi,
  bulkDeleteChunksApi,
  createChunkApi,
  deleteChunkApi,
  fetchChunksApi,
  fetchChunkStatsApi,
  updateChunkApi,
  uploadChunksFileApi,
} from '../api/chunks.api';

export const CHUNK_KEYS = {
  all: ['chunks'] as const,
  stats: () => [...CHUNK_KEYS.all, 'stats'] as const,
  list: (query: ChunkListQuery = {}) => [...CHUNK_KEYS.all, 'list', query] as const,
};

export function useChunkStatsQuery() {
  return useQuery({
    queryKey: CHUNK_KEYS.stats(),
    queryFn: fetchChunkStatsApi,
  });
}

export function useChunksQuery(query: ChunkListQuery = {}) {
  return useQuery({
    queryKey: CHUNK_KEYS.list(query),
    queryFn: () => fetchChunksApi(query),
  });
}

export function useCreateChunkMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateChunkRequest) => createChunkApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHUNK_KEYS.all });
    },
  });
}

export function useUpdateChunkMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateChunkRequest }) =>
      updateChunkApi(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHUNK_KEYS.all });
    },
  });
}

export function useDeleteChunkMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteChunkApi(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHUNK_KEYS.all });
    },
  });
}

export function useBulkAddChunksMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BulkAddChunksRequest) => bulkAddChunksApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHUNK_KEYS.all });
    },
  });
}

export function useBulkDeleteChunksMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BulkDeleteChunksRequest) => bulkDeleteChunksApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHUNK_KEYS.all });
    },
  });
}

export function useUploadChunksFileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadChunksFileApi(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHUNK_KEYS.all });
    },
  });
}
