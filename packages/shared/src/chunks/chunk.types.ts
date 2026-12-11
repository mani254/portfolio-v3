export interface ChunkDto {
  id: string;
  text: string;
  metadata?: Record<string, unknown>;
}

export interface ChunkStatsDto {
  total: number;
  collectionName: string;
  vectorStore: 'local' | 'chroma';
}

export interface ChunkListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ChunkListResponse {
  items: ChunkDto[];
  meta: ChunkListMeta;
}

export interface ChunkListQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateChunkRequest {
  text: string;
}

export interface UpdateChunkRequest {
  text: string;
}

export interface BulkAddChunksRequest {
  chunks: string[];
}

export interface BulkDeleteChunksRequest {
  ids: string[];
}

export interface ChunkUploadResponse {
  added: number;
  filename: string;
}
