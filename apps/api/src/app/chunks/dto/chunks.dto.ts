import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class CreateChunkDto {
  @ApiProperty({ example: 'Manikanta specializes in distributed systems.' })
  @IsString()
  @IsNotEmpty()
  text!: string;
}

export class UpdateChunkDto {
  @ApiProperty({ example: 'Manikanta architects scalable Next.js + NestJS platforms.' })
  @IsString()
  @IsNotEmpty()
  text!: string;
}

export class BulkAddChunksDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  chunks!: string[];
}

export class BulkDeleteChunksDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids!: string[];
}
