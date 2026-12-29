import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CostBearer,
  ExpenseCategory,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  PaymentMethod,
  type CostBearer as CostBearerValue,
  type ExpenseCategory as ExpenseCategoryValue,
  type MaintenanceCategory as MaintenanceCategoryValue,
  type MaintenancePriority as MaintenancePriorityValue,
  type MaintenanceStatus as MaintenanceStatusValue,
  type PaymentMethod as PaymentMethodValue,
} from '@pms/shared';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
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

export class CreateMaintenanceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  propertyId: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  unitId?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description:
      'Optional lease ID; auto-resolved to the unit active lease if omitted',
  })
  @IsOptional()
  @IsUUID()
  leaseId?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description:
      'Optional move-out InspectionItem ID when creating a ticket from an inspection comparison row',
  })
  @IsOptional()
  @IsUUID()
  sourceInspectionItemId?: string | null;

  @ApiProperty({ example: 'تسريب مياه أسفل حوض المطبخ' })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string | null;

  @ApiPropertyOptional({
    enum: MaintenanceCategory,
    default: MaintenanceCategory.OTHER,
  })
  @IsOptional()
  @IsEnum(MaintenanceCategory)
  category?: MaintenanceCategoryValue;

  @ApiPropertyOptional({
    enum: MaintenancePriority,
    default: MaintenancePriority.MEDIUM,
  })
  @IsOptional()
  @IsEnum(MaintenancePriority)
  priority?: MaintenancePriorityValue;

  @ApiPropertyOptional({
    enum: CostBearer,
    default: CostBearer.UNDECIDED,
  })
  @IsOptional()
  @IsEnum(CostBearer)
  costBearer?: CostBearerValue;

  @ApiPropertyOptional({ example: 1500, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  estimatedCost?: number | null;

  @ApiPropertyOptional({ example: 'السباك أحمد حسن', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendor?: string | null;

  @ApiPropertyOptional({ example: '2026-12-27' })
  @IsOptional()
  @IsIsoCalendarDate()
  reportedAt?: string;

  @ApiPropertyOptional({
    description:
      'Optional flag: if the selected unit is vacant, set its administrativeStatus to MAINTENANCE',
  })
  @IsOptional()
  @IsBoolean()
  markUnitMaintenance?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUUID('4', { each: true })
  attachmentIds?: string[];
}

export class UpdateMaintenanceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string | null;

  @ApiPropertyOptional({ enum: MaintenanceCategory })
  @IsOptional()
  @IsEnum(MaintenanceCategory)
  category?: MaintenanceCategoryValue;

  @ApiPropertyOptional({ enum: MaintenancePriority })
  @IsOptional()
  @IsEnum(MaintenancePriority)
  priority?: MaintenancePriorityValue;

  @ApiPropertyOptional({ enum: CostBearer })
  @IsOptional()
  @IsEnum(CostBearer)
  costBearer?: CostBearerValue;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  estimatedCost?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendor?: string | null;

  @ApiPropertyOptional({ example: '2026-12-27' })
  @IsOptional()
  @IsIsoCalendarDate()
  reportedAt?: string;
}

export class TransitionMaintenanceStatusDto {
  @ApiProperty({
    enum: [
      MaintenanceStatus.OPEN,
      MaintenanceStatus.IN_PROGRESS,
      MaintenanceStatus.CANCELED,
    ],
  })
  @IsEnum(MaintenanceStatus)
  status: MaintenanceStatusValue;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}

export class ResolveExpenseSettlementDto {
  @ApiProperty({ example: 1200 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99999999)
  amount: number;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CASH })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethodValue;

  @ApiPropertyOptional({ enum: ExpenseCategory })
  @IsOptional()
  @IsEnum(ExpenseCategory)
  category?: ExpenseCategoryValue;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class ResolveDepositDeductionDto {
  @ApiProperty({ example: 800 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99999999)
  amount: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class ResolveMaintenanceDto {
  @ApiProperty({ enum: CostBearer, example: CostBearer.OWNER })
  @IsEnum(CostBearer)
  costBearer: CostBearerValue;

  @ApiPropertyOptional({ example: 1200, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  actualCost?: number | null;

  @ApiPropertyOptional({ example: '2026-12-27' })
  @IsOptional()
  @IsIsoCalendarDate()
  resolvedAt?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendor?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  resolutionNotes?: string | null;

  @ApiPropertyOptional({ type: ResolveExpenseSettlementDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ResolveExpenseSettlementDto)
  createExpense?: ResolveExpenseSettlementDto;

  @ApiPropertyOptional({ type: ResolveDepositDeductionDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ResolveDepositDeductionDto)
  deductFromDeposit?: ResolveDepositDeductionDto;
}

export class AttachMaintenancePhotoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  attachmentId: string;
}

export class ListMaintenanceQueryDto {
  @ApiPropertyOptional({ enum: MaintenanceStatus })
  @IsOptional()
  @IsEnum(MaintenanceStatus)
  status?: MaintenanceStatusValue;

  @ApiPropertyOptional({ enum: MaintenancePriority })
  @IsOptional()
  @IsEnum(MaintenancePriority)
  priority?: MaintenancePriorityValue;

  @ApiPropertyOptional({ enum: MaintenanceCategory })
  @IsOptional()
  @IsEnum(MaintenanceCategory)
  category?: MaintenanceCategoryValue;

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
  leaseId?: string;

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

  @ApiPropertyOptional({ default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
