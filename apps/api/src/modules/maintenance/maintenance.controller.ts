import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  DeleteMaintenanceResponseDto,
  MaintenanceListSummaryDto,
  MaintenanceRequestDetailDto,
  MaintenanceRequestSummaryDto,
  PaginatedResponseWithSummary,
} from '@pms/shared';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../common/decorators/current-user.decorator.js';
import {
  AttachMaintenancePhotoDto,
  CreateMaintenanceDto,
  ListMaintenanceQueryDto,
  ResolveMaintenanceDto,
  TransitionMaintenanceStatusDto,
  UpdateMaintenanceDto,
} from './dto/maintenance.dto.js';
import { MaintenanceService } from './maintenance.service.js';

@ApiTags('Maintenance')
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Post()
  @ApiOperation({
    summary:
      'Create a new maintenance ticket (auto-resolving active lease when unitId is provided)',
  })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMaintenanceDto,
  ): Promise<MaintenanceRequestDetailDto> {
    return this.maintenanceService.create(user.userId, user.timezone, dto);
  }

  @Get()
  @ApiOperation({
    summary:
      'List maintenance tickets with server-side pagination, filters, and KPI summary',
  })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListMaintenanceQueryDto,
  ): Promise<
    PaginatedResponseWithSummary<
      MaintenanceRequestSummaryDto,
      MaintenanceListSummaryDto
    >
  > {
    return this.maintenanceService.findAll(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Get maintenance ticket detail with presigned photos, timeline, and linked financial settlement',
  })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MaintenanceRequestDetailDto> {
    return this.maintenanceService.findOne(user.userId, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update non-terminal maintenance ticket metadata',
  })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMaintenanceDto,
  ): Promise<MaintenanceRequestDetailDto> {
    return this.maintenanceService.update(user.userId, id, dto);
  }

  @Post(':id/status')
  @ApiOperation({
    summary: 'Transition maintenance ticket between OPEN, IN_PROGRESS, or CANCELED',
  })
  async transitionStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TransitionMaintenanceStatusDto,
  ): Promise<MaintenanceRequestDetailDto> {
    return this.maintenanceService.transitionStatus(user.userId, id, dto);
  }

  @Post(':id/resolve')
  @ApiOperation({
    summary:
      'Resolve maintenance ticket and atomically record optional Expense and/or Security Deposit deduction',
  })
  async resolve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveMaintenanceDto,
  ): Promise<MaintenanceRequestDetailDto> {
    return this.maintenanceService.resolve(
      user.userId,
      user.timezone,
      id,
      dto,
    );
  }

  @Post(':id/photos')
  @ApiOperation({
    summary: 'Attach an uploaded MAINTENANCE image to an open/in-progress ticket',
  })
  async attachPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AttachMaintenancePhotoDto,
  ): Promise<MaintenanceRequestDetailDto> {
    return this.maintenanceService.attachPhoto(user.userId, id, dto);
  }

  @Delete(':id/photos/:attachmentId')
  @ApiOperation({
    summary: 'Remove a photo from a non-terminal maintenance ticket',
  })
  async removePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ): Promise<MaintenanceRequestDetailDto> {
    return this.maintenanceService.removePhoto(user.userId, id, attachmentId);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an OPEN maintenance ticket without linked financial records',
  })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeleteMaintenanceResponseDto> {
    return this.maintenanceService.remove(user.userId, id);
  }
}
