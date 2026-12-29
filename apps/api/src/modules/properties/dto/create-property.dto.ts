import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  PropertyType,
  type PropertyType as PropertyTypeValue,
} from '@eirady/shared';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreatePropertyDto {
  @ApiProperty({ example: 'عمارة النيل - المعادي' })
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name: string;

  @ApiProperty({
    enum: PropertyType,
    example: PropertyType.RESIDENTIAL_BUILDING,
  })
  @IsEnum(PropertyType)
  propertyType: PropertyTypeValue;

  @ApiProperty({ example: '15 شارع 9، ثكنات المعادي' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  address: string;

  @ApiProperty({ example: 'القاهرة' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city: string;

  @ApiPropertyOptional({ example: 'المعادي' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @ApiPropertyOptional({ example: 'عمارة سكنية مكونة من 6 طوابق ومحلين تجاريين' })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string;
}
