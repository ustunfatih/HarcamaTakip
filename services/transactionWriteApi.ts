const OFFLINE_QUEUE_KEY = 'harcama:offline-write-queue:v1';
const MAX_QUEUE_ITEMS = 100;

export interface OfflinePayeeWrite {
  id: string;
  budgetId: string;
  transactionId: string;
  payeeName: string;
  queuedAt: string;
  state: 'pending' | 'conflict';
  conflictReason?: string;
}

export interface OfflineWriteQueueSnapshot {
  pending: OfflinePayeeWrite[];
  conflicts: OfflinePayeeWrite[];
}

const queueEvent = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('offline-write-queue-changed'));
};

const readQueue = (): OfflinePayeeWrite[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is OfflinePayeeWrite => (
      item &&
      typeof item.id === 'string' &&
      typeof item.budgetId === 'string' &&
      typeof item.transactionId === 'string' &&
      typeof item.payeeName === 'string' &&
      (item.state === 'pending' || item.state === 'conflict')
    ));
  } catch {
    return [];
  }
};

const writeQueue = (queue: OfflinePayeeWrite[]) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE_ITEMS)));
    queueEvent();
  } catch {
    // Private mode or storage quota: the online write still remains the source of truth.
  }
};

const isRetryableStatus = (status: number) => status === 408 || status === 425 || status === 429 || status >= 500;

const enqueuePayeeWrite = (budgetId: string, transactionId: string, payeeName: string) => {
  const queue = readQueue().filter((item) => item.transactionId !== transactionId);
  queue.push({
    id: `${transactionId}:${Date.now()}`,
    budgetId,
    transactionId,
    payeeName,
    queuedAt: new Date().toISOString(),
    state: 'pending',
  });
  writeQueue(queue);
};

export const getOfflineWriteQueue = (): OfflineWriteQueueSnapshot => {
  const queue = readQueue();
  return {
    pending: queue.filter((item) => item.state === 'pending'),
    conflicts: queue.filter((item) => item.state === 'conflict'),
  };
};

export const getPendingWriteCount = () => getOfflineWriteQueue().pending.length;

export const resolveOfflineWrite = (id: string, resolution: 'retry' | 'discard') => {
  const queue = readQueue();
  if (resolution === 'discard') {
    writeQueue(queue.filter((item) => item.id !== id));
    return;
  }
  writeQueue(queue.map((item) => item.id === id ? { ...item, state: 'pending', conflictReason: undefined } : item));
};

let flushPromise: Promise<void> | null = null;

export const flushOfflineWrites = async (): Promise<void> => {
  if (flushPromise) return flushPromise;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  flushPromise = (async () => {
    const queue = readQueue();
    for (const item of queue.filter((entry) => entry.state === 'pending')) {
      try {
        const response = await fetch('/api/transactions/payee', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ budgetId: item.budgetId, transactionId: item.transactionId, payeeName: item.payeeName }),
        });
        if (response.ok) {
          writeQueue(readQueue().filter((entry) => entry.id !== item.id));
          continue;
        }
        if (response.status === 409) {
          writeQueue(readQueue().map((entry) => entry.id === item.id
            ? { ...entry, state: 'conflict', conflictReason: 'Sunucudaki işlem değişti.' }
            : entry));
          continue;
        }
        if (isRetryableStatus(response.status)) break;
        // A validation/auth error will not be fixed by retrying forever.
        writeQueue(readQueue().filter((entry) => entry.id !== item.id));
      } catch {
        break;
      }
    }
  })().finally(() => {
    flushPromise = null;
  });

  return flushPromise;
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void flushOfflineWrites();
  });
}

export async function updateTransactionPayee(
  budgetId: string,
  transactionId: string,
  payeeName: string
): Promise<boolean> {
  const trimmedName = payeeName.trim();
  if (!budgetId || !transactionId || !trimmedName) return false;

  try {
    const res = await fetch('/api/transactions/payee', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budgetId, transactionId, payeeName: trimmedName }),
    });
    if (res.ok) return true;
    if (isRetryableStatus(res.status)) {
      enqueuePayeeWrite(budgetId, transactionId, trimmedName);
      return true;
    }
    return false;
  } catch {
    enqueuePayeeWrite(budgetId, transactionId, trimmedName);
    return true;
  }
}
