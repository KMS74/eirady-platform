import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@/common/throttler/index.js';
import type { PublicPaymentReceiptDto } from '@eirady/shared';
import { Public } from '@/common/decorators/public.decorator.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('Public Receipts')
@Controller('public/receipts')
export class PublicReceiptsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Get(':token')
  @ApiOperation({
    summary:
      'Public read-only view of a shared payment receipt (strictly receipt-scoped fields only)',
  })
  async getPublicReceipt(
    @Param('token') token: string,
  ): Promise<PublicPaymentReceiptDto> {
    return this.paymentsService.getPublicReceiptByToken(token);
  }
}
