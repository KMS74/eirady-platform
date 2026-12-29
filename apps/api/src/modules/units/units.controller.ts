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
  DeleteUnitResponseDto,
  DuplicateUnitsResponseDto,
  PaginatedResponse,
  UnitDetailDto,
  UnitDto,
} from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { CreateUnitDto } from './dto/create-unit.dto.js';
import { DuplicateUnitDto } from './dto/duplicate-unit.dto.js';
import { ListUnitsQueryDto } from './dto/list-units-query.dto.js';
import { UpdateUnitDto } from './dto/update-unit.dto.js';
import { UnitsService } from './units.service.js';

@ApiTags('Units')
@Controller('units')
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a rental unit under an owned property' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateUnitDto,
  ): Promise<UnitDto> {
    return this.unitsService.create(user.userId, user.timezone, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List units with derived occupancy status and filtering',
  })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListUnitsQueryDto,
  ): Promise<PaginatedResponse<UnitDto>> {
    return this.unitsService.findAll(user.userId, user.timezone, query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get unit details, derived occupancy, and lease history',
  })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UnitDetailDto> {
    return this.unitsService.findOne(user.userId, user.timezone, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update unit details or administrative status' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUnitDto,
  ): Promise<UnitDto> {
    return this.unitsService.update(user.userId, user.timezone, id, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({
    summary: 'Duplicate a unit one or more times with shared properties',
  })
  async duplicate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DuplicateUnitDto,
  ): Promise<DuplicateUnitsResponseDto> {
    return this.unitsService.duplicate(user.userId, user.timezone, id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary:
      'Permanently delete a unit if it has no leases, rent schedules, or expenses',
  })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeleteUnitResponseDto> {
    return this.unitsService.remove(user.userId, id);
  }
}
