import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  ChunkDto,
  ChunkListResponse,
  ChunkStatsDto,
  ChunkUploadResponse,
} from '@org/shared';
import crypto from 'node:crypto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ChunksService {
  constructor(private readonly aiService: AiService) {}

  private generateChunkId(): string {
    return `chunk_${crypto.randomUUID()}`;
  }

  private isLocalMode(): boolean {
    return this.aiService.getVectorStoreMode() === 'local';
  }

  private async ensureCollection() {
    const reachable = await this.aiService.isChromaReachable();
    if (!reachable) {
      throw new ServiceUnavailableException(
        'ChromaDB is not reachable. Ensure Docker/ChromaDB is running.',
      );
    }
    return this.aiService.getChromaCollection();
  }

  private async embedAndUpsert(id: string, text: string): Promise<void> {
    const embedding = await this.aiService.getEmbedding(text);
    if (embedding.length === 0) {
      throw new BadRequestException(
        'Embedding generation failed — Gemini returned an empty vector.',
      );
    }

    if (this.isLocalMode()) {
      const store = [...this.aiService.getLocalVectorStore()];
      const idx = store.findIndex((item) => item.id === id);
      if (idx >= 0) {
        store[idx] = { id, text, embedding };
      } else {
        store.push({ id, text, embedding });
      }
      await this.aiService.saveLocalVectorStore(store);
      return;
    }

    const collection = await this.ensureCollection();
    await collection.upsert({
      ids: [id],
      embeddings: [embedding],
      documents: [text],
      metadatas: [{ createdAt: new Date().toISOString() }],
    });
  }

  async getStats(): Promise<ChunkStatsDto> {
    if (this.isLocalMode()) {
      return {
        total: this.aiService.getLocalVectorStore().length,
        collectionName: this.aiService.getCollectionName(),
        vectorStore: 'local',
      };
    }

    const collection = await this.ensureCollection();
    const total = await collection.count();
    return {
      total,
      collectionName: this.aiService.getCollectionName(),
      vectorStore: this.aiService.getVectorStoreMode(),
    };
  }

  async listChunks(
    page = 1,
    limit = 20,
    search?: string,
  ): Promise<ChunkListResponse> {
    const safePage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
    const safeLimit = Number.isFinite(limit)
      ? Math.min(100, Math.max(1, Math.trunc(limit)))
      : 20;
    const trimmedSearch = search?.trim().toLowerCase();

    let items: ChunkDto[];
    if (this.isLocalMode()) {
      items = this.aiService.getLocalVectorStore().map((item) => ({
        id: item.id,
        text: item.text,
      }));
    } else {
      const collection = await this.ensureCollection();
      const all = await collection.get({
        include: ['documents', 'metadatas'],
      });

      items = (all.ids || []).map((id, i) => ({
        id,
        text: all.documents?.[i] ?? '',
        metadata:
          (all.metadatas?.[i] as Record<string, unknown> | null) ?? undefined,
      }));
    }

    if (trimmedSearch) {
      items = items.filter((c) => c.text.toLowerCase().includes(trimmedSearch));
    }

    items.sort((a, b) => a.id.localeCompare(b.id));

    const total = items.length;
    const totalPages = Math.ceil(total / safeLimit);
    const paginated = items.slice(
      (safePage - 1) * safeLimit,
      safePage * safeLimit,
    );

    return {
      items: paginated,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages,
      },
    };
  }

  async createChunk(text: string): Promise<ChunkDto> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new BadRequestException('text is required and must not be empty');
    }

    const id = this.generateChunkId();
    await this.embedAndUpsert(id, trimmed);
    return { id, text: trimmed };
  }

  async updateChunk(id: string, text: string): Promise<ChunkDto> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new BadRequestException('text is required and must not be empty');
    }

    if (this.isLocalMode()) {
      const exists = this.aiService
        .getLocalVectorStore()
        .some((item) => item.id === id);
      if (!exists) {
        throw new NotFoundException(`Chunk "${id}" not found`);
      }
      await this.embedAndUpsert(id, trimmed);
      return { id, text: trimmed };
    }

    const collection = await this.ensureCollection();
    const existing = await collection.get({ ids: [id], include: [] });
    if (!existing.ids || existing.ids.length === 0) {
      throw new NotFoundException(`Chunk "${id}" not found`);
    }

    await this.embedAndUpsert(id, trimmed);
    return { id, text: trimmed };
  }

  async deleteChunk(id: string): Promise<{ deleted: boolean }> {
    if (this.isLocalMode()) {
      const store = this.aiService.getLocalVectorStore();
      const filtered = store.filter((item) => item.id !== id);
      if (filtered.length === store.length) {
        throw new NotFoundException(`Chunk "${id}" not found`);
      }
      await this.aiService.saveLocalVectorStore(filtered);
      return { deleted: true };
    }

    const collection = await this.ensureCollection();
    const existing = await collection.get({ ids: [id], include: [] });
    if (!existing.ids || existing.ids.length === 0) {
      throw new NotFoundException(`Chunk "${id}" not found`);
    }

    await collection.delete({ ids: [id] });
    return { deleted: true };
  }

  async bulkAddChunks(chunks: string[]): Promise<{ added: number }> {
    const validTexts = chunks.map((t) => t.trim()).filter((t) => t.length > 0);
    if (validTexts.length === 0) {
      throw new BadRequestException('All provided chunk texts are empty');
    }

    const BATCH_SIZE = 5;
    const ids: string[] = [];
    const embeddings: number[][] = [];
    const documents: string[] = [];
    const metadatas: Array<Record<string, string>> = [];
    const createdAt = new Date().toISOString();

    for (let i = 0; i < validTexts.length; i += BATCH_SIZE) {
      const slice = validTexts.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.all(
        slice.map(async (text) => ({
          id: this.generateChunkId(),
          text,
          embedding: await this.aiService.getEmbedding(text),
        })),
      );

      for (const item of batchResults) {
        if (item.embedding.length === 0) {
          throw new BadRequestException(
            'Embedding generation failed — Gemini returned an empty vector.',
          );
        }
        ids.push(item.id);
        embeddings.push(item.embedding);
        documents.push(item.text);
        metadatas.push({ createdAt });
      }

      if (i + BATCH_SIZE < validTexts.length) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    if (this.isLocalMode()) {
      const store = [...this.aiService.getLocalVectorStore()];
      for (let i = 0; i < ids.length; i++) {
        store.push({
          id: ids[i]!,
          text: documents[i]!,
          embedding: embeddings[i]!,
        });
      }
      await this.aiService.saveLocalVectorStore(store);
      return { added: ids.length };
    }

    const collection = await this.ensureCollection();
    await collection.upsert({ ids, embeddings, documents, metadatas });
    return { added: ids.length };
  }

  async bulkDeleteChunks(ids: string[]): Promise<{ deleted: number }> {
    if (!ids.length) {
      throw new BadRequestException('ids must be a non-empty array');
    }

    if (this.isLocalMode()) {
      const idSet = new Set(ids);
      const store = this.aiService.getLocalVectorStore();
      const filtered = store.filter((item) => !idSet.has(item.id));
      const deleted = store.length - filtered.length;
      await this.aiService.saveLocalVectorStore(filtered);
      return { deleted };
    }

    const collection = await this.ensureCollection();
    const existing = await collection.get({ ids, include: [] });
    const existingIds = existing.ids ?? [];
    if (existingIds.length === 0) {
      return { deleted: 0 };
    }
    await collection.delete({ ids: existingIds });
    return { deleted: existingIds.length };
  }

  async uploadChunksFile(
    filename: string,
    buffer: Buffer,
  ): Promise<ChunkUploadResponse> {
    const content = buffer.toString('utf8');
    const lines = content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));

    if (lines.length === 0) {
      throw new BadRequestException(
        'The uploaded file contains no valid text lines.',
      );
    }

    const { added } = await this.bulkAddChunks(lines);
    return { added, filename };
  }
}
