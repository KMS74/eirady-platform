import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  ExpensesReportDto,
  FinancialReportType,
  MonthlyCashFlowReportDto,
  OutstandingBalancesReportDto,
  OverdueRentReportDto,
  PropertyProfitabilityReportDto,
  RentCollectionReportDto,
} from '@pms/shared';
import type { AppResponse as Response } from '../../common/types/http.types.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { RequiresFeature } from '../../common/decorators/requires-feature.decorator.js';
import {
  ExportReportQueryDto,
  ReportFilterQueryDto,
  VALID_REPORT_TYPES,
} from './dto/reports-query.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('rent-collection')
  @ApiOperation({ summary: 'Rent Collection Report (cash received in period)' })
  async rentCollection(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFilterQueryDto,
  ): Promise<RentCollectionReportDto> {
    return this.reportsService.getRentCollectionReport(user.userId, query);
  }

  @Get('outstanding-balances')
  @ApiOperation({ summary: 'Outstanding Balances Report as of specified date' })
  async outstandingBalances(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFilterQueryDto,
  ): Promise<OutstandingBalancesReportDto> {
    return this.reportsService.getOutstandingBalancesReport(user.userId, query);
  }

  @Get('overdue-rent')
  @ApiOperation({
    summary: 'Overdue Rent Report (including partially paid overdue arrears)',
  })
  async overdueRent(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFilterQueryDto,
  ): Promise<OverdueRentReportDto> {
    return this.reportsService.getOverdueRentReport(user.userId, query);
  }

  @RequiresFeature('reportsAll')
  @Get('expenses')
  @ApiOperation({ summary: 'Expenses Report with category breakdown' })
  async expenses(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFilterQueryDto,
  ): Promise<ExpensesReportDto> {
    return this.reportsService.getExpensesReport(user.userId, query);
  }

  @RequiresFeature('reportsAll')
  @Get('property-profitability')
  @ApiOperation({
    summary: 'Property Profitability Report (expected, collected, expenses, net cash flow)',
  })
  async propertyProfitability(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFilterQueryDto,
  ): Promise<PropertyProfitabilityReportDto> {
    return this.reportsService.getPropertyProfitabilityReport(
      user.userId,
      query,
    );
  }

  @RequiresFeature('reportsAll')
  @Get('monthly-cash-flow')
  @ApiOperation({ summary: 'Monthly Cash Flow Report across selected date range' })
  async monthlyCashFlow(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportFilterQueryDto,
  ): Promise<MonthlyCashFlowReportDto> {
    return this.reportsService.getMonthlyCashFlowReport(user.userId, query);
  }

  @RequiresFeature('reportsExport')
  @Get(':reportType/export')
  @ApiOperation({
    summary: 'Export any financial report as UTF-8 BOM CSV or Excel (.xlsx)',
  })
  async exportReport(
    @CurrentUser() user: AuthenticatedUser,
    @Param('reportType') reportType: string,
    @Query() query: ExportReportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    if (!VALID_REPORT_TYPES.includes(reportType as FinancialReportType)) {
      throw new BadRequestException(`Unsupported report type: ${reportType}`);
    }

    const result = await this.reportsService.exportReport(
      user.userId,
      reportType as FinancialReportType,
      query,
    );

    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );

    return new StreamableFile(result.buffer);
  }
}
