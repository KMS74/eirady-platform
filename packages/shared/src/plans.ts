import { FinancialReportType } from './enums';

export const PLAN_CODES = ['FREE', 'STARTER', 'PRO', 'BUSINESS'] as const;
export const PlanCode = {
  FREE: 'FREE',
  STARTER: 'STARTER',
  PRO: 'PRO',
  BUSINESS: 'BUSINESS',
} as const;
export type PlanCode = (typeof PLAN_CODES)[number];

export const BILLING_INTERVALS = ['MONTHLY', 'ANNUAL'] as const;
export const BillingInterval = {
  MONTHLY: 'MONTHLY',
  ANNUAL: 'ANNUAL',
} as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const SUBSCRIPTION_STATUSES = [
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'CANCELED',
  'EXPIRED',
] as const;
export const SubscriptionStatus = {
  TRIALING: 'TRIALING',
  ACTIVE: 'ACTIVE',
  PAST_DUE: 'PAST_DUE',
  CANCELED: 'CANCELED',
  EXPIRED: 'EXPIRED',
} as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const BILLING_INVOICE_STATUSES = [
  'PENDING',
  'PAID',
  'FAILED',
  'EXPIRED',
] as const;
export const BillingInvoiceStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  EXPIRED: 'EXPIRED',
} as const;
export type BillingInvoiceStatus = (typeof BILLING_INVOICE_STATUSES)[number];

export const BillingErrorCode = {
  PLAN_LIMIT_REACHED: 'PLAN_LIMIT_REACHED',
  FEATURE_NOT_IN_PLAN: 'FEATURE_NOT_IN_PLAN',
  PENDING_CHECKOUT_EXISTS: 'PENDING_CHECKOUT_EXISTS',
} as const;
export type BillingErrorCode =
  (typeof BillingErrorCode)[keyof typeof BillingErrorCode];

export const FEATURE_KEYS = [
  'reportsAll',
  'reportsExport',
  'receiptBranding',
  'unitInspections',
  // Roadmap flags (defined now so tier comparison & entitlement gating are future-ready)
  'leaseRenewals',
  'contractTemplates',
  'tenantPortal',
  'maintenance',
  'utilities',
  'whatsappReminders',
  'emailReminders',
] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];

export const PLAN_LIMIT_RESOURCES = ['units', 'properties', 'storageMb'] as const;
export type PlanLimitResource = (typeof PLAN_LIMIT_RESOURCES)[number];

export interface PlanLimits {
  /** Maximum active (non-archived) units; null = unlimited */
  units: number | null;
  /** Maximum active (non-archived) properties; null = unlimited */
  properties: number | null;
  /** Total attachment storage cap in MiB */
  storageMb: number;
  /** Monthly outbound reminder messages quota (Phase B roadmap) */
  monthlyMessages: number;
}

export interface PlanDefinition {
  code: PlanCode;
  rank: number;
  priceEgp: Record<BillingInterval, number>;
  limits: PlanLimits;
  features: Record<FeatureKey, boolean>;
  highlighted?: boolean;
}

export const TRIAL_DAYS = 14;
export const TRIAL_EXTENSION_ELIGIBLE_DAYS = 5;
export const GRACE_DAYS = 3;
export const TRIAL_PLAN: PlanCode = PlanCode.PRO;
export const CHECKOUT_SESSION_TTL_MINUTES = 30;

export const PLAN_RANK: Record<PlanCode, number> = {
  FREE: 0,
  STARTER: 1,
  PRO: 2,
  BUSINESS: 3,
};

export const FREE_BASIC_REPORT_TYPES: readonly FinancialReportType[] = [
  FinancialReportType.RENT_COLLECTION,
  FinancialReportType.OUTSTANDING_BALANCES,
  FinancialReportType.OVERDUE_RENT,
] as const;

