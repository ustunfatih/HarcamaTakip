export type StatementDays = Record<string, number>;

let cachedPromise: Promise<StatementDays> | null = null;

export function fetchStatementDays(): Promise<StatementDays> {
  if (!cachedPromise) {
    cachedPromise = fetch('/api/family-settings')
      .then((res) => (res.ok ? res.json() : { statementDays: {} }))
      .then((data) => data.statementDays || {})
      .catch(() => ({}));
  }
  return cachedPromise;
}

export async function updateStatementDays(statementDays: StatementDays): Promise<StatementDays | null> {
  try {
    const res = await fetch('/api/family-settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statementDays }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const updated = data.statementDays || {};
    cachedPromise = Promise.resolve(updated);
    return updated;
  } catch {
    return null;
  }
}
