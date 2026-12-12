import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { PaginatedResponse, RentScheduleDto } from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { ListRentSchedulesQueryDto } from './dto/list-rent-schedules-query.dto';
import {
  UpdateRentScheduleDto,
  VoidRentScheduleDto,
} from './dto/update-rent-schedule.dto';
import { RentSchedulesService } from './rent-schedules.service';

@ApiTags('Rent Schedules')
@Controller('rent-schedules')
export class RentSchedulesController {
  constructor(private readonly rentSchedulesService: RentSchedulesService) {}

  @Get()
  @ApiOperation({
    summary:
      'List expected rent schedules with calculated payment status and filtering',
  })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListRentSchedulesQueryDto,
  ): Promise<PaginatedResponse<RentScheduleDto>> {
    return this.rentSchedulesService.findAll(user.userId, user.timezone, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single rent schedule with balance breakdown' })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RentScheduleDto> {
    return this.rentSchedulesService.findOne(user.userId, user.timezone, id);
  }

  @Post('leases/:leaseId/generate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Idempotently generate any missing monthly schedules for an active lease',
  })
  async generateForLease(
    @CurrentUser() user: AuthenticatedUser,
    @Param('leaseId', ParseUUIDPipe) leaseId: string,
  ): Promise<{ createdCount: number }> {
    return this.rentSchedulesService.generateForLease(user.userId, leaseId);
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Apply a controlled, audited correction to a rent schedule due date, amount, or notes',
  })
  async updateControlled(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRentScheduleDto,
  ): Promise<RentScheduleDto> {
    return this.rentSchedulesService.updateControlled(
      user.userId,
      user.timezone,
      id,
      dto,
    );
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Void an unallocated rent schedule while preserving its audit trail',
  })
  async voidSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidRentScheduleDto,
  ): Promise<RentScheduleDto> {
    return this.rentSchedulesService.voidSchedule(
      user.userId,
      user.timezone,
      id,
      dto,
    );
  }
}
