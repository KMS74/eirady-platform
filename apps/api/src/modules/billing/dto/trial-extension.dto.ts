import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  TrialExtensionFeatureKey,
  TrialExtensionPurchaseIntent,
} from '@eirady/shared';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const FEATURE_KEYS = Object.values(TrialExtensionFeatureKey);
const PURCHASE_INTENTS = Object.values(TrialExtensionPurchaseIntent);

export class CreateTrialExtensionRequestDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiProperty({ enum: FEATURE_KEYS, isArray: true })
  @IsArray()
  @ArrayMaxSize(10)
  @IsIn(FEATURE_KEYS, { each: true })
  favoriteFeatures!: TrialExtensionFeatureKey[];

  @ApiProperty({ minLength: 5, maxLength: 1000 })
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  improvementFeedback!: string;

  @ApiProperty({ enum: PURCHASE_INTENTS })
  @IsIn(PURCHASE_INTENTS)
  purchaseIntent!: TrialExtensionPurchaseIntent;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  contactPhone?: string;
}

export class DecideTrialExtensionDto {
  @ApiProperty()
  @IsString()
  @MinLength(16)
  @MaxLength(200)
  token!: string;

  @ApiProperty({ enum: ['APPROVE', 'DECLINE'] })
  @IsIn(['APPROVE', 'DECLINE'])
  decision!: 'APPROVE' | 'DECLINE';

  @ApiPropertyOptional({ minimum: 1, maximum: 90, default: 14 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  days?: number;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  decisionNote?: string;
}
