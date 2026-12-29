import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ExpenseCategory,
  PaymentMethod,
  TransactionStatus,
  type ExpenseCategory as ExpenseCategoryValue,
  type PaymentMethod as PaymentMethodValue,
  type TransactionStatus as TransactionStatusValue,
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

export class CreateExpenseDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  propertyId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  unitId?: string;

  @ApiProperty({ example: 2500 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  amount: number;

  @ApiProperty({ enum: ExpenseCategory, example: ExpenseCategory.MAINTENANCE })
  @IsEnum(ExpenseCategory)
  category: ExpenseCategoryValue;

  @ApiProperty({ example: 'صيانة دورية لمصعد العمارة' })
  @IsString()
  @MinLength(3)
  @MaxLength(3000)
  description: string;

  @ApiProperty({ example: '2026-12-12' })
  @IsIsoCalendarDate()
  expenseDate: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CASH })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethodValue;

  @ApiPropertyOptional({ example: 'الشركة الهندسية للمصاعد' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendor?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  attachmentId?: string;

  @ApiPropertyOptional({ example: 'exp-req-4f82a109' })
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(120)
  idempotencyKey?: string;
}

export class ReverseExpenseDto {
  @ApiProperty({
    description: 'Mandatory audit reason for reversing an expense entry',
    example: 'تكرار إدخال نفس فاتورة الكهرباء',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason: string;
}

export class ListExpensesQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  propertyId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  unitId?: string;

  @ApiPropertyOptional({ enum: ExpenseCategory })
  @IsOptional()
  @IsEnum(ExpenseCategory)
  category?: ExpenseCategoryValue;

  @ApiPropertyOptional({ enum: PaymentMethod })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethodValue;

  @ApiPropertyOptional({ enum: TransactionStatus })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatusValue;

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
