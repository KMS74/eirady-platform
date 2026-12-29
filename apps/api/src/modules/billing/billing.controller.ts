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
import { Throttle } from '@/common/throttler/index.js';
import type {
  BillingInvoiceDto,
  CheckoutSessionResponseDto,
  EntitlementsDto,
  PlansCatalogResponseDto,
  SubscriptionDto,
  TrialExtensionRequestDto,
  TrialExtensionReviewSummaryDto,
} from '@eirady/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@/common/decorators/current-user.decorator.js';
import { Public } from '@/common/decorators/public.decorator.js';
import { BillingService } from './billing.service.js';
import { CreateCheckoutDto } from './dto/create-checkout.dto.js';
import { MockCompleteCheckoutDto } from './dto/mock-complete.dto.js';
import {
  CreateTrialExtensionRequestDto,
  DecideTrialExtensionDto,
} from './dto/trial-extension.dto.js';
import { EntitlementsService } from './entitlements.service.js';
import { TrialExtensionsService } from './trial-extensions.service.js';

@ApiTags('Billing & Subscriptions')
@Controller('billing')
export class BillingController {
  constructor(
    private readonly billingService: BillingService,
    private readonly entitlementsService: EntitlementsService,
    private readonly trialExtensionsService: TrialExtensionsService,
  ) {}

  @Public()
  @Get('plans')
  @ApiOperation({ summary: 'Public SaaS plan catalog, EGP pricing, and tier limits' })
  getPlansCatalog(): PlansCatalogResponseDto {
    return this.billingService.getCatalog();
  }

  @Get('entitlements')
  @ApiOperation({
    summary: 'Current owner effective plan, active limits, real-time usage, and feature flags',
  })
  async getEntitlements(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<EntitlementsDto> {
    return this.entitlementsService.getEntitlements(user.userId);
  }

  @Get('subscription')
  @ApiOperation({ summary: 'Current owner subscription state and billing dates' })
  async getSubscription(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SubscriptionDto> {
    return this.billingService.getSubscription(user.userId);
  }

  @Throttle({ default: { ttl: 60000, limit: 15 } })
  @Post('checkout')
  @ApiOperation({
    summary: 'Create a pending billing invoice and initialize Paymob/Mock checkout URL',
  })
  async startCheckout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCheckoutDto,
  ): Promise<CheckoutSessionResponseDto> {
    return this.billingService.startCheckout(user.userId, dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('cancel')
  @ApiOperation({
    summary: 'Cancel subscription at end of current paid period (retaining access until expiry)',
  })
  async cancelSubscription(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SubscriptionDto> {
    return this.billingService.cancelSubscription(user.userId);
  }

  @HttpCode(HttpStatus.OK)
  @Post('resume')
  @ApiOperation({
    summary: 'Resume a canceled subscription before its current paid period ends',
  })
  async resumeSubscription(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SubscriptionDto> {
    return this.billingService.resumeSubscription(user.userId);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'List billing invoices for the authenticated landlord' })
  async listInvoices(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BillingInvoiceDto[]> {
    return this.billingService.listInvoices(user.userId);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Retrieve a single owner-scoped billing invoice' })
  async getInvoice(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BillingInvoiceDto> {
    return this.billingService.getInvoice(user.userId, id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('invoices/:id/cancel')
  @ApiOperation({
    summary:
      'Cancel an active PENDING checkout invoice so the owner can start a fresh payment session',
  })
  async cancelPendingInvoice(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BillingInvoiceDto> {
    return this.billingService.cancelPendingInvoice(user.userId, id);
  }

  @Public()
  @Throttle({ default: { ttl: 60000, limit: 60 } })
  @HttpCode(HttpStatus.OK)
  @Post('webhooks/paymob')
  @ApiOperation({ summary: 'Paymob processed transaction callback (HMAC-verified & idempotent)' })
  async handlePaymobPostWebhook(
    @Body() body: Record<string, unknown>,
    @Query() query: Record<string, string | undefined>,
  ): Promise<{ received: true; duplicate?: boolean; status?: string }> {
    return this.billingService.handleWebhook({ body, query });
  }

  @Public()
  @Throttle({ default: { ttl: 60000, limit: 60 } })
  @HttpCode(HttpStatus.OK)
  @Get('webhooks/paymob')
  @ApiOperation({ summary: 'Paymob GET transaction callback fallback (HMAC-verified)' })
  async handlePaymobGetWebhook(
    @Query() query: Record<string, string | undefined>,
  ): Promise<{ received: true; duplicate?: boolean; status?: string }> {
    return this.billingService.handleWebhook({
      body: query as Record<string, unknown>,
      query,
    });
  }

  @HttpCode(HttpStatus.OK)
  @Post('mock/complete')
  @ApiOperation({
    summary: 'Dev/Test only: settle a mock checkout invoice through the signed webhook pipeline',
  })
  async completeMockCheckout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: MockCompleteCheckoutDto,
  ): Promise<{ subscription: SubscriptionDto; invoice: BillingInvoiceDto }> {
    return this.billingService.completeMockCheckout(user.userId, dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('mock/simulate-expiry')
  @ApiOperation({
    summary: 'Dev/Test only: expire current subscription immediately to test Free plan limits',
  })
  async simulateExpiry(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SubscriptionDto> {
    return this.billingService.simulateExpiryForDev(user.userId);
  }

  @Get('trial-extension-request/latest')
  @ApiOperation({
    summary: 'Get the authenticated landlord latest sandbox trial extension request',
  })
  async getLatestTrialExtensionRequest(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TrialExtensionRequestDto | null> {
    return this.trialExtensionsService.getLatest(user.userId);
  }

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Post('trial-extension-request')
  @ApiOperation({
    summary: 'Submit a sandbox-only trial extension request for founder email review',
  })
  async requestTrialExtension(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTrialExtensionRequestDto,
  ): Promise<TrialExtensionRequestDto> {
    return this.trialExtensionsService.requestExtension(user.userId, dto);
  }

  @Public()
  @Throttle({ default: { ttl: 60000, limit: 30 } })
  @Get('trial-extension-requests/review')
  @ApiOperation({
    summary: 'Founder review: inspect a trial extension request via signed single-use token',
  })
  async getTrialExtensionReview(
    @Query('token') token: string,
  ): Promise<TrialExtensionReviewSummaryDto> {
    return this.trialExtensionsService.getReview(token);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60000, limit: 15 } })
  @Post('trial-extension-requests/review')
  @ApiOperation({
    summary: 'Founder review: approve or decline a pending trial extension request and email landlord',
  })
  async decideTrialExtension(
    @Body() dto: DecideTrialExtensionDto,
  ): Promise<TrialExtensionReviewSummaryDto> {
    return this.trialExtensionsService.decide(dto);
  }
}
