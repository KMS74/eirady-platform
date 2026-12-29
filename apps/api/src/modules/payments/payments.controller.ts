import {
  Body,
  Controller,
  Delete,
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
  PaginatedResponseWithSummary,
  PaymentDetailDto,
  PaymentDto,
  PaymentsListSummaryDto,
} from '@eirady/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@/common/decorators/current-user.decorator.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import {
  AllocatePaymentCreditDto,
  ListPaymentsQueryDto,
  ReversePaymentDto,
} from './dto/payment-actions.dto.js';
import { CreateReceiptShareLinkDto } from './dto/receipt-share.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({
    summary:
      'Record a rent payment with FIFO (default) or manual schedule allocation and idempotency',
  })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePaymentDto,
  ): Promise<PaymentDetailDto> {
    return this.paymentsService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List rent payments with allocation totals and lease credit balances',
  })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPaymentsQueryDto,
  ): Promise<PaginatedResponseWithSummary<PaymentDto, PaymentsListSummaryDto>> {
    return this.paymentsService.findAll(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Get full payment details, schedule allocations, and printable receipt metadata',
  })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PaymentDetailDto> {
    return this.paymentsService.findOne(user.userId, id);
  }

  @Post(':id/allocate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Allocate remaining unallocated lease credit from a posted payment to unpaid schedules',
  })
  async allocateCredit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AllocatePaymentCreditDto,
  ): Promise<PaymentDetailDto> {
    return this.paymentsService.allocateCredit(user.userId, id, dto);
  }

  @Post(':id/reverse')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Reverse a posted payment with a mandatory audit reason, restoring unpaid schedule balances',
  })
  async reverse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReversePaymentDto,
  ): Promise<PaymentDetailDto> {
    return this.paymentsService.reverse(user.userId, id, dto);
  }

  @Post(':id/receipt-share')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Generate (or reuse) a privacy-scoped public share link for a posted payment receipt and mark it shared',
  })
  async createReceiptShareLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateReceiptShareLinkDto,
  ): Promise<PaymentDetailDto> {
    return this.paymentsService.createOrTouchReceiptShareLink(
      user.userId,
      id,
      dto,
    );
  }

  @Delete(':id/receipt-share')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Revoke the active public share link for a payment receipt',
  })
  async revokeReceiptShareLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PaymentDetailDto> {
    return this.paymentsService.revokeReceiptShareLink(user.userId, id);
  }
}
