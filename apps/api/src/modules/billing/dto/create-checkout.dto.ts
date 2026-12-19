import { ApiProperty } from '@nestjs/swagger';
import {
  BILLING_INTERVALS,
  type BillingInterval,
  type PlanCode,
} from '@pms/shared';
import { IsIn } from 'class-validator';

const PAID_PLAN_CODES = ['STARTER', 'PRO', 'BUSINESS'] as const;

export class CreateCheckoutDto {
  @ApiProperty({ enum: PAID_PLAN_CODES, example: 'PRO' })
  @IsIn(PAID_PLAN_CODES)
  plan!: Exclude<PlanCode, 'FREE'>;

  @ApiProperty({ enum: BILLING_INTERVALS, example: 'MONTHLY' })
  @IsIn(BILLING_INTERVALS)
  interval!: BillingInterval;
}
