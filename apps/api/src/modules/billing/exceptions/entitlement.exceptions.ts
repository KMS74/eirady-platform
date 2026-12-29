import { HttpException, HttpStatus } from '@nestjs/common';
import {
  BillingErrorCode,
  type FeatureKey,
  type PlanCode,
  type PlanLimitResource,
} from '@eirady/shared';

export class PlanLimitException extends HttpException {
  constructor(params: {
    resource: PlanLimitResource;
    limit: number;
    current: number;
    requested?: number;
    currentPlan: PlanCode;
    requiredPlan: PlanCode;
  }) {
    const resourceLabel =
      params.resource === 'units'
        ? 'units'
        : params.resource === 'properties'
          ? 'properties'
          : 'storage (MB)';

    super(
      {
        error: 'Payment Required',
        code: BillingErrorCode.PLAN_LIMIT_REACHED,
        message: `Plan limit reached for ${resourceLabel} (${params.current}/${params.limit} on ${params.currentPlan}). Upgrade to ${params.requiredPlan} to continue.`,
        entitlement: {
          resource: params.resource,
          limit: params.limit,
          current: params.current,
          ...(params.requested !== undefined
            ? { requested: params.requested }
            : {}),
          currentPlan: params.currentPlan,
          requiredPlan: params.requiredPlan,
        },
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}

export class FeatureNotInPlanException extends HttpException {
  constructor(params: {
    feature: FeatureKey;
    currentPlan: PlanCode;
    requiredPlan: PlanCode;
  }) {
    super(
      {
        error: 'Payment Required',
        code: BillingErrorCode.FEATURE_NOT_IN_PLAN,
        message: `Feature "${params.feature}" is not included in your current ${params.currentPlan} plan. Upgrade to ${params.requiredPlan} to unlock it.`,
        entitlement: {
          feature: params.feature,
          currentPlan: params.currentPlan,
          requiredPlan: params.requiredPlan,
        },
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
