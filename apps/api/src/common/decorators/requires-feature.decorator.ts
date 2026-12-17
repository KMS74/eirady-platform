import { SetMetadata } from '@nestjs/common';
import type { FeatureKey } from '@pms/shared';

export const REQUIRED_FEATURE_KEY = 'pms_required_feature';
export const RequiresFeature = (feature: FeatureKey) =>
  SetMetadata(REQUIRED_FEATURE_KEY, feature);
