import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  BILLING_INTERVALS,
  type BillingInterval,
  type PlanCode,
} from '@eirady/shared';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';

const PAID_PLAN_CODES = ['STARTER', 'PRO', 'BUSINESS'] as const;

export class CreateCheckoutDto {
  @ApiProperty({ enum: PAID_PLAN_CODES, example: 'PRO' })
  @IsIn(PAID_PLAN_CODES)
  plan!: Exclude<PlanCode, 'FREE'>;

  @ApiProperty({ enum: BILLING_INTERVALS, example: 'MONTHLY' })
  @IsIn(BILLING_INTERVALS)
  interval!: BillingInterval;

  @ApiPropertyOptional({
    description:
      'If true, expires any existing active PENDING checkout invoice for this owner before creating a new session',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  replacePending?: boolean;
}
