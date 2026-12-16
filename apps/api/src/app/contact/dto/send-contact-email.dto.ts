import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { SendContactEmailRequest } from '@org/shared';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SendContactEmailDto implements SendContactEmailRequest {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'jane@company.com' })
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(180)
  email!: string;

  @ApiProperty({ example: 'Full-Time Engineering Role' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  topic!: string;

  @ApiProperty({ example: 'Hello, we would love to discuss an engineering role.' })
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(3000)
  message!: string;

  @ApiPropertyOptional({ example: '+14155552671' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phoneNo?: string;

  @ApiPropertyOptional({ example: 'Acme Corp' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  company?: string;

  @ApiPropertyOptional({ example: 'United States' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;
}
