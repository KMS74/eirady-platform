import { Module } from '@nestjs/common';
import { AttachmentsModule } from '@/modules/attachments/attachments.module.js';
import { RentSchedulesModule } from '@/modules/rent-schedules/rent-schedules.module.js';
import { LeaseDepositsService } from './lease-deposits.service.js';
import { LeasesController } from './leases.controller.js';
import { LeasesService } from './leases.service.js';

@Module({
  imports: [RentSchedulesModule, AttachmentsModule],
  controllers: [LeasesController],
  providers: [LeasesService, LeaseDepositsService],
  exports: [LeasesService, LeaseDepositsService],
})
export class LeasesModule {}
