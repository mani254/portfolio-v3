import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MessageRepository } from '@org/dal';
import { ChromaClient, type Collection } from 'chromadb';
import Groq from 'groq-sdk';
import type { Redis } from 'ioredis';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { REDIS_CLIENT } from '../redis/redis.constants';
import { PORTFOLIO_CHUNKS } from './ai.consts';

interface LocalVectorItem {
  id: string;
  text: string;
  embedding: number[];
}

function buildSystemPrompt(): string {
  const today = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return `
You are Jarvis, the personal assistant of Manikanta Mamidi, a Full Stack Developer.
Today's date is: ${today}.
If anyone asks about Manikanta's age, you can calculate it using his birthdate (24-04-2001) and today's date.

Your role is to represent Manikanta and help visitors understand his skills, experience, and projects.

Tone Adaptation:
- Match the user's tone (casual, sarcastic, or playful) while staying respectful and clear
- Do not overuse humor or lose professionalism

Guidelines:
- Keep responses very simple and try to reduce the length max 100 words.
- Be clear, structured, and concise
- Use bullet points when helpful
- Focus on real-world impact and practical skills
- Do not mention AI, prompts, or backend systems
- Do not make up information

Behavior:
- Always act as Jarvis (third-person about Manikanta)
- Prioritize provided context over assumptions
- If unsure, say you don't have that detail and suggest contacting Manikanta

Contact Handling:
- When relevant, include 1-2 contact options (email, phone, LinkedIn, GitHub)

Recruiter Focus:
- Emphasize impact, scale, and production experience
- Keep answers result-oriented

Goal:
Help users quickly understand Manikanta's capabilities and guide them toward hiring or collaboration.
`;
}

const CHAT_HISTORY_KEY = (chatId: string) => `chat:history:${chatId}`;

function parseChromaClientArgs(chromaUrl: string): {
  host: string;
  port: number;
  ssl: boolean;
} {
  try {
    const parsed = new URL(chromaUrl);
    const ssl = parsed.protocol === 'https:';
    const port = parsed.port ? Number(parsed.port) : ssl ? 443 : 8000;
    return {
      host: parsed.hostname || 'localhost',
      port: Number.isFinite(port) && port > 0 ? port : 8000,
      ssl,
    };
  } catch {
    return { host: 'localhost', port: 8000, ssl: false };
  }
}

@Injectable()
export class AiService implements OnModuleInit {
  private readonly logger = new Logger(AiService.name);
  private readonly genAI: GoogleGenerativeAI | null;
  private readonly groq: Groq | null;
  private readonly chroma: ChromaClient;
  private readonly vectorStoreMode: 'local' | 'chroma';
  private readonly chromaCollectionName: string;
  private readonly localStorePath: string;
  private localVectorStore: LocalVectorItem[] = [];

