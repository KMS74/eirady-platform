import { Module } from '@nestjs/common';
import { AccountModule } from '@/modules/account/account.module.js';
import { BillingModule } from '@/modules/billing/billing.module.js';
import { InternalCronController } from './internal-cron.controller.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationsWorkerService } from './notifications-worker.service.js';

@Module({
  imports: [AccountModule, BillingModule],
  controllers: [NotificationsController, InternalCronController],
  providers: [NotificationsService, NotificationsWorkerService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
