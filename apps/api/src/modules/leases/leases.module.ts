import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module';
import { RentSchedulesModule } from '../rent-schedules/rent-schedules.module';
import { LeaseDepositsService } from './lease-deposits.service';
import { LeasesController } from './leases.controller';
import { LeasesService } from './leases.service';

@Module({
  imports: [RentSchedulesModule, AttachmentsModule],
  controllers: [LeasesController],
  providers: [LeasesService, LeaseDepositsService],
  exports: [LeasesService, LeaseDepositsService],
})
export class LeasesModule {}
