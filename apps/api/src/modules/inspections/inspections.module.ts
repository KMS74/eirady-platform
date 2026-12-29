import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module';
import { InspectionsController } from './inspections.controller';
import { InspectionsService } from './inspections.service';
import { PublicInspectionsController } from './public-inspections.controller';

@Module({
  imports: [AttachmentsModule],
  controllers: [InspectionsController, PublicInspectionsController],
  providers: [InspectionsService],
  exports: [InspectionsService],
})
export class InspectionsModule {}