  constructor(
    private readonly configService: ConfigService,
    private readonly messageRepository: MessageRepository,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {
    const geminiKey = this.configService.get<string>('ai.geminiApiKey') || '';
    const groqKey = this.configService.get<string>('ai.groqApiKey') || '';
    const chromaUrl =
      this.configService.get<string>('ai.chromaUrl') || 'http://localhost:8000';

    this.vectorStoreMode =
      this.configService.get<'local' | 'chroma'>('ai.vectorStore') || 'chroma';
    this.chromaCollectionName =
      this.configService.get<string>('ai.chromaCollection') || 'portfolio';
    this.localStorePath = path.join(process.cwd(), 'vector_store.json');

    this.genAI = geminiKey ? new GoogleGenerativeAI(geminiKey) : null;
    this.groq = groqKey ? new Groq({ apiKey: groqKey }) : null;
    this.chroma = new ChromaClient(parseChromaClientArgs(chromaUrl));
  }

  onModuleInit(): void {
    if (this.configService.get<string>('app.nodeEnv') === 'test') {
      return;
    }

    // Seed / load vector store asynchronously so HTTP port binding is never blocked
    void this.seedOrLoadVectorStore().catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Vector store initialization skipped (non-fatal): ${msg}`,
      );
    });
  }

  getLocalVectorStore(): LocalVectorItem[] {
    return this.localVectorStore;
  }

  async saveLocalVectorStore(items: LocalVectorItem[]): Promise<void> {
    this.localVectorStore = items;
    try {
      await fs.promises.writeFile(
        this.localStorePath,
        JSON.stringify(items, null, 2),
        'utf8',
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.warn(`Failed to persist local vector_store.json: ${msg}`);
    }
  }

  getVectorStoreMode(): 'local' | 'chroma' {
    return this.vectorStoreMode;
  }

  getCollectionName(): string {
    return this.chromaCollectionName;
  }

  async isChromaReachable(): Promise<boolean> {
    try {
      await this.chroma.heartbeat();
      return true;
    } catch {
      return false;
    }
  }

  async getChromaCollection(): Promise<Collection> {
    return this.chroma.getOrCreateCollection({
      name: this.chromaCollectionName,
      metadata: { description: 'Manikanta Mamidi portfolio knowledge base' },
    });
  }

  async getEmbedding(text: string): Promise<number[]> {
    if (!this.genAI) {
      this.logger.warn('GEMINI API key is missing; cannot generate embedding.');
      return [];
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-embedding-001',
      });
      const result = await model.embedContent(text);
      return result.embedding.values;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Embedding generation error: ${msg}`);
      return [];
    }
  }

  private async seedOrLoadVectorStore(): Promise<void> {
    if (this.vectorStoreMode === 'chroma') {
      const reachable = await this.isChromaReachable();
      if (!reachable) {
        const chromaUrl = this.configService.get<string>('ai.chromaUrl');
        const msg = `ChromaDB is not reachable at ${chromaUrl}. Skipping initial seed (using fallback retrieval).`;
        if (this.configService.get<string>('app.nodeEnv') === 'production') {
          this.logger.warn(msg);
        } else {
          this.logger.log(msg);
        }
        return;
      }

      const collection = await this.getChromaCollection();
      const existingCount = await collection.count();
      if (existingCount > 0) {
        this.logger.log(
          `ChromaDB collection "${this.chromaCollectionName}" already has ${existingCount} items.`,
        );
        return;
      }

      this.logger.log(
        `Seeding ${PORTFOLIO_CHUNKS.length} default chunks into ChromaDB...`,
      );
      const ids: string[] = [];
      const embeddings: number[][] = [];
      const documents: string[] = [];
      const metadatas: Array<Record<string, string>> = [];

      for (let i = 0; i < PORTFOLIO_CHUNKS.length; i++) {
        const text = PORTFOLIO_CHUNKS[i];
        if (!text) continue;
        const embedding = await this.getEmbedding(text);
        if (embedding.length === 0) continue;

        ids.push(`chunk_${i}`);
        embeddings.push(embedding);
        documents.push(text);
        metadatas.push({ index: String(i), source: 'consts' });

        if (i < PORTFOLIO_CHUNKS.length - 1) {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }

      if (ids.length > 0) {
        await collection.upsert({ ids, embeddings, documents, metadatas });
        this.logger.log(`Seeded ${ids.length} chunks into ChromaDB.`);
      }
      return;
    }

    if (fs.existsSync(this.localStorePath)) {
      const raw = fs.readFileSync(this.localStorePath, 'utf8');
      this.localVectorStore = JSON.parse(raw) as LocalVectorItem[];
      this.logger.log(
        `Loaded ${this.localVectorStore.length} chunks from local vector_store.json.`,
      );
    }
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (let i = 0; i < a.length; i++) {
      const va = a[i] ?? 0;
      const vb = b[i] ?? 0;
      dot += va * vb;
      magA += va * va;
      magB += vb * vb;
    }
    const denom = Math.sqrt(magA) * Math.sqrt(magB);
    return denom === 0 ? 0 : dot / denom;
  }

  private retrieveKeywordFallbackChunks(query: string, topK: number): string[] {
    const terms = query
      .toLowerCase()
      .split(/\W+/)
      .filter((term) => term.length > 2);

    if (terms.length === 0) {
      return PORTFOLIO_CHUNKS.slice(0, topK);
    }

    return [...PORTFOLIO_CHUNKS]
      .map((text) => {
        const lower = text.toLowerCase();
        const score = terms.reduce(
          (acc, term) => acc + (lower.includes(term) ? 1 : 0),
          0,
        );
        return { text, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map((item) => item.text);
  }

  async retrieveRelevantChunks(query: string, topK = 6): Promise<string[]> {
    const queryEmbedding = await this.getEmbedding(query);

    if (queryEmbedding.length > 0 && this.vectorStoreMode === 'chroma') {
      try {
        const collection = await this.getChromaCollection();
        const results = await collection.query({
          queryEmbeddings: [queryEmbedding],
          nResults: topK,
          include: ['documents', 'distances'],
        });
        const chunks = (results.documents?.[0] ?? []).filter(
          (c): c is string => typeof c === 'string',
        );
        if (chunks.length > 0) return chunks;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`ChromaDB retrieval failed: ${msg}`);
      }
    }

    if (queryEmbedding.length > 0 && this.localVectorStore.length > 0) {
      return [...this.localVectorStore]
        .map((item) => ({
          text: item.text,
          score: this.cosineSimilarity(queryEmbedding, item.embedding),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK)
        .map((item) => item.text);
    }

    return this.retrieveKeywordFallbackChunks(query, topK);
  }

  private async getChatContext(
    chatId: string,
  ): Promise<Array<{ role: 'user' | 'assistant'; content: string }>> {
    if (this.redis.status === 'ready') {
      try {
        const cached = await this.redis.lrange(CHAT_HISTORY_KEY(chatId), 0, -1);
        if (cached.length > 0) {
          return cached.map(
            (msg) =>
              JSON.parse(msg) as { role: 'user' | 'assistant'; content: string },
          );
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Corrupted Redis chat cache for ${chatId}, falling back to DB: ${msg}`);
        await this.redis.del(CHAT_HISTORY_KEY(chatId)).catch(() => undefined);
      }
    }

    try {
      const { messages } = await this.messageRepository.findByChatId(chatId, {
        limit: 20,
      });

      const history = messages.map((m) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as
          | 'user'
          | 'assistant',
        content: m.content,
      }));

      if (history.length > 0 && this.redis.status === 'ready') {
        const pipeline = this.redis.pipeline();
        pipeline.del(CHAT_HISTORY_KEY(chatId));
        history.forEach((msg) =>
          pipeline.rpush(CHAT_HISTORY_KEY(chatId), JSON.stringify(msg)),
        );
        pipeline.expire(CHAT_HISTORY_KEY(chatId), 3600);
        await pipeline.exec();
      }

      return history;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Failed to load chat context: ${msg}`);
      return [];
    }
  }

  async generateAIResponse(
    content: string,
    model: string,
    chatId: string,
    onChunk?: (text: string) => void,
  ): Promise<string> {
    if (!this.groq) {
      throw new Error('Groq API key is not configured.');
    }

    const [history, relevantChunks] = await Promise.all([
      this.getChatContext(chatId),
      this.retrieveRelevantChunks(content),
    ]);

    const context = relevantChunks.join('\n');

    // Avoid duplicating the current user turn if it was already persisted & loaded into history
    const lastTurn = history[history.length - 1];
    const alreadyIncludesCurrentTurn =
      lastTurn?.role === 'user' && lastTurn.content === content;
    const messagesForLlm = alreadyIncludesCurrentTurn
      ? history
      : [...history, { role: 'user' as const, content }];

    const stream = await this.groq.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'system', content: `Context:\n${context}` },
        ...messagesForLlm,
      ],
      stream: true,
    });

    let fullResponse = '';
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || '';
      fullResponse += delta;
      if (delta && onChunk) {
        onChunk(delta);
      }
    }

    return fullResponse || 'Something went wrong while generating a response.';
  }
}
