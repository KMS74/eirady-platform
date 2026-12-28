export const PropertyType = {
  RESIDENTIAL_BUILDING: 'RESIDENTIAL_BUILDING',
  APARTMENT: 'APARTMENT',
  VILLA: 'VILLA',
  COMMERCIAL: 'COMMERCIAL',
  MIXED_USE: 'MIXED_USE',
  OTHER: 'OTHER',
} as const;
export type PropertyType = (typeof PropertyType)[keyof typeof PropertyType];

export const PropertyStatus = {
  ACTIVE: 'ACTIVE',
  ARCHIVED: 'ARCHIVED',
} as const;
export type PropertyStatus = (typeof PropertyStatus)[keyof typeof PropertyStatus];

export const UnitType = {
  APARTMENT: 'APARTMENT',
  STUDIO: 'STUDIO',
  DUPLEX: 'DUPLEX',
  PENTHOUSE: 'PENTHOUSE',
  VILLA: 'VILLA',
  SHOP: 'SHOP',
  OFFICE: 'OFFICE',
  WAREHOUSE: 'WAREHOUSE',
  OTHER: 'OTHER',
} as const;
export type UnitType = (typeof UnitType)[keyof typeof UnitType];

export const UnitAdministrativeStatus = {
  ACTIVE: 'ACTIVE',
  MAINTENANCE: 'MAINTENANCE',
  ARCHIVED: 'ARCHIVED',
} as const;
export type UnitAdministrativeStatus =
  (typeof UnitAdministrativeStatus)[keyof typeof UnitAdministrativeStatus];

export const UnitOccupancyStatus = {
  OCCUPIED: 'OCCUPIED',
  VACANT: 'VACANT',
} as const;
export type UnitOccupancyStatus =
  (typeof UnitOccupancyStatus)[keyof typeof UnitOccupancyStatus];

export const LeaseStatus = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  TERMINATED: 'TERMINATED',
} as const;
export type LeaseStatus = (typeof LeaseStatus)[keyof typeof LeaseStatus];

export const RentEscalationType = {
  NONE: 'NONE',
  PERCENT: 'PERCENT',
  FIXED_AMOUNT: 'FIXED_AMOUNT',
} as const;
export type RentEscalationType =
  (typeof RentEscalationType)[keyof typeof RentEscalationType];

export const RentRoundingMode = {
  NONE: 'NONE',
  NEAREST_1: 'NEAREST_1',
  NEAREST_5: 'NEAREST_5',
  NEAREST_10: 'NEAREST_10',
} as const;
export type RentRoundingMode =
  (typeof RentRoundingMode)[keyof typeof RentRoundingMode];

export const RentScheduleStatus = {
  UPCOMING: 'UPCOMING',
  DUE: 'DUE',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  VOIDED: 'VOIDED',
} as const;
export type RentScheduleStatus =
  (typeof RentScheduleStatus)[keyof typeof RentScheduleStatus];

