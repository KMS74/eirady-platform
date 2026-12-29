import { Module } from '@nestjs/common';
import { AttachmentsModule } from '@/modules/attachments/attachments.module.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { PublicReceiptsController } from './public-receipts.controller.js';

@Module({
  imports: [AttachmentsModule],
  controllers: [PaymentsController, PublicReceiptsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
