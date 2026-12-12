import { Module } from '@nestjs/common';
import { RentSchedulesController } from './rent-schedules.controller';
import { RentSchedulesService } from './rent-schedules.service';

@Module({
  controllers: [RentSchedulesController],
  providers: [RentSchedulesService],
  exports: [RentSchedulesService],
})
export class RentSchedulesModule {}
