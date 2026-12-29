import { Module } from '@nestjs/common';
import { RentSchedulesController } from './rent-schedules.controller.js';
import { RentSchedulesService } from './rent-schedules.service.js';

@Module({
  controllers: [RentSchedulesController],
  providers: [RentSchedulesService],
  exports: [RentSchedulesService],
})
export class RentSchedulesModule {}
