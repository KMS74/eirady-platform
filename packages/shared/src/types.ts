import type { SupportedCurrency, SupportedLocale } from './constants';
import type {
  AttachmentEntityType,
  AuditAction,
  AuthErrorCode,
  ContactInquiryTopic,
  ContactPortfolioSize,
  CostBearer,
  DepositTransactionType,
  ExpenseCategory,
  InspectionStatus,
  InspectionType,
  ItemCondition,
  LeaseStatus,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  NotificationType,
  PaymentMethod,
  PropertyStatus,
  PropertyType,
  RentEscalationType,
  RentRoundingMode,
  RentScheduleStatus,
  TransactionStatus,
  TrialExtensionFeatureKey,
  TrialExtensionPurchaseIntent,
  TrialExtensionRequestStatus,
  UnitAdministrativeStatus,
  UnitOccupancyStatus,
  UnitType,
} from './enums';
import type {
  BillingErrorCode,
  BillingInterval,
  BillingInvoiceStatus,
  FeatureKey,
  PlanCode,
  PlanDefinition,
  PlanLimitResource,
  PlanLimits,
  SubscriptionStatus,
} from './plans';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface PaginatedResponseWithSummary<T, S> extends PaginatedResponse<T> {
  summary: S;
}

export interface RentSchedulesListSummaryDto {
  expectedAmount: string;
  allocatedAmount: string;
  outstandingAmount: string;
}

export interface PaymentsListSummaryDto {
  collectedAmount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
}

export interface ExpensesListSummaryDto {
  totalAmount: string;
  postedCount: number;
}

export interface ApiErrorEntitlementMeta {
  resource?: PlanLimitResource;
  limit?: number | null;
  current?: number;
  requested?: number;
  feature?: FeatureKey;
  currentPlan?: PlanCode;
  requiredPlan?: PlanCode;
}

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  code?: AuthErrorCode | BillingErrorCode | string;
  message: string;
  details?: Record<string, string[]>;
  entitlement?: ApiErrorEntitlementMeta;
  timestamp: string;
  path: string;
}

