const SESSION_EXPIRED_EVENT_NAME = 'eirady:session-expired';

export function notifySessionExpired(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT_NAME));
}

export function subscribeSessionExpired(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handler = () => {
    listener();
  };

  window.addEventListener(SESSION_EXPIRED_EVENT_NAME, handler);
  return () => window.removeEventListener(SESSION_EXPIRED_EVENT_NAME, handler);
}
