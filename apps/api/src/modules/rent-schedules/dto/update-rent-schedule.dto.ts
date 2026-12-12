import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateRentScheduleDto {
  @ApiPropertyOptional({ example: '2026-12-10' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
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
