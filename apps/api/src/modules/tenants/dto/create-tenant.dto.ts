import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateTenantDto {
  @ApiProperty({ example: 'محمد عبد الرحمن' })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  fullName: string;

  @ApiProperty({ example: '01012345678' })
  @IsString()
  @MinLength(6)
  @MaxLength(30)
  phone: string;

  @ApiPropertyOptional({ example: 'mohamed@example.com' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim().length === 0
      ? undefined
      : typeof value === 'string'
        ? value.trim().toLowerCase()
        : value,
  )
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ example: 'مستأجر منتظم - يعمل مهندس مدني' })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  notes?: string;
}
