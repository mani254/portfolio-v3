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
import { AiService } from '../ai/ai.service';

@Injectable()
export class ChunksService {
  constructor(private readonly aiService: AiService) {}

  private generateChunkId(): string {
    return `chunk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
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
    const collection = await this.ensureCollection();
    const embedding = await this.aiService.getEmbedding(text);
    if (embedding.length === 0) {
      throw new BadRequestException(
        'Embedding generation failed — Gemini returned an empty vector.',
      );
    }

    await collection.upsert({
      ids: [id],
      embeddings: [embedding],
      documents: [text],
      metadatas: [{ createdAt: new Date().toISOString() }],
    });
  }

  async getStats(): Promise<ChunkStatsDto> {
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
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const trimmedSearch = search?.trim().toLowerCase();

    const collection = await this.ensureCollection();
    const all = await collection.get({
      include: ['documents', 'metadatas'],
    });

    let items: ChunkDto[] = (all.ids || []).map((id, i) => ({
      id,
      text: all.documents?.[i] ?? '',
      metadata: (all.metadatas?.[i] as Record<string, unknown> | null) ?? undefined,
    }));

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

    const collection = await this.ensureCollection();
    const existing = await collection.get({ ids: [id], include: [] });
    if (!existing.ids || existing.ids.length === 0) {
      throw new NotFoundException(`Chunk "${id}" not found`);
    }

    await this.embedAndUpsert(id, trimmed);
    return { id, text: trimmed };
  }

  async deleteChunk(id: string): Promise<{ deleted: boolean }> {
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

    let added = 0;
    for (let i = 0; i < validTexts.length; i++) {
      const text = validTexts[i];
      if (!text) continue;
      const id = this.generateChunkId();
      await this.embedAndUpsert(id, text);
      added++;
      if (i < validTexts.length - 1) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    }

    return { added };
  }

  async bulkDeleteChunks(ids: string[]): Promise<{ deleted: number }> {
    if (!ids.length) {
      throw new BadRequestException('ids must be a non-empty array');
    }

    const collection = await this.ensureCollection();
    await collection.delete({ ids });
    return { deleted: ids.length };
  }

  async uploadChunksFile(
    filename: string,
    buffer: Buffer,
  ): Promise<ChunkUploadResponse> {
    const content = buffer.toString('utf8');
    const lines = content
      .split('\n')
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
