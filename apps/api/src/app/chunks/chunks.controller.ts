import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type {
  ChunkDto,
  ChunkListResponse,
  ChunkStatsDto,
  ChunkUploadResponse,
} from '@org/shared';
import type { FastifyRequest } from 'fastify';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ChunksService } from './chunks.service';
import {
  BulkAddChunksDto,
  BulkDeleteChunksDto,
  CreateChunkDto,
  UpdateChunkDto,
} from './dto/chunks.dto';

@ApiTags('Knowledge Base Chunks')
@ApiBearerAuth('access-token')
@UseGuards(AdminGuard)
@Controller({ path: 'chunks', version: '1' })
export class ChunksController {
  constructor(private readonly chunksService: ChunksService) {}

  @Get('stats')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get vector store knowledge base stats' })
  async getStats(): Promise<ChunkStatsDto> {
    return this.chunksService.getStats();
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List paginated RAG knowledge base chunks' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  async listChunks(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ): Promise<ChunkListResponse> {
    const parsedPage = page !== undefined ? Number(page) : 1;
    const parsedLimit = limit !== undefined ? Number(limit) : 20;
    return this.chunksService.listChunks(
      Number.isFinite(parsedPage) ? parsedPage : 1,
      Number.isFinite(parsedLimit) ? parsedLimit : 20,
      search,
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a single chunk to the knowledge base' })
  async createChunk(@Body() dto: CreateChunkDto): Promise<ChunkDto> {
    return this.chunksService.createChunk(dto.text);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update and re-embed an existing chunk' })
  async updateChunk(
    @Param('id') id: string,
    @Body() dto: UpdateChunkDto,
  ): Promise<ChunkDto> {
    return this.chunksService.updateChunk(id, dto.text);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a chunk from the knowledge base' })
  async deleteChunk(@Param('id') id: string): Promise<{ deleted: boolean }> {
    return this.chunksService.deleteChunk(id);
  }

  @Post('bulk')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Bulk add multiple text chunks' })
  async bulkAddChunks(@Body() dto: BulkAddChunksDto): Promise<{ added: number }> {
    return this.chunksService.bulkAddChunks(dto.chunks);
  }

  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete chunks by IDs' })
  async bulkDeleteChunks(
    @Body() dto: BulkDeleteChunksDto,
  ): Promise<{ deleted: number }> {
    return this.chunksService.bulkDeleteChunks(dto.ids);
  }

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a .txt file to ingest line-by-line chunks' })
  async uploadChunks(
    @Req() req: FastifyRequest,
  ): Promise<ChunkUploadResponse> {
    const file = await req.file({ limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
    if (!file) {
      throw new BadRequestException(
        'No file uploaded. Please upload a .txt file.',
      );
    }

    const isText =
      file.mimetype === 'text/plain' ||
      file.filename.toLowerCase().endsWith('.txt') ||
      file.filename.toLowerCase().endsWith('.md');

    if (!isText) {
      throw new BadRequestException('Only .txt or .md files are allowed');
    }

    const buffer = await file.toBuffer();
    if (file.file.truncated || buffer.byteLength > 2 * 1024 * 1024) {
      throw new BadRequestException('File size must be under 2MB');
    }

    return this.chunksService.uploadChunksFile(file.filename, buffer);
  }
}
