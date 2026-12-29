import { SetMetadata } from '@nestjs/common';
import type { FeatureKey } from '@eirady/shared';

export const REQUIRED_FEATURE_KEY = 'eirady_required_feature';
export const RequiresFeature = (feature: FeatureKey) =>
  SetMetadata(REQUIRED_FEATURE_KEY, feature);
