import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../config/env.config.js';
import { BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { EntitlementsModule } from './entitlements.module.js';
import { BILLING_PROVIDER_TOKEN } from './providers/billing-provider.interface.js';
import { MockBillingProvider } from './providers/mock.provider.js';
import { PaymobBillingProvider } from './providers/paymob.provider.js';
import { TrialExtensionsService } from './trial-extensions.service.js';

@Module({
  imports: [EntitlementsModule],
  controllers: [BillingController],
  providers: [
    BillingService,
    TrialExtensionsService,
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
  ],
  exports: [BillingService, TrialExtensionsService, MockBillingProvider],
})
export class BillingModule {}
