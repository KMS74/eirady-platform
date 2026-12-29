import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  RentEscalationType,
  RentRoundingMode,
  SUPPORTED_CURRENCIES,
  type RentEscalationType as RentEscalationTypeValue,
  type RentRoundingMode as RentRoundingModeValue,
  type SupportedCurrency,
} from '@pms/shared';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsIsoCalendarDate } from '../../../common/decorators/is-iso-calendar-date.decorator.js';

export const INITIAL_LEASE_STATUSES = ['DRAFT', 'ACTIVE'] as const;
export type InitialLeaseStatus = (typeof INITIAL_LEASE_STATUSES)[number];

export class CreateLeaseDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  propertyId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  unitId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ example: '2027-01-01' })
  @IsIsoCalendarDate()
  startDate: string;

  @ApiProperty({ example: '2027-12-31' })
  @IsIsoCalendarDate()
  endDate: string;

  @ApiProperty({ example: 12000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  monthlyRent: number;

  @ApiProperty({ minimum: 1, maximum: 31, example: 5 })
  @IsInt()
  @Min(1)
  @Max(31)
  dueDay: number;

  @ApiPropertyOptional({ example: 24000, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  securityDeposit?: number;

  @ApiPropertyOptional({ enum: SUPPORTED_CURRENCIES, default: 'EGP' })
  @IsOptional()
  @IsIn(SUPPORTED_CURRENCIES)
  currency?: SupportedCurrency;

  @ApiPropertyOptional({
    enum: RentEscalationType,
    default: RentEscalationType.NONE,
    description: 'Automatic periodic rent escalation strategy',
  })
  @IsOptional()
  @IsEnum(RentEscalationType)
  escalationType?: RentEscalationTypeValue;

  @ApiPropertyOptional({
    example: 10,
    nullable: true,
    description:
      'Escalation value: percentage (0.01..100) for PERCENT or fixed EGP amount (>0) for FIXED_AMOUNT',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  escalationValue?: number | null;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 60,
    default: 12,
    description: 'Number of months between automatic rent escalation steps',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  escalationIntervalMonths?: number;

  @ApiPropertyOptional({
    enum: RentRoundingMode,
    default: RentRoundingMode.NEAREST_1,
    description: 'Rounding mode applied to each escalated rent step',
  })
  @IsOptional()
  @IsEnum(RentRoundingMode)
  escalationRounding?: RentRoundingModeValue;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  contractAttachmentId?: string;

  @ApiPropertyOptional({ enum: INITIAL_LEASE_STATUSES, default: 'ACTIVE' })
  @IsOptional()
  @IsIn(INITIAL_LEASE_STATUSES)
  status?: InitialLeaseStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  notes?: string;
}
