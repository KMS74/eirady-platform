import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from '@pms/shared';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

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
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate: string;

  @ApiProperty({ example: '2027-12-31' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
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
