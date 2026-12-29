import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  PaymentMethod,
  TransactionStatus,
  type PaymentAllocationStrategy,
  type PaymentMethod as PaymentMethodValue,
  type TransactionStatus as TransactionStatusValue,
} from '@pms/shared';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { IsIsoCalendarDate } from '../../../common/decorators/is-iso-calendar-date.decorator.js';
import {
  ALLOCATION_STRATEGIES,
  ManualAllocationInputDto,
} from './create-payment.dto.js';

export class AllocatePaymentCreditDto {
  @ApiPropertyOptional({ enum: ALLOCATION_STRATEGIES, default: 'FIFO' })
  @IsOptional()
  @IsIn(ALLOCATION_STRATEGIES)
  allocationStrategy?: PaymentAllocationStrategy;

  @ApiPropertyOptional({ type: [ManualAllocationInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(120)
  @ValidateNested({ each: true })
  @Type(() => ManualAllocationInputDto)
  manualAllocations?: ManualAllocationInputDto[];
}

export class ReversePaymentDto {
  @ApiProperty({
    description: 'Mandatory audit reason for reversing a posted rent payment',
    example: 'إدخال مكرر لنفس التحويل البنكي',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason: string;
}

export class ListPaymentsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  leaseId?: string;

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

  @ApiPropertyOptional({ enum: PaymentMethod })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethodValue;

  @ApiPropertyOptional({ enum: TransactionStatus })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatusValue;

  @ApiPropertyOptional({
    description:
      'When true, returns only POSTED payments with remaining unallocated lease credit',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' || value === true ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  hasUnallocatedCredit?: boolean;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsIsoCalendarDate()
  fromDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsIsoCalendarDate()
  toDate?: string;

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
