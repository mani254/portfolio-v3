import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateChunkDto {
  @ApiProperty({ example: 'Manikanta specializes in distributed systems.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(8000)
  text!: string;
}

export class UpdateChunkDto {
  @ApiProperty({ example: 'Manikanta architects scalable Next.js + NestJS platforms.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(8000)
  text!: string;
}

export class BulkAddChunksDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @MaxLength(8000, { each: true })
  chunks!: string[];
}

export class BulkDeleteChunksDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  ids!: string[];
}
