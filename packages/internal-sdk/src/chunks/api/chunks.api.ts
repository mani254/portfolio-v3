import type {
  BulkAddChunksRequest,
  BulkDeleteChunksRequest,
  ChunkDto,
  ChunkListQuery,
  ChunkListResponse,
  ChunkStatsDto,
  ChunkUploadResponse,
  CreateChunkRequest,
  UpdateChunkRequest,
} from '@org/shared';
import { getApiClient } from '../../http/api-client';

export async function fetchChunkStatsApi(): Promise<ChunkStatsDto> {
  const client = getApiClient();
  return client.get<unknown, ChunkStatsDto>('/chunks/stats');
}

export async function fetchChunksApi(
  query: ChunkListQuery = {},
): Promise<ChunkListResponse> {
  const client = getApiClient();
  return client.get<unknown, ChunkListResponse>('/chunks', { params: query });
}

export async function createChunkApi(
  payload: CreateChunkRequest,
): Promise<ChunkDto> {
  const client = getApiClient();
  return client.post<unknown, ChunkDto>('/chunks', payload);
}

export async function updateChunkApi(
  id: string,
  payload: UpdateChunkRequest,
): Promise<ChunkDto> {
  const client = getApiClient();
  return client.put<unknown, ChunkDto>(`/chunks/${encodeURIComponent(id)}`, payload);
}

export async function deleteChunkApi(id: string): Promise<{ deleted: boolean }> {
  const client = getApiClient();
  return client.delete<unknown, { deleted: boolean }>(
    `/chunks/${encodeURIComponent(id)}`,
  );
}

export async function bulkAddChunksApi(
  payload: BulkAddChunksRequest,
): Promise<{ added: number }> {
  const client = getApiClient();
  return client.post<unknown, { added: number }>('/chunks/bulk', payload);
}

export async function bulkDeleteChunksApi(
  payload: BulkDeleteChunksRequest,
): Promise<{ deleted: number }> {
  const client = getApiClient();
  return client.post<unknown, { deleted: number }>('/chunks/bulk-delete', payload);
}

export async function uploadChunksFileApi(
  file: File,
): Promise<ChunkUploadResponse> {
  const client = getApiClient();
  const formData = new FormData();
  formData.append('file', file);
  return client.post<unknown, ChunkUploadResponse>('/chunks/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}