export const PaymentMethod = {
  CASH: 'CASH',
  INSTAPAY: 'INSTAPAY',
  BANK_TRANSFER: 'BANK_TRANSFER',
  OTHER: 'OTHER',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const TransactionStatus = {
  POSTED: 'POSTED',
  REVERSED: 'REVERSED',
} as const;
export type TransactionStatus =
  (typeof TransactionStatus)[keyof typeof TransactionStatus];

export const DepositTransactionType = {
  COLLECTION: 'COLLECTION',
  DEDUCTION: 'DEDUCTION',
  REFUND: 'REFUND',
} as const;
export type DepositTransactionType =
  (typeof DepositTransactionType)[keyof typeof DepositTransactionType];

export const ExpenseCategory = {
  MAINTENANCE: 'MAINTENANCE',
  REPAIRS: 'REPAIRS',
  UTILITIES: 'UTILITIES',
  CLEANING: 'CLEANING',
  PROPERTY_FEES: 'PROPERTY_FEES',
  TAXES_AND_GOV_FEES: 'TAXES_AND_GOV_FEES',
  OTHER: 'OTHER',
} as const;
export type ExpenseCategory =
  (typeof ExpenseCategory)[keyof typeof ExpenseCategory];

export const AttachmentEntityType = {
  LEASE: 'LEASE',
  PAYMENT: 'PAYMENT',
  DEPOSIT_TRANSACTION: 'DEPOSIT_TRANSACTION',
  EXPENSE: 'EXPENSE',
  INSPECTION: 'INSPECTION',
  MAINTENANCE: 'MAINTENANCE',
} as const;
export type AttachmentEntityType =
  (typeof AttachmentEntityType)[keyof typeof AttachmentEntityType];

export const InspectionType = {
  MOVE_IN: 'MOVE_IN',
  MOVE_OUT: 'MOVE_OUT',
  PERIODIC: 'PERIODIC',
} as const;
export type InspectionType =
  (typeof InspectionType)[keyof typeof InspectionType];

export const InspectionStatus = {
  DRAFT: 'DRAFT',
  FINALIZED: 'FINALIZED',
} as const;
export type InspectionStatus =
  (typeof InspectionStatus)[keyof typeof InspectionStatus];

export const ItemCondition = {
  GOOD: 'GOOD',
  FAIR: 'FAIR',
  DAMAGED: 'DAMAGED',
  MISSING: 'MISSING',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
} as const;
export type ItemCondition = (typeof ItemCondition)[keyof typeof ItemCondition];

export const MaintenanceStatus = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CANCELED: 'CANCELED',
} as const;
export type MaintenanceStatus =
  (typeof MaintenanceStatus)[keyof typeof MaintenanceStatus];

export const MaintenancePriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;
export type MaintenancePriority =
  (typeof MaintenancePriority)[keyof typeof MaintenancePriority];

export const MaintenanceCategory = {
  PLUMBING: 'PLUMBING',
  ELECTRICAL: 'ELECTRICAL',
  AC: 'AC',
  CARPENTRY: 'CARPENTRY',
  PAINTING: 'PAINTING',
  APPLIANCES: 'APPLIANCES',
  CLEANING: 'CLEANING',
  OTHER: 'OTHER',
} as const;
export type MaintenanceCategory =
  (typeof MaintenanceCategory)[keyof typeof MaintenanceCategory];

export const CostBearer = {
  OWNER: 'OWNER',
  TENANT: 'TENANT',
  SHARED: 'SHARED',
  UNDECIDED: 'UNDECIDED',
} as const;
export type CostBearer = (typeof CostBearer)[keyof typeof CostBearer];

export const AuditAction = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  ARCHIVE: 'ARCHIVE',
  ACTIVATE: 'ACTIVATE',
  TERMINATE: 'TERMINATE',
  AMEND_RENT: 'AMEND_RENT',
  ALLOCATE_PAYMENT: 'ALLOCATE_PAYMENT',
  REVERSE: 'REVERSE',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const FinancialReportType = {
  RENT_COLLECTION: 'rent-collection',
  OUTSTANDING_BALANCES: 'outstanding-balances',
  OVERDUE_RENT: 'overdue-rent',
  EXPENSES: 'expenses',
  PROPERTY_PROFITABILITY: 'property-profitability',
  MONTHLY_CASH_FLOW: 'monthly-cash-flow',
} as const;
export type FinancialReportType =
  (typeof FinancialReportType)[keyof typeof FinancialReportType];

export const ReportExportFormat = {
  CSV: 'csv',
  XLSX: 'xlsx',
} as const;
export type ReportExportFormat =
  (typeof ReportExportFormat)[keyof typeof ReportExportFormat];

export const NotificationType = {
  RENT_DUE_SOON: 'RENT_DUE_SOON',
  RENT_DUE_TODAY: 'RENT_DUE_TODAY',
  RENT_OVERDUE: 'RENT_OVERDUE',
  RENT_ESCALATION_UPCOMING: 'RENT_ESCALATION_UPCOMING',
  INSPECTION_TENANT_SIGNED: 'INSPECTION_TENANT_SIGNED',
  SUBSCRIPTION_TRIAL_ENDING: 'SUBSCRIPTION_TRIAL_ENDING',
  SUBSCRIPTION_TRIAL_EXPIRED: 'SUBSCRIPTION_TRIAL_EXPIRED',
  SUBSCRIPTION_RENEWAL_DUE: 'SUBSCRIPTION_RENEWAL_DUE',
  SUBSCRIPTION_PAST_DUE: 'SUBSCRIPTION_PAST_DUE',
  SUBSCRIPTION_EXPIRED: 'SUBSCRIPTION_EXPIRED',
  SUBSCRIPTION_PAYMENT_SUCCEEDED: 'SUBSCRIPTION_PAYMENT_SUCCEEDED',
} as const;
export type NotificationType =
  (typeof NotificationType)[keyof typeof NotificationType];

