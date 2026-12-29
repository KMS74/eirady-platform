import { Global, Module } from '@nestjs/common';
import { EntitlementsService } from './entitlements.service.js';
import { EntitlementGuard } from './guards/entitlement.guard.js';

@Global()
@Module({
  providers: [EntitlementsService, EntitlementGuard],
  exports: [EntitlementsService, EntitlementGuard],
})
export class EntitlementsModule {}
