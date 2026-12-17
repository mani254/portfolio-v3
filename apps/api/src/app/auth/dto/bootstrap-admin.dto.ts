import { ApiProperty } from '@nestjs/swagger';
import type {
  BootstrapAdminRequest,
  BootstrapAdminStatusResponse,
} from '@org/shared';
import { IsEmail, IsNotEmpty, IsString, Length, MinLength } from 'class-validator';

export class BootstrapAdminRequestDto implements BootstrapAdminRequest {
  @ApiProperty({
    description: 'Full name of the initial master administrator',
    example: 'Manikanta Mamidi',
  })
  @IsString({ message: 'Name must be a string' })
  @IsNotEmpty({ message: 'Name is required' })
  @Length(2, 50, { message: 'Name must be between 2 and 50 characters' })
  name!: string;

  @ApiProperty({
    description: 'Administrator email address',
    example: 'admin@example.com',
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email!: string;

  @ApiProperty({
    description: 'Strong password (minimum 8 characters)',
    example: 'AdminPassword123!',
  })
  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password!: string;
}

export class BootstrapAdminStatusResponseDto
  implements BootstrapAdminStatusResponse
{
  @ApiProperty({
    description: 'True only when zero users exist in the database',
    example: true,
  })
  canBootstrap!: boolean;
}
