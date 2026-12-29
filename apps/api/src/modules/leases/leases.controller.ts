import {
  Body,
  Controller,
  Delete,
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
  DeleteLeaseResponseDto,
  LeaseDetailDto,
  LeaseDto,
  PaginatedResponse,
} from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { CreateLeaseDto } from './dto/create-lease.dto.js';
import {
  AmendLeaseRentDto,
  CreateDepositTransactionDto,
  DeleteLeaseDto,
  ListLeasesQueryDto,
  ReverseDepositTransactionDto,
  TerminateLeaseDto,
  UpdateLeaseDto,
} from './dto/lease-actions.dto.js';
import { LeasesService } from './leases.service.js';

@ApiTags('Leases')
@Controller('leases')
export class LeasesController {
  constructor(private readonly leasesService: LeasesService) {}

  @Post()
  @ApiOperation({
    summary:
      'Create a rental lease contract (and generate monthly schedules when ACTIVE)',
  })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLeaseDto,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.create(user.userId, user.timezone, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List leases with financial summaries and filters' })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListLeasesQueryDto,
  ): Promise<PaginatedResponse<LeaseDto>> {
    return this.leasesService.findAll(user.userId, user.timezone, query);
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Get lease details, rent schedules, rent amendments, and security deposit ledger',
  })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.findOne(user.userId, user.timezone, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Update lease details with status-aware business rules (draft edit, active term correction, end-date extension, or notes/attachment update)',
  })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeaseDto,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.update(user.userId, user.timezone, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Delete an eligible DRAFT lease or an ACTIVE lease with zero financial activity (removing generated schedules and preserving audit trail)',
  })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DeleteLeaseDto,
  ): Promise<DeleteLeaseResponseDto> {
    return this.leasesService.remove(user.userId, id, dto);
  }

  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Activate a DRAFT lease and generate its monthly rent schedules',
  })
  async activate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.activate(user.userId, user.timezone, id);
  }

  @Post(':id/expire')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark an active lease whose end date has passed as EXPIRED',
  })
  async expire(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.expire(user.userId, user.timezone, id);
  }

  @Post(':id/terminate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Terminate an active lease early and void future unallocated rent schedules',
  })
  async terminate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TerminateLeaseDto,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.terminate(user.userId, user.timezone, id, dto);
  }

  @Post(':id/amend-rent')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Record an explicit rent amendment for future unallocated schedules without altering history',
  })
  async amendRent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AmendLeaseRentDto,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.amendRent(user.userId, user.timezone, id, dto);
  }

  @Post(':id/deposits')
  @ApiOperation({
    summary:
      'Record a security deposit collection, deduction, or refund (isolated from rental income)',
  })
  async recordDeposit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateDepositTransactionDto,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.recordDepositTransaction(
      user.userId,
      user.timezone,
      id,
      dto,
    );
  }

  @Post(':id/deposits/:depositId/reverse')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reverse a security deposit entry with a mandatory audit reason',
  })
  async reverseDeposit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('depositId', ParseUUIDPipe) depositId: string,
    @Body() dto: ReverseDepositTransactionDto,
  ): Promise<LeaseDetailDto> {
    return this.leasesService.reverseDepositTransaction(
      user.userId,
      user.timezone,
      id,
      depositId,
      dto,
    );
  }
}
