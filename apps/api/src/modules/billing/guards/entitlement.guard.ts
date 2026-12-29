import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FeatureKey } from '@eirady/shared';
import type { AuthenticatedRequest } from '@/common/decorators/current-user.decorator.js';
import { REQUIRED_FEATURE_KEY } from '@/common/decorators/requires-feature.decorator.js';
import { EntitlementsService } from '@/modules/billing/entitlements.service.js';

@Injectable()
export class EntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly entitlementsService: EntitlementsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredFeature = this.reflector.getAllAndOverride<
      FeatureKey | undefined
    >(REQUIRED_FEATURE_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredFeature) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user?.userId) {
      throw new UnauthorizedException('Authentication required');
    }

    await this.entitlementsService.assertFeature(
      request.user.userId,
      requiredFeature,
    );
    return true;
  }
}
