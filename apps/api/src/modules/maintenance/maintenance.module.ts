import { Module } from '@nestjs/common';
import { AttachmentsModule } from '@/modules/attachments/attachments.module.js';
import { ExpensesModule } from '@/modules/expenses/expenses.module.js';
import { LeasesModule } from '@/modules/leases/leases.module.js';
import { MaintenanceController } from './maintenance.controller.js';
import { MaintenanceService } from './maintenance.service.js';

@Module({
  imports: [AttachmentsModule, ExpensesModule, LeasesModule],
  controllers: [MaintenanceController],
  providers: [MaintenanceService],
  exports: [MaintenanceService],
})
export class MaintenanceModule {}
