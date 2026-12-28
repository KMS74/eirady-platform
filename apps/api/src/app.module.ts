import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.config';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';
import { AccountModule } from './modules/account/account.module';
import { AttachmentsModule } from './modules/attachments/attachments.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { ContactModule } from './modules/contact/contact.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { InspectionsModule } from './modules/inspections/inspections.module';
import { LeasesModule } from './modules/leases/leases.module';
import { MailModule } from './modules/mail/mail.module';
import { MaintenanceModule } from './modules/maintenance/maintenance.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { RentSchedulesModule } from './modules/rent-schedules/rent-schedules.module';
import { ReportsModule } from './modules/reports/reports.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { UnitsModule } from './modules/units/units.module';
import { UsersModule } from './modules/users/users.module';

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
})
export class AppModule {}
