import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class DuplicateUnitDto {
  @ApiProperty({
    type: [String],
    example: ['102', '103', '104'],
    description: 'Unique unit numbers for each duplicated unit (1 to 50)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(60, { each: true })
  unitNumbers: string[];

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
      'Optional floor override applied to all copies; omit to inherit source floor',
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  floor?: string | null;
}

