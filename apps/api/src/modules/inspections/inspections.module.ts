import { Module } from '@nestjs/common';
import { AttachmentsModule } from '@/modules/attachments/attachments.module.js';
import { InspectionsController } from './inspections.controller.js';
import { InspectionsService } from './inspections.service.js';
import { PublicInspectionsController } from './public-inspections.controller.js';

@Module({
  imports: [AttachmentsModule],
  controllers: [InspectionsController, PublicInspectionsController],
  providers: [InspectionsService],
  exports: [InspectionsService],
})
export class InspectionsModule {}
