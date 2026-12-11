import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  PaginatedResponse,
  UnitDetailDto,
  UnitDto,
} from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { CreateUnitDto } from './dto/create-unit.dto';
import { ListUnitsQueryDto } from './dto/list-units-query.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { UnitsService } from './units.service';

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
}
