import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  InspectionType,
  ItemCondition,
  type InspectionType as InspectionTypeValue,
  type ItemCondition as ItemConditionValue,
} from '@pms/shared';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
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

export class CreateInspectionDto {
  @ApiProperty({ enum: InspectionType, example: InspectionType.MOVE_IN })
  @IsEnum(InspectionType)
  type: InspectionTypeValue;

  @ApiPropertyOptional({
    example: '2026-12-26',
    description: 'Inspection calendar date (YYYY-MM-DD). Defaults to today in owner timezone.',
  })
  @IsOptional()
  @IsIsoCalendarDate()
  inspectedAt?: string;

  @ApiPropertyOptional({ example: 14520.5, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  electricityMeter?: number | null;

  @ApiPropertyOptional({ example: 320.25, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  waterMeter?: number | null;

  @ApiPropertyOptional({ example: 812.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  gasMeter?: number | null;

  @ApiPropertyOptional({ example: 3, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  keysCount?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  generalNotes?: string | null;

  @ApiPropertyOptional({ example: 150.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  electricityCardBalance?: number | null;

  @ApiPropertyOptional({ example: 80.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  waterCardBalance?: number | null;

  @ApiPropertyOptional({ example: 60.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  gasCardBalance?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  electricityCardHandedOver?: boolean | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  waterCardHandedOver?: boolean | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  gasCardHandedOver?: boolean | null;

  @ApiPropertyOptional({
    description:
      'For MOVE_IN inspections: clone checklist structure (items, quantities, rooms — no prior notes or photos) from the previous lease inspection on this unit',
  })
  @IsOptional()
  @IsBoolean()
  cloneFromPreviousUnitInspection?: boolean;
}

export class UpdateInspectionDto {
  @ApiPropertyOptional({ example: '2026-12-26' })
  @IsOptional()
  @IsIsoCalendarDate()
  inspectedAt?: string;

  @ApiPropertyOptional({ example: 14520.5, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  electricityMeter?: number | null;

  @ApiPropertyOptional({ example: 320.25, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  waterMeter?: number | null;

  @ApiPropertyOptional({ example: 812.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  gasMeter?: number | null;

  @ApiPropertyOptional({ example: 150.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  electricityCardBalance?: number | null;

  @ApiPropertyOptional({ example: 80.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  waterCardBalance?: number | null;

  @ApiPropertyOptional({ example: 60.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  gasCardBalance?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  electricityCardHandedOver?: boolean | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  waterCardHandedOver?: boolean | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsBoolean()
  gasCardHandedOver?: boolean | null;

  @ApiPropertyOptional({ example: 3, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  keysCount?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  generalNotes?: string | null;
}

export class InspectionItemInputDto {
  @ApiProperty({ example: 'WALLS_PAINT' })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  areaKey: string;

  @ApiProperty({ example: 'الدهانات والحوائط' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  label: string;

  @ApiProperty({ enum: ItemCondition, example: ItemCondition.GOOD })
  @IsEnum(ItemCondition)
  condition: ItemConditionValue;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @ApiPropertyOptional({ example: 2, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  quantity?: number | null;

  @ApiPropertyOptional({ example: 'المطبخ', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  room?: string | null;

  @ApiPropertyOptional({ example: 1500.0, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999)
  estimatedRepairCost?: number | null;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  @Max(200)
  sortOrder: number;
}

export class UpsertInspectionItemsDto {
  @ApiProperty({ type: [InspectionItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => InspectionItemInputDto)
  items: InspectionItemInputDto[];
}

export class AttachInspectionPhotoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  attachmentId: string;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description:
      'Optional checklist item ID to attach this photo to; omit for a general unit photo',
  })
  @IsOptional()
  @IsUUID()
  inspectionItemId?: string | null;
}

export class ReopenInspectionDto {
  @ApiProperty({
    example: 'Correction of electricity meter reading typo (1250 instead of 12500)',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason: string;
}

export class CreateInspectionAddendumDto {
  @ApiProperty({
    example: 'Tenant reported bedroom AC remote missing within 48 hours of handover.',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(3000)
  note: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Optional uploaded INSPECTION image attachment IDs to link to this addendum',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUUID('4', { each: true })
  attachmentIds?: string[];
}

export class CreateShareLinkDto {
  @ApiPropertyOptional({
    example: 14,
    description: 'Link validity in days (1–90). Defaults to 14 days.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  expiresInDays?: number;
}

export class AcknowledgeInspectionDto {
  @ApiProperty({ example: 'أحمد محمد علي' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  signerName: string;

  @ApiPropertyOptional({
    example: 'أقر باستلام الوحدة بالحالة المذكورة.',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string | null;

  @ApiProperty({
    description: 'PNG data URL (data:image/png;base64,...) captured from the touch/mouse signature canvas',
  })
  @IsString()
  @MinLength(30)
  @MaxLength(400000)
  signatureDataUrl: string;
}
