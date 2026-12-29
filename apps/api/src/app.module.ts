import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from './common/throttler/index.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { validateEnv } from './config/env.config.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health.controller.js';
import { AccountDeletionGuard } from './modules/account/account-deletion.guard.js';
import { AccountModule } from './modules/account/account.module.js';
import { AttachmentsModule } from './modules/attachments/attachments.module.js';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard.js';
import { BillingModule } from './modules/billing/billing.module.js';
import { EntitlementsModule } from './modules/billing/entitlements.module.js';
import { EntitlementGuard } from './modules/billing/guards/entitlement.guard.js';
import { ContactModule } from './modules/contact/contact.module.js';
import { ExpensesModule } from './modules/expenses/expenses.module.js';
import { InspectionsModule } from './modules/inspections/inspections.module.js';
import { LeasesModule } from './modules/leases/leases.module.js';
import { MailModule } from './modules/mail/mail.module.js';
import { MaintenanceModule } from './modules/maintenance/maintenance.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { PropertiesModule } from './modules/properties/properties.module.js';
import { RentSchedulesModule } from './modules/rent-schedules/rent-schedules.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { TenantsModule } from './modules/tenants/tenants.module.js';
import { UnitsModule } from './modules/units/units.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    DatabaseModule,
    MailModule,
    AuditLogsModule,
    EntitlementsModule,
    UsersModule,
    AuthModule,
    BillingModule,
    ContactModule,
    AttachmentsModule,
    AccountModule,
    UnitsModule,
    PropertiesModule,
    TenantsModule,
    RentSchedulesModule,
    LeasesModule,
    PaymentsModule,
    ExpensesModule,
    InspectionsModule,
    MaintenanceModule,
    ReportsModule,
    NotificationsModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    // Deterministic guard execution pipeline independent of module import order:
    // 1) Rate limit -> 2) JWT auth -> 3) Pending-deletion lock -> 4) Plan entitlements
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AccountDeletionGuard,
    },
    {
      provide: APP_GUARD,
      useClass: EntitlementGuard,
    },
  ],
})
export class AppModule {}
