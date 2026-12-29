import type { ApiErrorEntitlementMeta } from '@eirady/shared';

export interface UpgradePromptPayload {
  code?: string;
  message?: string;
  entitlement?: ApiErrorEntitlementMeta;
}

const UPGRADE_EVENT_NAME = 'eirady:upgrade-required';

export function openUpgradeDialog(payload: UpgradePromptPayload = {}): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(
    new CustomEvent<UpgradePromptPayload>(UPGRADE_EVENT_NAME, {
      detail: payload,
    }),
  );
}

export function subscribeUpgradeRequired(
  listener: (payload: UpgradePromptPayload) => void,
): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handler = (event: Event) => {
    const custom = event as CustomEvent<UpgradePromptPayload>;
    listener(custom.detail ?? {});
  };

  window.addEventListener(UPGRADE_EVENT_NAME, handler);
  return () => window.removeEventListener(UPGRADE_EVENT_NAME, handler);
}
