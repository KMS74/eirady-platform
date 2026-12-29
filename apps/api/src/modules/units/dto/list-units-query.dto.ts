import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  UnitAdministrativeStatus,
  UnitOccupancyStatus,
  type UnitAdministrativeStatus as UnitAdministrativeStatusType,
  type UnitOccupancyStatus as UnitOccupancyStatusType,
} from '@eirady/shared';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class ListUnitsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  propertyId?: string;

  @ApiPropertyOptional({ enum: UnitOccupancyStatus })
  @IsOptional()
  @IsEnum(UnitOccupancyStatus)
  occupancyStatus?: UnitOccupancyStatusType;

  @ApiPropertyOptional({ enum: UnitAdministrativeStatus })
  @IsOptional()
  @IsEnum(UnitAdministrativeStatus)
  administrativeStatus?: UnitAdministrativeStatusType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
