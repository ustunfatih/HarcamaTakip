export type ShareEventName = 'share_clicked' | 'invite_accepted';

export interface ShareEventPayload {
  event: ShareEventName;
  shareId?: string;
  mode?: 'full' | 'summary';
  source?: string;
  timestamp: string;
}

const TRACKING_ENDPOINT = '/api/share-event';

const toPayload = (
  event: ShareEventName,
  payload: Omit<ShareEventPayload, 'event' | 'timestamp'> = {}
): ShareEventPayload => ({
  event,
  ...payload,
  timestamp: new Date().toISOString(),
});

export const trackShareEvent = async (
  event: ShareEventName,
  payload: Omit<ShareEventPayload, 'event' | 'timestamp'> = {}
): Promise<void> => {
  const body = JSON.stringify(toPayload(event, payload));

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const beaconBody = new Blob([body], { type: 'application/json' });
      const queued = navigator.sendBeacon(TRACKING_ENDPOINT, beaconBody);
      if (queued) return;
    }
  } catch {
    // no-op, fallback to fetch below
  }

  if (typeof fetch !== 'function') return;

  try {
    await fetch(TRACKING_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    // best-effort analytics; ignore failures
  }
};

export default trackShareEvent;
