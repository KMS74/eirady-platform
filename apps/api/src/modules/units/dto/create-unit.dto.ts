import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  IsUUID,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUnitDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  propertyId: string;

  @ApiProperty({ example: 'شقة 3أ' })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  unitNumber: string;

  @ApiPropertyOptional({ example: '3' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  floor?: string;

  @ApiProperty({ enum: UnitType, example: UnitType.APARTMENT })
  @IsEnum(UnitType)
  unitType: UnitTypeValue;

  @ApiPropertyOptional({ example: 145.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(100000)
  areaSqm?: number;

  @ApiPropertyOptional({ example: 'واجهة بحرية - عداد غاز وكهرباء مستقل' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({
    enum: UnitAdministrativeStatus,
    default: UnitAdministrativeStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(UnitAdministrativeStatus)
  administrativeStatus?: UnitAdministrativeStatusType;
}