export const PLANS: Record<PlanCode, PlanDefinition> = {
  FREE: {
    code: 'FREE',
    rank: 0,
    priceEgp: {
      MONTHLY: 0,
      ANNUAL: 0,
    },
    limits: {
      units: 3,
      properties: 1,
      storageMb: 200,
      monthlyMessages: 0,
    },
    features: {
      reportsAll: false,
      reportsExport: false,
      receiptBranding: false,
      unitInspections: false,
      leaseRenewals: false,
      contractTemplates: false,
      tenantPortal: false,
      maintenance: false,
      utilities: false,
      whatsappReminders: false,
      emailReminders: false,
    },
  },
  STARTER: {
    code: 'STARTER',
    rank: 1,
    priceEgp: {
      MONTHLY: 149,
      ANNUAL: 1490,
    },
    limits: {
      units: 6,
      properties: 3,
      storageMb: 2048,
      monthlyMessages: 0,
    },
    features: {
      reportsAll: true,
      reportsExport: true,
      receiptBranding: true,
      unitInspections: true,
      leaseRenewals: true,
      contractTemplates: false,
      tenantPortal: false,
      maintenance: false,
      utilities: false,
      whatsappReminders: false,
      emailReminders: true,
    },
  },
  PRO: {
    code: 'PRO',
    rank: 2,
    highlighted: true,
    priceEgp: {
      MONTHLY: 349,
      ANNUAL: 3490,
    },
    limits: {
      units: 25,
      properties: null,
      storageMb: 10240,
      monthlyMessages: 300,
    },
    features: {
      reportsAll: true,
      reportsExport: true,
      receiptBranding: true,
      unitInspections: true,
      leaseRenewals: true,
      contractTemplates: true,
      tenantPortal: true,
      maintenance: true,
      utilities: false,
      whatsappReminders: true,
      emailReminders: true,
    },
  },
  BUSINESS: {
    code: 'BUSINESS',
    rank: 3,
    priceEgp: {
      MONTHLY: 799,
      ANNUAL: 7990,
    },
    limits: {
      units: 100,
      properties: null,
      storageMb: 51200,
      monthlyMessages: 1500,
    },
    features: {
      reportsAll: true,
      reportsExport: true,
      receiptBranding: true,
      unitInspections: true,
      leaseRenewals: true,
      contractTemplates: true,
      tenantPortal: true,
      maintenance: true,
      utilities: true,
      whatsappReminders: true,
      emailReminders: true,
    },
  },
};

export const ORDERED_PLANS: readonly PlanDefinition[] = PLAN_CODES.map(
  (code) => PLANS[code],
);

export function isBasicFreeReport(reportType: FinancialReportType): boolean {
  return FREE_BASIC_REPORT_TYPES.includes(reportType);
}

export function getMinimumPlanForFeature(feature: FeatureKey): PlanCode {
  for (const code of PLAN_CODES) {
    if (PLANS[code].features[feature]) {
      return code;
    }
  }
  return PlanCode.BUSINESS;
}

export function getMinimumPlanForLimit(
  resource: PlanLimitResource,
  desiredAmount: number,
): PlanCode {
  for (const code of PLAN_CODES) {
    const cap = PLANS[code].limits[resource];
    if (cap === null || cap >= desiredAmount) {
      return code;
    }
  }
  return PlanCode.BUSINESS;
}

export function isTrialExtensionEligible(input: {
  billingMode?: 'live' | 'sandbox';
  effectivePlan: PlanCode;
  status: SubscriptionStatus;
  daysRemainingInTrial: number | null;
}): boolean {
  if (input.billingMode !== 'sandbox') {
    return false;
  }
  if (input.status === SubscriptionStatus.TRIALING) {
    return (
      input.daysRemainingInTrial !== null &&
      input.daysRemainingInTrial <= TRIAL_EXTENSION_ELIGIBLE_DAYS
    );
  }
  return input.effectivePlan === PlanCode.FREE;
}
