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
  TenantDetailDto,
  TenantDto,
} from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { CreateTenantDto } from './dto/create-tenant.dto.js';
import { ListTenantsQueryDto } from './dto/list-tenants-query.dto.js';
import { UpdateTenantDto } from './dto/update-tenant.dto.js';
import { TenantsService } from './tenants.service.js';

@ApiTags('Tenants')
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a tenant profile' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTenantDto,
  ): Promise<TenantDto> {
    return this.tenantsService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List tenants with active lease counts and outstanding balances',
  })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListTenantsQueryDto,
  ): Promise<PaginatedResponse<TenantDto>> {
    return this.tenantsService.findAll(user.userId, user.timezone, query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get tenant profile, lease history, and outstanding balance',
  })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TenantDetailDto> {
    return this.tenantsService.findOne(user.userId, user.timezone, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update tenant profile details' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTenantDto,
  ): Promise<TenantDto> {
    return this.tenantsService.update(user.userId, user.timezone, id, dto);
  }
}
