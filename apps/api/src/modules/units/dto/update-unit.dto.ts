import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  UnitAdministrativeStatus,
  UnitType,
  type UnitAdministrativeStatus as UnitAdministrativeStatusType,
  type UnitType as UnitTypeValue,
} from '@eirady/shared';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateUnitDto {
  @ApiPropertyOptional({ example: 'شقة 3أ' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  unitNumber?: string;

  @ApiPropertyOptional({ example: '3', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  floor?: string | null;

  @ApiPropertyOptional({ enum: UnitType })
  @IsOptional()
  @IsEnum(UnitType)
  unitType?: UnitTypeValue;

  @ApiPropertyOptional({ example: 145.5, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(100000)
  areaSqm?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiPropertyOptional({ enum: UnitAdministrativeStatus })
  @IsOptional()
  @IsEnum(UnitAdministrativeStatus)
  administrativeStatus?: UnitAdministrativeStatusType;
}
