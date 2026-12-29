import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  DeleteInspectionResponseDto,
  InspectionComparisonResponseDto,
  LeaseInspectionsResponseDto,
  UnitInspectionDetailDto,
} from '@pms/shared';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../common/decorators/current-user.decorator.js';
import {
  AttachInspectionPhotoDto,
  CreateInspectionAddendumDto,
  CreateInspectionDto,
  CreateShareLinkDto,
  ReopenInspectionDto,
  UpdateInspectionDto,
  UpsertInspectionItemsDto,
} from './dto/inspection.dto.js';
import { InspectionsService } from './inspections.service.js';

@ApiTags('Inspections')
@Controller()
export class InspectionsController {
  constructor(private readonly inspectionsService: InspectionsService) {}

  @Post('leases/:leaseId/inspections')
  @ApiOperation({
    summary:
      'Create a DRAFT move-in or move-out inspection for a lease (cloning move-in items for move-out)',
  })
  async createForLease(
    @CurrentUser() user: AuthenticatedUser,
    @Param('leaseId', ParseUUIDPipe) leaseId: string,
    @Body() dto: CreateInspectionDto,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.createForLease(
      user.userId,
      user.timezone,
      user.preferredLanguage,
      leaseId,
      dto,
    );
  }

  @Get('leases/:leaseId/inspections')
  @ApiOperation({
    summary: 'List move-in and move-out inspection summaries for a lease',
  })
  async listForLease(
    @CurrentUser() user: AuthenticatedUser,
    @Param('leaseId', ParseUUIDPipe) leaseId: string,
  ): Promise<LeaseInspectionsResponseDto> {
    return this.inspectionsService.listForLease(user.userId, leaseId);
  }

  @Get('leases/:leaseId/inspections/comparison')
  @ApiOperation({
    summary:
      'Compare move-in vs move-out inspection items, photos, and utility meters for a lease',
  })
  async getComparison(
    @CurrentUser() user: AuthenticatedUser,
    @Param('leaseId', ParseUUIDPipe) leaseId: string,
  ): Promise<InspectionComparisonResponseDto> {
    return this.inspectionsService.getComparison(user.userId, leaseId);
  }

  @Get('inspections/:id')
  @ApiOperation({
    summary: 'Get a single unit inspection with checklist items and signed photo URLs',
  })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.findOne(user.userId, id);
  }

  @Patch('inspections/:id')
  @ApiOperation({
    summary: 'Update inspection metadata (date, meters, keys, notes) while in DRAFT',
  })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateInspectionDto,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.update(user.userId, id, dto);
  }

  @Put('inspections/:id/items')
  @ApiOperation({
    summary: 'Bulk upsert/replace checklist items on a DRAFT inspection',
  })
  async upsertItems(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpsertInspectionItemsDto,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.upsertItems(user.userId, id, dto);
  }

  @Post('inspections/:id/photos')
  @ApiOperation({
    summary: 'Attach an uploaded INSPECTION image to a DRAFT inspection or checklist item',
  })
  async attachPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AttachInspectionPhotoDto,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.attachPhoto(user.userId, id, dto);
  }

  @Delete('inspections/:id/photos/:attachmentId')
  @ApiOperation({
    summary: 'Unlink and delete a photo from a DRAFT inspection',
  })
  async removePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.removePhoto(user.userId, id, attachmentId);
  }

  @Post('inspections/:id/finalize')
  @ApiOperation({
    summary: 'Permanently lock a DRAFT inspection as immutable handover evidence',
  })
  async finalize(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.finalize(user.userId, id);
  }

  @Post('inspections/:id/reopen')
  @ApiOperation({
    summary:
      'Reopen a finalized inspection for a reason-stamped correction (blocked if linked to a posted deposit deduction)',
  })
  async reopen(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReopenInspectionDto,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.reopen(user.userId, id, dto);
  }

  @Post('inspections/:id/addendums')
  @ApiOperation({
    summary:
      'Append an immutable timestamped addendum note (and optional photos) to a finalized inspection',
  })
  async createAddendum(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateInspectionAddendumDto,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.createAddendum(user.userId, id, dto);
  }

  @Post('inspections/:id/share')
  @ApiOperation({
    summary:
      'Generate or renew a secure read-only / tenant sign-off share link for a finalized inspection',
  })
  async createShareLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateShareLinkDto,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.createShareLink(user.userId, id, dto);
  }

  @Delete('inspections/:id/share')
  @ApiOperation({
    summary: 'Revoke the active public share link for an inspection',
  })
  async revokeShareLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UnitInspectionDetailDto> {
    return this.inspectionsService.revokeShareLink(user.userId, id);
  }

  @Delete('inspections/:id')
  @ApiOperation({
    summary: 'Delete a DRAFT inspection and reclaim its uploaded photos',
  })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeleteInspectionResponseDto> {
    return this.inspectionsService.remove(user.userId, id);
  }
}
