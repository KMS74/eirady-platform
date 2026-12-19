import { Module } from '@nestjs/common';
import { AccountModule } from '../account/account.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationsWorkerService } from './notifications-worker.service';

@Module({
  imports: [AccountModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsWorkerService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
