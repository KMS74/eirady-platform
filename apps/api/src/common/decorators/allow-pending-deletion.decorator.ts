import { SetMetadata } from '@nestjs/common';

export const ALLOW_PENDING_DELETION_KEY = 'pms_allow_pending_deletion';

/**
 * Marks a mutating route as permitted even while the authenticated account
 * has a scheduled deletion within the grace window (e.g. canceling deletion).
 */
export const AllowPendingDeletion = () =>
  SetMetadata(ALLOW_PENDING_DELETION_KEY, true);