export const NotificationCategory = {
  RENT: 'RENT',
  BILLING: 'BILLING',
} as const;
export type NotificationCategory =
  (typeof NotificationCategory)[keyof typeof NotificationCategory];

export const AuthErrorCode = {
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  VERIFICATION_TOKEN_INVALID: 'VERIFICATION_TOKEN_INVALID',
  VERIFICATION_TOKEN_EXPIRED: 'VERIFICATION_TOKEN_EXPIRED',
  VERIFICATION_TOKEN_ALREADY_USED: 'VERIFICATION_TOKEN_ALREADY_USED',
  PASSWORD_RESET_TOKEN_INVALID: 'PASSWORD_RESET_TOKEN_INVALID',
  PASSWORD_RESET_TOKEN_EXPIRED: 'PASSWORD_RESET_TOKEN_EXPIRED',
  PASSWORD_RESET_TOKEN_ALREADY_USED: 'PASSWORD_RESET_TOKEN_ALREADY_USED',
  ACCOUNT_PENDING_DELETION: 'ACCOUNT_PENDING_DELETION',
} as const;
export type AuthErrorCode = (typeof AuthErrorCode)[keyof typeof AuthErrorCode];

export const ContactInquiryTopic = {
  GENERAL: 'GENERAL',
  SALES_DEMO: 'SALES_DEMO',
  PILOT_EXTENSION: 'PILOT_EXTENSION',
  BILLING_SUPPORT: 'BILLING_SUPPORT',
  TECHNICAL_SUPPORT: 'TECHNICAL_SUPPORT',
  PARTNERSHIP: 'PARTNERSHIP',
} as const;
export type ContactInquiryTopic =
  (typeof ContactInquiryTopic)[keyof typeof ContactInquiryTopic];

export const ContactPortfolioSize = {
  UNITS_1_3: 'UNITS_1_3',
  UNITS_4_15: 'UNITS_4_15',
  UNITS_16_50: 'UNITS_16_50',
  UNITS_50_PLUS: 'UNITS_50_PLUS',
} as const;
export type ContactPortfolioSize =
  (typeof ContactPortfolioSize)[keyof typeof ContactPortfolioSize];

export const ContactInquiryStatus = {
  NEW: 'NEW',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  SPAM: 'SPAM',
} as const;
export type ContactInquiryStatus =
  (typeof ContactInquiryStatus)[keyof typeof ContactInquiryStatus];

export const TrialExtensionRequestStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
} as const;
export type TrialExtensionRequestStatus =
  (typeof TrialExtensionRequestStatus)[keyof typeof TrialExtensionRequestStatus];

export const TrialExtensionFeatureKey = {
  AUTO_ALLOCATION: 'AUTO_ALLOCATION',
  DEPOSIT_ISOLATION: 'DEPOSIT_ISOLATION',
  PDF_WHATSAPP_RECEIPTS: 'PDF_WHATSAPP_RECEIPTS',
  REPORTS_EXCEL: 'REPORTS_EXCEL',
  OVERDUE_ALERTS: 'OVERDUE_ALERTS',
} as const;
export type TrialExtensionFeatureKey =
  (typeof TrialExtensionFeatureKey)[keyof typeof TrialExtensionFeatureKey];

export const TrialExtensionPurchaseIntent = {
  YES_READY: 'YES_READY',
  NEED_MORE_TIME: 'NEED_MORE_TIME',
  HAVE_QUESTIONS: 'HAVE_QUESTIONS',
} as const;
export type TrialExtensionPurchaseIntent =
  (typeof TrialExtensionPurchaseIntent)[keyof typeof TrialExtensionPurchaseIntent];