export interface UserProfileDto {
  id: string;
  email: string;
  emailVerifiedAt: string | null;
  fullName: string;
  businessName: string | null;
  phone: string | null;
  preferredLanguage: SupportedLocale;
  timezone: string;
  deletionScheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterResponseDto {
  user: UserProfileDto;
  verificationRequired: boolean;
  verificationExpiresAt: string;
  resendCooldownSeconds: number;
}

export interface VerifyEmailResponseDto {
  user: UserProfileDto;
  verified: true;
}

export interface ResendVerificationResponseDto {
  accepted: true;
  resendCooldownSeconds: number;
}

export interface ForgotPasswordResponseDto {
  accepted: true;
  cooldownSeconds: number;
}

export interface ResetPasswordResponseDto {
  reset: true;
}

export interface AccountDeletionStatusDto {
  scheduled: boolean;
  deletionScheduledAt: string | null;
  graceDays: number;
}

export type OnboardingStepKey =
  | 'verify_email'
  | 'add_property'
  | 'add_unit'
  | 'add_tenant'
  | 'activate_lease'
  | 'record_payment'
  | 'set_business_name';

export interface OnboardingStepDto {
  key: OnboardingStepKey;
  completed: boolean;
  href: string;
}

export interface OnboardingStatusDto {
  dismissed: boolean;
  dismissedAt: string | null;
  completedCount: number;
  totalCount: number;
  percentComplete: number;
  allCompleted: boolean;
  steps: OnboardingStepDto[];
}

export interface PropertyFinancialSummaryDto {
  currency: SupportedCurrency;
  expectedRentCurrentMonth: string;
  collectedRentCurrentMonth: string;
  outstandingRentTotal: string;
  expensesCurrentMonth: string;
  netCashFlowCurrentMonth: string;
}

export interface PropertyDto {
  id: string;
  name: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  district: string | null;
  description: string | null;
  status: PropertyStatus;
  totalUnitsCount: number;
  occupiedUnitsCount: number;
  vacantUnitsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyDetailDto extends PropertyDto {
  units: UnitDto[];
  financialSummary: PropertyFinancialSummaryDto;
}

export interface UnitLeaseBriefDto {
  id: string;
  tenantId: string;
  tenantName: string;
  startDate: string;
  endDate: string;
  monthlyRent: string;
  currency: SupportedCurrency;
  status: LeaseStatus;
}

export interface UnitDto {
  id: string;
  propertyId: string;
  propertyName?: string;
  unitNumber: string;
  floor: string | null;
  unitType: UnitType;
  areaSqm: string | null;
  notes: string | null;
  administrativeStatus: UnitAdministrativeStatus;
  occupancyStatus: UnitOccupancyStatus;
  activeLease: UnitLeaseBriefDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface UnitDetailDto extends UnitDto {
  leases: UnitLeaseBriefDto[];
}

export interface DuplicateUnitsResponseDto {
  data: UnitDto[];
  count: number;
}

export interface DeleteUnitResponseDto {
  id: string;
  deleted: true;
}

export interface TenantDto {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  notes: string | null;
  activeLeasesCount: number;
  outstandingBalance: string;
  currency: SupportedCurrency;
  createdAt: string;
  updatedAt: string;
}

export interface TenantDetailDto extends TenantDto {
  leases: Array<
    UnitLeaseBriefDto & {
      propertyId: string;
      propertyName: string;
      unitId: string;
      unitNumber: string;
    }
  >;
}

export interface AttachmentDto {
  id: string;
  entityType: AttachmentEntityType;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  downloadUrl?: string;
}

export interface AttachmentDownloadUrlDto {
  id: string;
  originalName: string;
  mimeType: string;
  downloadUrl: string;
  expiresInSeconds: number;
}

export interface DeleteAttachmentResponseDto {
  id: string;
  deleted: true;
  freedBytes: number;
}

export interface RentScheduleDto {
  id: string;
  leaseId: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitNumber: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  amountDue: string;
  allocatedAmount: string;
  outstandingAmount: string;
  currency: SupportedCurrency;
  status: RentScheduleStatus;
  isOverdueRemainder: boolean;
  isVoided: boolean;
  voidedAt: string | null;
  voidReason: string | null;
  notes: string | null;
}

export interface RentScheduleSnapshotDto {
  dueDate?: string;
  amountDue?: string;
  notes?: string | null;
  isVoided?: boolean;
  voidReason?: string | null;
}

export interface RentScheduleHistoryEntryDto {
  id: string;
  action: AuditAction;
  beforeSnapshot: RentScheduleSnapshotDto | null;
  afterSnapshot: RentScheduleSnapshotDto | null;
  reason: string | null;
  actorName: string | null;
  createdAt: string;
  canRollback: boolean;
  rollbackDisabledReason: string | null;
}

export interface RentScheduleHistoryResponseDto {
  schedule: RentScheduleDto;
  entries: RentScheduleHistoryEntryDto[];
}

export type RentSchedulePaymentRollbackMode =
  | 'REVERSE_PAYMENT'
  | 'UNALLOCATE_ONLY';

export interface RentScheduleOtherAffectedAllocationDto {
  allocationId: string;
  rentScheduleId: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  allocatedAmount: string;
}

export interface RentScheduleActiveAllocationDto {
  allocationId: string;
  paymentId: string;
  allocatedAmount: string;
  allocatedAt: string;
  paymentAmount: string;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
  notes: string | null;
  otherAffectedSchedules: RentScheduleOtherAffectedAllocationDto[];
}

export interface RentScheduleAllocationsResponseDto {
  schedule: RentScheduleDto;
  activeAllocations: RentScheduleActiveAllocationDto[];
}

export interface RollbackRentSchedulePaymentResponseDto {
  schedule: RentScheduleDto;
  mode: RentSchedulePaymentRollbackMode;
  rolledBackAmount: string;
  reversedAllocationsCount: number;
  reversedPaymentIds: string[];
  unallocatedPaymentIds: string[];
  affectedScheduleIds: string[];
}

export interface RentAmendmentDto {
  id: string;
  leaseId: string;
  effectiveFromPeriodStart: string;
  previousRent: string;
  newRent: string;
  reason: string;
  createdAt: string;
}

export interface DepositTransactionDto {
  id: string;
  leaseId: string;
  tenantId: string;
  type: DepositTransactionType;
  amount: string;
  currency: SupportedCurrency;
  transactionDate: string;
  paymentMethod: PaymentMethod | null;
  referenceNumber: string | null;
  reason: string | null;
  attachmentId: string | null;
  sourceInspectionId: string | null;
  status: TransactionStatus;
  reversedAt: string | null;
  reversalReason: string | null;
  createdAt: string;
}

export interface DepositSummaryDto {
  agreedDeposit: string;
  collectedAmount: string;
  deductedAmount: string;
  refundedAmount: string;
  heldBalance: string;
  outstandingToCollect: string;
  currency: SupportedCurrency;
}

export interface LeaseEscalationConfigDto {
  type: RentEscalationType;
  value: string | null;
  intervalMonths: number;
  rounding: RentRoundingMode;
}

export interface RentEscalationStepDto {
  stepIndex: number;
  effectiveFrom: string;
  periodEnd: string;
  monthlyRent: string;
  previousRent: string | null;
  source: 'BASE' | 'ESCALATION' | 'AMENDMENT';
}

export interface LeaseEscalationSummaryDto {
  currentRent: string;
  nextIncreaseDate: string | null;
  nextRent: string | null;
  steps: RentEscalationStepDto[];
}

export interface LeaseDto {
  id: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitNumber: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  startDate: string;
  endDate: string;
  monthlyRent: string;
  dueDay: number;
  securityDeposit: string;
  currency: SupportedCurrency;
  escalationType: RentEscalationType;
  escalationValue: string | null;
  escalationIntervalMonths: number;
  escalationRounding: RentRoundingMode;
  status: LeaseStatus;
  terminatedAt: string | null;
  terminationReason: string | null;
  contractAttachmentId: string | null;
  notes: string | null;
  totalExpectedRent: string;
  totalCollectedAllocations: string;
  dueToDateOutstanding: string;
  unallocatedCredit: string;
  createdAt: string;
  updatedAt: string;
}

export type LeaseEditMode =
  | 'FULL_DRAFT'
  | 'FULL_ACTIVE'
  | 'EXTEND_ONLY'
  | 'NOTES_ONLY';

export interface LeasePolicyDto {
  canDelete: boolean;
  deleteBlockedReason: string | null;
  editMode: LeaseEditMode;
  termsLockedReason: string | null;
  canChangeTenant: boolean;
  minSecurityDeposit: string;
  scheduleCount: number;
}

export interface LeaseDetailDto extends LeaseDto {
  contractAttachment: AttachmentDto | null;
  rentSchedules: RentScheduleDto[];
  rentAmendments: RentAmendmentDto[];
  escalationSummary: LeaseEscalationSummaryDto;
  depositSummary: DepositSummaryDto;
  depositTransactions: DepositTransactionDto[];
  policy: LeasePolicyDto;
}

export interface DeleteLeaseResponseDto {
  id: string;
  deleted: true;
  deletedSchedulesCount: number;
}

export type PaymentAllocationStrategy = 'FIFO' | 'MANUAL';

export interface PaymentAllocationItemDto {
  id: string;
  paymentId: string;
  rentScheduleId: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  scheduleAmountDue: string;
  allocatedAmount: string;
  isReversed: boolean;
  reversedAt: string | null;
  createdAt: string;
}

export interface PaymentDto {
  id: string;
  leaseId: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitNumber: string;
  amount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
  currency: SupportedCurrency;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
  notes: string | null;
  receiptAttachmentId: string | null;
  receiptSharedAt: string | null;
  hasActiveReceiptShareLink: boolean;
  status: TransactionStatus;
  reversedAt: string | null;
  reversalReason: string | null;
  allocationsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentDetailDto extends PaymentDto {
  landlordName: string;
  landlordBusinessName: string | null;
  landlordPhone: string | null;
  showPoweredByBranding: boolean;
  propertyAddress: string;
  propertyCity: string;
  receiptShareToken: string | null;
  receiptShareTokenExpiresAt: string | null;
  receiptAttachment: AttachmentDto | null;
  allocations: PaymentAllocationItemDto[];
}

export interface PublicPaymentReceiptAllocationDto {
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  scheduleAmountDue: string;
  allocatedAmount: string;
}

export interface PublicPaymentReceiptDto {
  receiptNumber: string;
  status: TransactionStatus;
  reversedAt: string | null;
  reversalReason: string | null;
  amount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
  currency: SupportedCurrency;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
  notes: string | null;
  tenantName: string;
  propertyName: string;
  propertyAddress: string;
  propertyCity: string;
  unitNumber: string;
  landlordName: string;
  landlordBusinessName: string | null;
  landlordPhone: string | null;
  showPoweredByBranding: boolean;
  allocations: PublicPaymentReceiptAllocationDto[];
  expiresAt: string | null;
}

export interface ExpenseDto {
  id: string;
  propertyId: string;
  propertyName: string;
  unitId: string | null;
  unitNumber: string | null;
  amount: string;
  currency: SupportedCurrency;
  category: ExpenseCategory;
  description: string;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  vendor: string | null;
  attachmentId: string | null;
  status: TransactionStatus;
  reversedAt: string | null;
  reversalReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseDetailDto extends ExpenseDto {
  attachment: AttachmentDto | null;
}

// =========================================================================
// Phase 4 — Financial Dashboard & Reports Contracts
// =========================================================================

export interface DashboardKpisDto {
  totalProperties: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  occupancyRate: number;
  expectedRent: string;
  allocatedForPeriod: string;
  collectedRent: string;
  outstandingRent: string;
  overdueRent: string;
  totalExpenses: string;
  netCashFlow: string;
  collectionRate: number;
  currency: SupportedCurrency;
}

export interface MonthlyCashFlowPointDto {
  month: string; // YYYY-MM
  expectedRent: string;
  collectedRent: string;
  expenses: string;
  netCashFlow: string;
  collectionRate: number;
}

export interface DashboardQueueScheduleDto {
  id: string;
  leaseId: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitNumber: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  amountDue: string;
  allocatedAmount: string;
  outstandingAmount: string;
  status: RentScheduleStatus;
  isOverdueRemainder: boolean;
  daysOverdue: number;
  daysUntilDue: number;
}

export interface DashboardRecentPaymentDto {
  id: string;
  leaseId: string;
  tenantName: string;
  propertyName: string;
  unitNumber: string;
  amount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
}

export interface PropertyFinancialRowDto {
  propertyId: string;
  propertyName: string;
  propertyType: PropertyType;
  city: string;
  district: string | null;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  occupancyRate: number;
  expectedRent: string;
  allocatedForPeriod: string;
  collectedRent: string;
  outstandingRent: string;
  overdueRent: string;
  expenses: string;
  netCashFlow: string;
  collectionRate: number;
}

export interface DashboardSummaryDto {
  dateRange: {
    fromDate: string;
    toDate: string;
    asOfDate: string;
  };
  kpis: DashboardKpisDto;
  monthlySeries: MonthlyCashFlowPointDto[];
  overdueQueue: DashboardQueueScheduleDto[];
  upcomingObligations: DashboardQueueScheduleDto[];
  recentPayments: DashboardRecentPaymentDto[];
  propertySummaries: PropertyFinancialRowDto[];
  maintenanceSummary: {
    openCount: number;
    inProgressCount: number;
    urgentCount: number;
  };
}

export interface RentCollectionReportRowDto {
  paymentId: string;
  paymentDate: string;
  tenantId: string;
  tenantName: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitNumber: string;
  leaseId: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string | null;
  amount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
}

export interface RentCollectionReportDto {
  fromDate: string;
  toDate: string;
  summary: {
    expectedRent: string;
    collectedRent: string;
    allocatedAmount: string;
    unallocatedCredit: string;
    collectionRate: number;
    paymentsCount: number;
  };
  rows: RentCollectionReportRowDto[];
}

export interface OutstandingBalanceRowDto {
  scheduleId: string;
  leaseId: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitNumber: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  amountDue: string;
  allocatedAmount: string;
  outstandingAmount: string;
  status: RentScheduleStatus;
  isOverdueRemainder: boolean;
  daysOverdue: number;
}

export interface OutstandingBalancesReportDto {
  asOfDate: string;
  summary: {
    totalAmountDue: string;
    totalAllocated: string;
    totalOutstanding: string;
    overdueOutstanding: string;
    schedulesCount: number;
    tenantsAffectedCount: number;
  };
  rows: OutstandingBalanceRowDto[];
}

export interface OverdueRentReportDto {
  asOfDate: string;
  summary: {
    totalOverdueAmount: string;
    overdueSchedulesCount: number;
    tenantsInArrearsCount: number;
    oldestDaysOverdue: number;
  };
  rows: OutstandingBalanceRowDto[];
}

export interface ExpenseCategoryBreakdownDto {
  category: ExpenseCategory;
  totalAmount: string;
  count: number;
  sharePercent: number;
}

export interface ExpenseReportRowDto {
  expenseId: string;
  expenseDate: string;
  propertyId: string;
  propertyName: string;
  unitId: string | null;
  unitNumber: string | null;
  category: ExpenseCategory;
  vendor: string | null;
  description: string;
  paymentMethod: PaymentMethod;
  amount: string;
}

export interface ExpensesReportDto {
  fromDate: string;
  toDate: string;
  summary: {
    totalExpenses: string;
    expensesCount: number;
    categoryBreakdown: ExpenseCategoryBreakdownDto[];
  };
  rows: ExpenseReportRowDto[];
}

export interface PropertyProfitabilityReportDto {
  fromDate: string;
  toDate: string;
  summary: {
    totalExpectedRent: string;
    totalCollectedRent: string;
    totalOutstandingRent: string;
    totalExpenses: string;
    totalNetCashFlow: string;
    averageCollectionRate: number;
  };
  rows: PropertyFinancialRowDto[];
}

export interface MonthlyCashFlowReportDto {
  fromDate: string;
  toDate: string;
  summary: {
    totalExpectedRent: string;
    totalCollectedRent: string;
    totalExpenses: string;
    totalNetCashFlow: string;
    averageCollectionRate: number;
    monthsCount: number;
  };
  rows: MonthlyCashFlowPointDto[];
}

// =========================================================================
// Phase 5 — Notifications Contracts
// =========================================================================

export interface NotificationDto {
  id: string;
  type: NotificationType;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  entityType: string | null;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsListResponseDto {
  unreadCount: number;
  totalCount: number;
  items: NotificationDto[];
}

export interface NotificationScanResultDto {
  createdCount: number;
  checkedSchedulesCount: number;
  asOfDate: string;
}

// =========================================================================
// Phase 6 — SaaS Subscriptions, Billing & Entitlements Contracts
// =========================================================================

export type BillingMode = 'sandbox' | 'live';

export interface PlansCatalogResponseDto {
  currency: SupportedCurrency;
  trialDays: number;
  graceDays: number;
  trialPlan: PlanCode;
  billingMode: BillingMode;
  checkoutEnabled: boolean;
  plans: readonly PlanDefinition[];
}

export interface UsageSnapshotDto {
  units: number;
  properties: number;
  storageBytes: number;
  storageMb: number;
}

export interface EntitlementsDto {
  effectivePlan: PlanCode;
  subscribedPlan: PlanCode;
  status: SubscriptionStatus;
  interval: BillingInterval | null;
  trialEndsAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  graceEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  daysRemainingInTrial: number | null;
  daysRemainingInPeriod: number | null;
  daysRemainingInGrace: number | null;
  billingMode: BillingMode;
  checkoutEnabled: boolean;
  limits: PlanLimits;
  usage: UsageSnapshotDto;
  features: Record<FeatureKey, boolean>;
  isOverPropertyLimit: boolean;
  isOverUnitLimit: boolean;
  isOverStorageLimit: boolean;
  isOverAnyLimit: boolean;
}

export interface SubscriptionDto {
  id: string;
  plan: PlanCode;
  effectivePlan: PlanCode;
  interval: BillingInterval | null;
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  graceEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  provider: string;
  createdAt: string;
  updatedAt: string;
}

export interface BillingInvoiceDto {
  id: string;
  number: string;
  plan: PlanCode;
  interval: BillingInterval;
  listPrice: string;
  creditApplied: string;
  amount: string;
  currency: SupportedCurrency;
  status: BillingInvoiceStatus;
  paymentMethodLabel: string | null;
  providerOrderId: string | null;
  providerTxnId: string | null;
  checkoutUrl: string | null;
  expiresAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  paidAt: string | null;
  createdAt: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string | null;
  customerBusinessName?: string | null;
}

export interface CheckoutSessionResponseDto {
  invoice: BillingInvoiceDto;
  checkoutUrl: string;
  provider: 'paymob' | 'mock';
  resumed: boolean;
}

export interface SubscriptionLifecycleRunResultDto {
  processedCount: number;
  expiredTrialsCount: number;
  movedToPastDueCount: number;
  expiredGraceCount: number;
  expiredCanceledCount: number;
  notificationsCreated: number;
}

export interface CreateContactInquiryPayload {
  fullName: string;
  email: string;
  phone?: string;
  topic: ContactInquiryTopic;
  portfolioSize?: ContactPortfolioSize;
  subject: string;
  message: string;
  locale?: SupportedLocale;
  website?: string;
}

export interface CreateContactInquiryResponseDto {
  referenceCode: string;
  receivedAt: string;
}

export interface TrialExtensionRequestDto {
  id: string;
  referenceCode: string;
  status: TrialExtensionRequestStatus;
  rating: number | null;
  favoriteFeatures: TrialExtensionFeatureKey[];
  improvementFeedback: string | null;
  purchaseIntent: TrialExtensionPurchaseIntent | null;
  note: string | null;
  contactPhone: string | null;
  grantedDays: number | null;
  grantedTrialEndsAt: string | null;
  decisionNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface CreateTrialExtensionRequestPayload {
  rating: number;
  favoriteFeatures: TrialExtensionFeatureKey[];
  improvementFeedback: string;
  purchaseIntent: TrialExtensionPurchaseIntent;
  note?: string;
  contactPhone?: string;
}

export interface TrialExtensionReviewSummaryDto {
  referenceCode: string;
  status: TrialExtensionRequestStatus;
  landlordName: string;
  landlordEmail: string;
  contactPhone: string | null;
  preferredLanguage: SupportedLocale;
  activeProperties: number;
  activeUnits: number;
  currentPlan: PlanCode;
  currentStatus: SubscriptionStatus;
  currentTrialEndsAt: string | null;
  rating: number | null;
  favoriteFeatures: TrialExtensionFeatureKey[];
  improvementFeedback: string | null;
  purchaseIntent: TrialExtensionPurchaseIntent | null;
  note: string | null;
  grantedDays: number | null;
  grantedTrialEndsAt: string | null;
  decisionNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  tokenExpired: boolean;
}

export interface DecideTrialExtensionPayload {
  token: string;
  decision: 'APPROVE' | 'DECLINE';
  days?: number;
  decisionNote?: string;
}

export interface InspectionPhotoDto {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
  inspectionItemId: string | null;
  inspectionAddendumId: string | null;
  createdAt: string;
}

export interface InspectionItemDto {
  id: string;
  areaKey: string;
  label: string;
  condition: ItemCondition;
  notes: string | null;
  quantity: number | null;
  room: string | null;
  estimatedRepairCost: string | null;
  sortOrder: number;
  photos: InspectionPhotoDto[];
}

export interface InspectionAddendumDto {
  id: string;
  note: string;
  photos: InspectionPhotoDto[];
  createdAt: string;
}

export interface UnitInspectionSummaryDto {
  id: string;
  leaseId: string;
  unitId: string;
  type: InspectionType;
  status: InspectionStatus;
  inspectedAt: string;
  electricityMeter: string | null;
  waterMeter: string | null;
  gasMeter: string | null;
  electricityCardBalance: string | null;
  waterCardBalance: string | null;
  gasCardBalance: string | null;
  electricityCardHandedOver: boolean | null;
  waterCardHandedOver: boolean | null;
  gasCardHandedOver: boolean | null;
  keysCount: number | null;
  generalNotes: string | null;
  finalizedAt: string | null;
  revisionNumber: number;
  originalFinalizedAt: string | null;
  lastReopenedAt: string | null;
  lastReopenReason: string | null;
  shareToken: string | null;
  shareTokenExpiresAt: string | null;
  tenantSignedAt: string | null;
  tenantSignerName: string | null;
  tenantSignoffComment: string | null;
  itemsCount: number;
  damagedOrMissingCount: number;
  photosCount: number;
  addendumsCount: number;
  totalEstimatedRepairCost: string;
  postedDeductionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UnitInspectionDetailDto extends UnitInspectionSummaryDto {
  propertyId: string;
  propertyName: string;
  unitNumber: string;
  tenantName: string;
  tenantPhone: string | null;
  leaseStatus: LeaseStatus;
  canReopen: boolean;
  tenantSignatureUrl: string | null;
  items: InspectionItemDto[];
  generalPhotos: InspectionPhotoDto[];
  addendums: InspectionAddendumDto[];
}

export interface PublicInspectionViewDto {
  id: string;
  type: InspectionType;
  inspectedAt: string;
  finalizedAt: string | null;
  revisionNumber: number;
  originalFinalizedAt: string | null;
  lastReopenReason: string | null;
  propertyName: string;
  unitNumber: string;
  tenantName: string;
  landlordName: string;
  electricityMeter: string | null;
  waterMeter: string | null;
  gasMeter: string | null;
  electricityCardBalance: string | null;
  waterCardBalance: string | null;
  gasCardBalance: string | null;
  electricityCardHandedOver: boolean | null;
  waterCardHandedOver: boolean | null;
  gasCardHandedOver: boolean | null;
  keysCount: number | null;
  generalNotes: string | null;
  items: InspectionItemDto[];
  generalPhotos: InspectionPhotoDto[];
  addendums: InspectionAddendumDto[];
  tenantSignedAt: string | null;
  tenantSignerName: string | null;
  tenantSignoffComment: string | null;
  tenantSignatureUrl: string | null;
  shareTokenExpiresAt: string | null;
}

export interface PreviousUnitTemplateSummaryDto {
  sourceInspectionId: string;
  sourceInspectedAt: string;
  itemsCount: number;
}

export interface PrepaidCardComparisonDto {
  moveInBalance: string | null;
  moveOutBalance: string | null;
  balanceDelta: string | null;
  moveInHandedOver: boolean | null;
  moveOutHandedOver: boolean | null;
}

export interface InspectionMeterDeltaDto {
  moveIn: string | null;
  moveOut: string | null;
  delta: string | null;
  isNegative: boolean;
}

export interface InspectionComparisonRowDto {
  areaKey: string;
  label: string;
  room: string | null;
  sortOrder: number;
  moveInCondition: ItemCondition | null;
  moveOutCondition: ItemCondition | null;
  moveInQuantity: number | null;
  moveOutQuantity: number | null;
  quantityDropped: boolean;
  moveInNotes: string | null;
  moveOutNotes: string | null;
  estimatedRepairCost: string | null;
  moveInPhotos: InspectionPhotoDto[];
  moveOutPhotos: InspectionPhotoDto[];
  worsened: boolean;
  moveOutItemId: string | null;
  linkedMaintenanceRequestId: string | null;
}

export interface InspectionComparisonResponseDto {
  leaseId: string;
  propertyName: string;
  unitNumber: string;
  tenantName: string;
  heldDepositBalance: string;
  currency: SupportedCurrency;
  moveIn: UnitInspectionSummaryDto | null;
  moveOut: UnitInspectionSummaryDto | null;
  worsenedCount: number;
  totalEstimatedRepairCost: string;
  suggestedDeductionAmount: string;
  meters: {
    electricity: InspectionMeterDeltaDto;
    water: InspectionMeterDeltaDto;
    gas: InspectionMeterDeltaDto;
  };
  prepaidCards: {
    electricity: PrepaidCardComparisonDto;
    water: PrepaidCardComparisonDto;
    gas: PrepaidCardComparisonDto;
  };
  keysDelta: {
    moveIn: number | null;
    moveOut: number | null;
    delta: number | null;
  };
  rows: InspectionComparisonRowDto[];
  suggestedDeductionReasonAr: string;
  suggestedDeductionReasonEn: string;
}

export interface LeaseInspectionsResponseDto {
  leaseId: string;
  moveIn: UnitInspectionSummaryDto | null;
  moveOut: UnitInspectionSummaryDto | null;
  periodic: UnitInspectionSummaryDto[];
  canCompare: boolean;
  worsenedCount: number;
  previousUnitTemplate: PreviousUnitTemplateSummaryDto | null;
}

export interface DeleteInspectionResponseDto {
  id: string;
  deleted: true;
}

// =========================================================================
// Phase 3 — Maintenance Tickets Contracts
// =========================================================================

export interface MaintenancePhotoDto {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
  createdAt: string;
}

export interface MaintenanceTimelineEntryDto {
  id: string;
  action: AuditAction;
  reason: string | null;
  beforeSnapshot: Record<string, unknown> | null;
  afterSnapshot: Record<string, unknown> | null;
  createdAt: string;
}

export interface MaintenanceRequestSummaryDto {
  id: string;
  propertyId: string;
  propertyName: string;
  unitId: string | null;
  unitNumber: string | null;
  leaseId: string | null;
  tenantName: string | null;
  sourceInspectionItemId: string | null;
  title: string;
  description: string | null;
  category: MaintenanceCategory;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  costBearer: CostBearer;
  estimatedCost: string | null;
  actualCost: string | null;
  vendor: string | null;
  reportedAt: string;
  resolvedAt: string | null;
  resolutionNotes: string | null;
  expenseId: string | null;
  expenseStatus: TransactionStatus | null;
  depositTransactionId: string | null;
  depositTransactionStatus: TransactionStatus | null;
  photosCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceRequestDetailDto
  extends MaintenanceRequestSummaryDto {
  leaseHeldDepositBalance: string | null;
  leaseCurrency: SupportedCurrency;
  photos: MaintenancePhotoDto[];
  timeline: MaintenanceTimelineEntryDto[];
}

export interface MaintenanceListSummaryDto {
  openCount: number;
  inProgressCount: number;
  urgentCount: number;
  resolvedCount: number;
  canceledCount: number;
  totalActualCost: string;
  currency: SupportedCurrency;
}

export interface DeleteMaintenanceResponseDto {
  id: string;
  deleted: true;
}
