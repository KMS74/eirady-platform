import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  PaymentMethod,
  type PaymentAllocationStrategy,
  type PaymentMethod as PaymentMethodValue,
} from '@pms/shared';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { IsIsoCalendarDate } from '../../../common/decorators/is-iso-calendar-date.decorator.js';

export const ALLOCATION_STRATEGIES = ['FIFO', 'MANUAL'] as const;

export class ManualAllocationInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  rentScheduleId: string;

  @ApiProperty({ example: 12000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  amount: number;
}

export class CreatePaymentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  leaseId: string;

  @ApiProperty({ example: 12000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  amount: number;

  @ApiProperty({ example: '2026-12-12' })
  @IsIsoCalendarDate()
  paymentDate: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.INSTAPAY })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethodValue;

  @ApiPropertyOptional({ example: 'IP-20261212-8841' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenceNumber?: string;

  @ApiPropertyOptional({ example: 'تحصيل إيجار شهر ديسمبر عبر إنستاباي' })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  notes?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  receiptAttachmentId?: string;

  @ApiPropertyOptional({
    description:
      'Optional client-generated idempotency key preventing duplicate posting on network retries',
    example: 'pay-req-9a21f4c1',
  })
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(120)
  idempotencyKey?: string;

  @ApiPropertyOptional({
    enum: ALLOCATION_STRATEGIES,
    default: 'FIFO',
    description:
      'FIFO allocates oldest due schedules first; MANUAL applies caller-specified schedule allocations',
  })
  @IsOptional()
  @IsIn(ALLOCATION_STRATEGIES)
  allocationStrategy?: PaymentAllocationStrategy;

  @ApiPropertyOptional({
    type: [ManualAllocationInputDto],
    description:
      'Used when allocationStrategy is MANUAL. Any unallocated remainder becomes lease credit.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(120)
  @ValidateNested({ each: true })
  @Type(() => ManualAllocationInputDto)
  manualAllocations?: ManualAllocationInputDto[];
}
