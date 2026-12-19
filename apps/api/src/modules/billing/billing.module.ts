import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import type { EnvConfig } from '../../config/env.config';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { EntitlementsService } from './entitlements.service';
import { EntitlementGuard } from './guards/entitlement.guard';
import { BILLING_PROVIDER_TOKEN } from './providers/billing-provider.interface';
import { MockBillingProvider } from './providers/mock.provider';
import { PaymobBillingProvider } from './providers/paymob.provider';

@Global()
@Module({
  controllers: [BillingController],
  providers: [
    EntitlementsService,
    BillingService,
    MockBillingProvider,
    PaymobBillingProvider,
    {
      provide: BILLING_PROVIDER_TOKEN,
      inject: [ConfigService, MockBillingProvider, PaymobBillingProvider],
      useFactory: (
        configService: ConfigService<EnvConfig, true>,
        mockProvider: MockBillingProvider,
        paymobProvider: PaymobBillingProvider,
      ) => {
        const selected = configService.get('BILLING_PROVIDER', { infer: true });
        return selected === 'paymob' ? paymobProvider : mockProvider;
      },
    },
    {
      provide: APP_GUARD,
      useClass: EntitlementGuard,
    },
  ],
  exports: [EntitlementsService, BillingService, MockBillingProvider],
})
export class BillingModule {}
