import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  ExpenseDetailDto,
  ExpenseDto,
  ExpensesListSummaryDto,
  PaginatedResponseWithSummary,
} from '@pms/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import {
  CreateExpenseDto,
  ListExpensesQueryDto,
  ReverseExpenseDto,
} from './dto/expense.dto.js';
import { ExpensesService } from './expenses.service.js';

@ApiTags('Expenses')
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @ApiOperation({
    summary: 'Record a property-level or unit-level expense with idempotency',
  })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateExpenseDto,
  ): Promise<ExpenseDetailDto> {
    return this.expensesService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List expenses with property, unit, category, and date filters' })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListExpensesQueryDto,
  ): Promise<PaginatedResponseWithSummary<ExpenseDto, ExpensesListSummaryDto>> {
    return this.expensesService.findAll(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get expense details and optional invoice attachment' })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ExpenseDetailDto> {
    return this.expensesService.findOne(user.userId, id);
  }

  @Post(':id/reverse')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reverse a posted expense with a mandatory audit reason',
  })
  async reverse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReverseExpenseDto,
  ): Promise<ExpenseDetailDto> {
    return this.expensesService.reverse(user.userId, id, dto);
  }
}
