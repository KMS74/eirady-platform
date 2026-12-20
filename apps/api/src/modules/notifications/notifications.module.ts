import { Module } from '@nestjs/common';
import { AccountModule } from '../account/account.module';
import { InternalCronController } from './internal-cron.controller';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationsWorkerService } from './notifications-worker.service';

@Module({
  imports: [AccountModule],
  controllers: [NotificationsController, InternalCronController],
  providers: [NotificationsService, NotificationsWorkerService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
