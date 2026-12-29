import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsIsoCalendarDate } from '../../../common/decorators/is-iso-calendar-date.decorator.js';

export class UpdateRentScheduleDto {
  @ApiPropertyOptional({ example: '2026-12-10' })
  @IsOptional()
  @IsIsoCalendarDate()
  dueDate?: string;

  @ApiPropertyOptional({ example: 12000 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  amountDue?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiProperty({
    description: 'Mandatory audit reason explaining the schedule correction',
    example: 'تعديل تاريخ الاستحقاق بالاتفاق مع المستأجر',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}

export class VoidRentScheduleDto {
  @ApiProperty({
    description: 'Mandatory audit reason for voiding an unallocated rent schedule',
    example: 'إعفاء شهر الصيانة المتفق عليه كتابياً',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}

export class RollbackRentScheduleDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Specific audit log entry ID to roll back to its beforeSnapshot. Defaults to the latest reversible entry.',
  })
  @IsOptional()
  @IsUUID()
  auditLogId?: string;

  @ApiProperty({
    description: 'Mandatory audit reason explaining the rollback',
    example: 'التراجع عن تعديل غير مقصود على القسط',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}

export class RollbackRentSchedulePaymentDto {
  @ApiProperty({
    enum: ['REVERSE_PAYMENT', 'UNALLOCATE_ONLY'],
    description:
      'REVERSE_PAYMENT reverses the linked payment(s) completely; UNALLOCATE_ONLY removes allocation(s) from this schedule and keeps the payment(s) as unallocated lease credit.',
  })
  @IsIn(['REVERSE_PAYMENT', 'UNALLOCATE_ONLY'])
  mode: 'REVERSE_PAYMENT' | 'UNALLOCATE_ONLY';

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description:
      'Optional subset of active payment allocation IDs on this schedule to roll back. Defaults to all active allocations on the schedule.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  allocationIds?: string[];

  @ApiProperty({
    description: 'Mandatory audit reason explaining the payment rollback',
    example: 'تم تسجيل سداد القسط بالخطأ ويجب التراجع عنه',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}
