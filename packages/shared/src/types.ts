import type { SupportedCurrency, SupportedLocale } from './constants';
import type {
  LeaseStatus,
  PropertyStatus,
  PropertyType,
  UnitAdministrativeStatus,
  UnitOccupancyStatus,
  UnitType,
} from './enums';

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

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  details?: Record<string, string[]>;
  timestamp: string;
  path: string;
}

export interface UserProfileDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  preferredLanguage: SupportedLocale;
  timezone: string;
  createdAt: string;
  updatedAt: string;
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
