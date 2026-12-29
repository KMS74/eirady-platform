import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  DepositTransactionType,
  LeaseStatus,
  PaymentMethod,
  RentEscalationType,
  RentRoundingMode,
  type DepositTransactionType as DepositTransactionTypeValue,
  type LeaseStatus as LeaseStatusValue,
  type PaymentMethod as PaymentMethodValue,
  type RentEscalationType as RentEscalationTypeValue,
  type RentRoundingMode as RentRoundingModeValue,
} from '@pms/shared';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { IsIsoCalendarDate } from '../../../common/decorators/is-iso-calendar-date.decorator.js';

export class UpdateLeaseDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Editable only while DRAFT' })
  @IsOptional()
  @IsUUID()
  propertyId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Editable only while DRAFT' })
  @IsOptional()
  @IsUUID()
  unitId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Editable on DRAFT or ACTIVE with no financial activity or deposits',
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({
    example: '2027-01-01',
    description: 'Editable on DRAFT or ACTIVE with no financial activity',
  })
  @IsOptional()
  @IsIsoCalendarDate()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2027-12-31',
    description:
      'Editable on DRAFT, ACTIVE with no financial activity, or extended later on any ACTIVE lease',
  })
  @IsOptional()
  @IsIsoCalendarDate()
  endDate?: string;

  @ApiPropertyOptional({
    example: 12000,
    description: 'Editable on DRAFT or ACTIVE with no financial activity',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  monthlyRent?: number;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 31,
    description: 'Editable on DRAFT or ACTIVE with no financial activity',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(31)
  dueDay?: number;

  @ApiPropertyOptional({
    example: 24000,
    description: 'Editable on DRAFT or ACTIVE with no financial activity (>= held deposit)',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  securityDeposit?: number;

  @ApiPropertyOptional({
    enum: RentEscalationType,
    description: 'Editable on DRAFT or ACTIVE with no financial activity',
  })
  @IsOptional()
  @IsEnum(RentEscalationType)
  escalationType?: RentEscalationTypeValue;

  @ApiPropertyOptional({
    example: 10,
    nullable: true,
    description: 'Editable on DRAFT or ACTIVE with no financial activity',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  escalationValue?: number | null;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 60,
    description: 'Editable on DRAFT or ACTIVE with no financial activity',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  escalationIntervalMonths?: number;

  @ApiPropertyOptional({
    enum: RentRoundingMode,
    description: 'Editable on DRAFT or ACTIVE with no financial activity',
  })
  @IsOptional()
  @IsEnum(RentRoundingMode)
  escalationRounding?: RentRoundingModeValue;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  contractAttachmentId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  notes?: string | null;

  @ApiPropertyOptional({
    description:
      'Mandatory audit reason when modifying contractual terms or extending an ACTIVE lease',
    example: 'تمديد العقد لمدة سنة إضافية بالاتفاق مع المستأجر',
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason?: string;
}

export class DeleteLeaseDto {
  @ApiProperty({
    description: 'Mandatory audit reason for deleting an eligible lease',
    example: 'تم إنشاء العقد بالخطأ قبل التوقيع الفعلي',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}

export class TerminateLeaseDto {
  @ApiProperty({ example: '2026-12-31' })
  @IsIsoCalendarDate()
  terminatedAt: string;

  @ApiProperty({ example: 'إنهاء العقد بالتراضي وتسليم الوحدة' })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason: string;
}

export class AmendLeaseRentDto {
  @ApiProperty({
    example: '2027-03-01',
    description:
      'Effective period start date (YYYY-MM-DD). Only unallocated schedules on or after this date are updated.',
  })
  @IsIsoCalendarDate()
  effectiveFromPeriodStart: string;

  @ApiProperty({ example: 14000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  newRent: number;

  @ApiProperty({ example: 'ملحق زيادة الإيجار السنوي المتفق عليه' })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason: string;
}

export class CreateDepositTransactionDto {
  @ApiProperty({
    enum: DepositTransactionType,
    example: DepositTransactionType.COLLECTION,
  })
  @IsEnum(DepositTransactionType)
  type: DepositTransactionTypeValue;

  @ApiProperty({ example: 24000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  amount: number;

  @ApiProperty({ example: '2026-12-12' })
  @IsIsoCalendarDate()
  transactionDate: string;

  @ApiPropertyOptional({ enum: PaymentMethod, example: PaymentMethod.INSTAPAY })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethodValue;

  @ApiPropertyOptional({ example: 'IP-DEP-8821' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenceNumber?: string;

  @ApiPropertyOptional({ example: 'تحصيل مبلغ التأمين عند التعاقد' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  attachmentId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Optional FINALIZED MOVE_OUT unit inspection ID backing a DEDUCTION transaction',
  })
  @IsOptional()
  @IsUUID()
  sourceInspectionId?: string;
}

export class ReverseDepositTransactionDto {
  @ApiProperty({ example: 'عكس قيد تأمين مسجل بالخطأ' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}

export class ListLeasesQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  propertyId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  unitId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ enum: LeaseStatus })
  @IsOptional()
  @IsEnum(LeaseStatus)
  status?: LeaseStatusValue;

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

  @ApiPropertyOptional({ default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
