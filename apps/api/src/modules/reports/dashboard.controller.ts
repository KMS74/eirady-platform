import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DashboardSummaryDto } from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { DashboardSummaryQueryDto } from './dto/reports-query.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  @ApiOperation({
    summary:
      'Get financial-first dashboard KPIs, monthly series, operational queues, and property summaries',
  })
  async getSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DashboardSummaryQueryDto,
  ): Promise<DashboardSummaryDto> {
    return this.reportsService.getDashboardSummary(user.userId, query);
  }
}
