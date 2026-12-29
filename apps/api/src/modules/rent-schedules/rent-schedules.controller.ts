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
import type {
  PaginatedResponseWithSummary,
  RentScheduleAllocationsResponseDto,
  RentScheduleDto,
  RentScheduleHistoryResponseDto,
  RentSchedulesListSummaryDto,
  RollbackRentSchedulePaymentResponseDto,
} from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { ListRentSchedulesQueryDto } from './dto/list-rent-schedules-query.dto.js';
import {
  RollbackRentScheduleDto,
  RollbackRentSchedulePaymentDto,
  UpdateRentScheduleDto,
  VoidRentScheduleDto,
} from './dto/update-rent-schedule.dto.js';
import { RentSchedulesService } from './rent-schedules.service.js';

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
  ): Promise<
    PaginatedResponseWithSummary<RentScheduleDto, RentSchedulesListSummaryDto>
  > {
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

  @Get(':id/history')
  @ApiOperation({
    summary:
      'Get audit history and rollback eligibility for a rent schedule',
  })
  async getHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RentScheduleHistoryResponseDto> {
    return this.rentSchedulesService.getHistory(user.userId, user.timezone, id);
  }

  @Post(':id/rollback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Roll back a rent schedule to a previous audit snapshot (revert edits or restore a voided schedule)',
  })
  async rollback(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RollbackRentScheduleDto,
  ): Promise<RentScheduleDto> {
    return this.rentSchedulesService.rollback(
      user.userId,
      user.timezone,
      id,
      dto,
    );
  }

  @Get(':id/allocations')
  @ApiOperation({
    summary:
      'List active payment allocations on a rent schedule along with any cross-schedule payment impact',
  })
  async getActiveAllocations(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RentScheduleAllocationsResponseDto> {
    return this.rentSchedulesService.getActiveAllocations(
      user.userId,
      user.timezone,
      id,
    );
  }

  @Post(':id/rollback-payment')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Roll back payment(s) on a paid or partially paid rent schedule by reversing the linked payment(s) or unallocating to lease credit',
  })
  async rollbackPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RollbackRentSchedulePaymentDto,
  ): Promise<RollbackRentSchedulePaymentResponseDto> {
    return this.rentSchedulesService.rollbackPayment(
      user.userId,
      user.timezone,
      id,
      dto,
    );
  }
}
