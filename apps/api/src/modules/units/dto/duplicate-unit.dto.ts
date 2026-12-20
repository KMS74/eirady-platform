import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class DuplicateUnitCopyDto {
  @ApiProperty({
    example: '102',
    description: 'Unique unit number for this duplicated unit',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  unitNumber: string;

  @ApiPropertyOptional({
    example: '2',
    nullable: true,
    description:
      'Optional floor for this copy; omit to fall back to dto.floor or source floor, or pass null/empty string to clear',
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  floor?: string | null;
}

export class DuplicateUnitDto {
  @ApiPropertyOptional({
    type: [DuplicateUnitCopyDto],
    description:
      'Per-copy specifications with individual unit numbers and optional floor overrides (1 to 50)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => DuplicateUnitCopyDto)
  copies?: DuplicateUnitCopyDto[];

  @ApiPropertyOptional({
    type: [String],
    example: ['102', '103', '104'],
    description:
      'Legacy list of unique unit numbers (1 to 50) when all copies share the same floor',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(60, { each: true })
  unitNumbers?: string[];

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Optional target property ID; defaults to the source unit property',
  })
  @IsOptional()
  @IsUUID()
  propertyId?: string;

  @ApiPropertyOptional({
    example: '4',
    nullable: true,
    description:
      'Optional default floor override applied to copies without an explicit floor; omit to inherit source floor',
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  floor?: string | null;
}

