
import { YNABBudgetSummary, YNABAccount, YNABTransaction, YNABScheduledTransaction, ExpandedScheduledTransaction, YNABBudgetCategory } from '../types';

const BASE_URL = '/api/ynab';

type EndpointKey = 'budgets' | 'accounts' | 'categories' | 'transactions' | 'scheduledTransactions';

type DeltaCacheEntry<T> = {
  serverKnowledge?: number;
  items: T[];
  cachedAt: number;
  sourceFetchedAt?: number;
};

export interface RequestPolicy {
  timeoutMs: number;
  retries: number;
  retryDelaysMs: number[];
  jitterRatio: number;
}

export interface RequestOptions {
  signal?: AbortSignal;
  policy?: Partial<RequestPolicy>;
  noCache?: boolean;
}

// Client must outlast the server's 30s YNAB upstream timeout (server/ynabProxy.js)
// so we receive the definitive 504 instead of aborting a still-running function.
const ENDPOINT_POLICIES: Record<EndpointKey, RequestPolicy> = {
  budgets: { timeoutMs: 35000, retries: 1, retryDelaysMs: [400], jitterRatio: 0.25 },
  accounts: { timeoutMs: 35000, retries: 1, retryDelaysMs: [500], jitterRatio: 0.25 },
  categories: { timeoutMs: 35000, retries: 1, retryDelaysMs: [600], jitterRatio: 0.25 },
  transactions: { timeoutMs: 35000, retries: 1, retryDelaysMs: [1000], jitterRatio: 0.25 },
  scheduledTransactions: { timeoutMs: 35000, retries: 1, retryDelaysMs: [1000], jitterRatio: 0.25 },
};

// Custom error types for better error handling
export class TimeoutError extends Error {
  constructor(message: string = 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.') {
    super(message);
    this.name = 'TimeoutError';
  }
}

export class RequestAbortedError extends Error {
  constructor(message: string = 'İstek iptal edildi.') {
    super(message);
    this.name = 'RequestAbortedError';
  }
}

export class NetworkError extends Error {
  public isRetryable: boolean;
  public statusCode?: number;

  constructor(message: string, isRetryable: boolean = true, statusCode?: number) {
    super(message);
    this.name = 'NetworkError';
    this.isRetryable = isRetryable;
    this.statusCode = statusCode;
  }
}

export class AuthError extends Error {
  constructor(message: string = 'Yetkisiz erişim. Sunucu yapılandırmasını kontrol edin.') {
    super(message);
    this.name = 'AuthError';
  }
}

export class RateLimitError extends Error {
  public retryAfter: number;

  constructor(retryAfter: number = 60) {
    super(`Çok fazla istek gönderildi. ${retryAfter} saniye sonra tekrar deneyin.`);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

export class YNABService {
  private readonly deltaCachePrefix = 'harcama-takip:ynab-delta:';

  // Set when a transient failure was masked by serving last-known cached data.
  public servedStaleData = false;
  /** Oldest upstream fetch time observed for the current report generation. */
  public sourceDataFetchedAt: number | null = null;

  public recordSourceDataFetchedAt(timestamp: number | null) {
    if (timestamp === null || !Number.isFinite(timestamp)) return;
    this.sourceDataFetchedAt = this.sourceDataFetchedAt === null
      ? timestamp
      : Math.min(this.sourceDataFetchedAt, timestamp);
  }

  private getHeaders() {
    return {
      'Content-Type': 'application/json',
    };
  }

  private getDeltaCache<T>(key: string): DeltaCacheEntry<T> | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(`${this.deltaCachePrefix}${key}`);
      if (!raw) return null;
      return JSON.parse(raw) as DeltaCacheEntry<T>;
    } catch {
      return null;
    }
  }

  private setDeltaCache<T>(key: string, entry: DeltaCacheEntry<T>) {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(`${this.deltaCachePrefix}${key}`, JSON.stringify(entry));
    } catch {
      // Delta cache is an optimization only.
    }
  }

  private buildDeltaUrl(url: string, serverKnowledge?: number): string {
    if (serverKnowledge === undefined) return url;
    const [path, query = ''] = url.split('?');
    const params = new URLSearchParams(query);
    params.set('last_knowledge_of_server', String(serverKnowledge));
    return `${path}?${params.toString()}`;
  }

  private mergeById<T extends { id: string; deleted?: boolean }>(previous: T[], incoming: T[]): T[] {
    const merged = new Map(previous.map((item) => [item.id, item]));
    incoming.forEach((item) => {
      if (item.deleted) {
        merged.delete(item.id);
        return;
      }
      merged.set(item.id, item);
    });
    return Array.from(merged.values());
  }

  private async getCollectionWithDelta<T extends { id: string; deleted?: boolean }>(
    cacheKey: string,
    url: string,
    endpoint: EndpointKey,
    dataKey: string,
    options?: RequestOptions
  ): Promise<T[]> {
    const cached = options?.noCache ? null : this.getDeltaCache<T>(cacheKey);
    const requestUrl = this.buildDeltaUrl(url, cached?.serverKnowledge);
    let data: any;
    let sourceFetchedAtHeader: string | null = null;
    try {
      const response = await this.fetchWithRetry(requestUrl, {
        headers: this.getHeaders(),
      }, endpoint, options);
      sourceFetchedAtHeader = response.headers.get('X-YNAB-Source-Fetched-At');
      data = await this.handleResponse(response);
    } catch (error) {
      // ponytail: serve last-known data on transient failure; auth/rate-limit/abort still throw
      if (cached?.items?.length && (error instanceof TimeoutError || error instanceof NetworkError)) {
        this.servedStaleData = true;
        this.recordSourceDataFetchedAt(cached.sourceFetchedAt ?? null);
        return cached.items;
      }
      throw error;
    }
    const parsedSourceFetchedAt = sourceFetchedAtHeader ? Date.parse(sourceFetchedAtHeader) : Date.now();
    const sourceFetchedAt = Number.isFinite(parsedSourceFetchedAt) ? parsedSourceFetchedAt : Date.now();
    this.recordSourceDataFetchedAt(sourceFetchedAt);
    const incoming = (data.data?.[dataKey] || []) as T[];
    const serverKnowledge = typeof data.data?.server_knowledge === 'number'
      ? data.data.server_knowledge
      : cached?.serverKnowledge;
    const items = cached ? this.mergeById(cached.items, incoming) : incoming;

    this.setDeltaCache(cacheKey, {
      serverKnowledge,
      items,
      cachedAt: Date.now(),
      sourceFetchedAt,
    });

    return items;
  }

  private resolvePolicy(endpoint: EndpointKey, override?: Partial<RequestPolicy>): RequestPolicy {
    const base = ENDPOINT_POLICIES[endpoint];
    return {
      timeoutMs: override?.timeoutMs ?? base.timeoutMs,
      retries: override?.retries ?? base.retries,
      retryDelaysMs: override?.retryDelaysMs ?? base.retryDelaysMs,
      jitterRatio: override?.jitterRatio ?? base.jitterRatio,
    };
  }

  private toAbortError(callerSignal: AbortSignal | undefined, timeoutSignal: AbortSignal): Error {
    if (callerSignal?.aborted && !timeoutSignal.aborted) {
      return new RequestAbortedError();
    }
    return new TimeoutError();
  }

  private async sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new RequestAbortedError());
        return;
      }

      const timeoutId = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);

      const onAbort = () => {
        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onAbort);
        reject(new RequestAbortedError());
      };

      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeoutMs: number,
    callerSignal?: AbortSignal
  ): Promise<Response> {
    const timeoutController = new AbortController();
    const combinedController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);

    const syncAbortSignals = () => {
      if (timeoutController.signal.aborted || callerSignal?.aborted) {
        combinedController.abort();
      }
    };

    syncAbortSignals();
    const abortOnTimeout = () => syncAbortSignals();
    const abortOnCaller = () => syncAbortSignals();
    timeoutController.signal.addEventListener('abort', abortOnTimeout);
    callerSignal?.addEventListener('abort', abortOnCaller);

    try {
      const response = await fetch(url, {
        ...options,
        signal: combinedController.signal,
      });
      return response;
    } catch (error: unknown) {
      if ((error as { name?: string })?.name === 'AbortError') {
        throw this.toAbortError(callerSignal, timeoutController.signal);
      }
      throw new NetworkError('Bağlantı hatası oluştu. İnternet bağlantınızı kontrol edin.', true);
    } finally {
      clearTimeout(timeoutId);
      timeoutController.signal.removeEventListener('abort', abortOnTimeout);
      callerSignal?.removeEventListener('abort', abortOnCaller);
    }
  }

  private async fetchWithRetry(
    url: string,
    options: RequestInit,
    endpoint: EndpointKey,
    requestOptions?: RequestOptions
  ): Promise<Response> {
    const policy = this.resolvePolicy(endpoint, requestOptions?.policy);
    let lastError: Error | null = null;

    // Inject Cache-Control: no-cache when the caller requests a fresh fetch
    const effectiveOptions: RequestInit = requestOptions?.noCache
      ? {
          ...options,
          headers: {
            ...(options.headers as Record<string, string>),
            'Cache-Control': 'no-cache',
          },
        }
      : options;

    for (let attempt = 0; attempt <= policy.retries; attempt++) {
      if (requestOptions?.signal?.aborted) {
        throw new RequestAbortedError();
      }
      try {
        const response = await this.fetchWithTimeout(url, effectiveOptions, policy.timeoutMs, requestOptions?.signal);

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get('Retry-After') || '60', 10);
          throw new RateLimitError(retryAfter);
        }

        if (response.status === 401) {
          throw new AuthError();
        }

        if (response.status >= 400 && response.status < 500) {
          return response;
        }

        if (response.status >= 500 && attempt < policy.retries) {
          const baseDelay = policy.retryDelaysMs[attempt] ?? policy.retryDelaysMs[policy.retryDelaysMs.length - 1] ?? 0;
          const jitter = 1 + Math.random() * policy.jitterRatio;
          const delay = Math.round(baseDelay * jitter);
          await this.sleep(delay, requestOptions?.signal);
          continue;
        }

        return response;
      } catch (error: unknown) {
        const resolvedError = error instanceof Error ? error : new Error('Bilinmeyen hata oluştu.');
        lastError = resolvedError;

        if (
          resolvedError instanceof AuthError ||
          resolvedError instanceof RateLimitError ||
          resolvedError instanceof RequestAbortedError
        ) {
          throw resolvedError;
        }

        if ((resolvedError instanceof TimeoutError || resolvedError instanceof NetworkError) && attempt < policy.retries) {
          const baseDelay = policy.retryDelaysMs[attempt] ?? policy.retryDelaysMs[policy.retryDelaysMs.length - 1] ?? 0;
          const jitter = 1 + Math.random() * policy.jitterRatio;
          const delay = Math.round(baseDelay * jitter);
          await this.sleep(delay, requestOptions?.signal);
          continue;
        }

        throw resolvedError;
      }
    }

    throw lastError || new NetworkError('Bilinmeyen hata oluştu.');
  }

  private async handleResponse(response: Response) {
    if (!response.ok) {
      let errorMessage = `Hata kodu: ${response.status}`;
      try {
        const errorBody = await response.json();
        if (errorBody.error && errorBody.error.detail) {
          errorMessage = `YNAB Hatası: ${errorBody.error.detail}`;
        } else if (errorBody.error && errorBody.error.name) {
          errorMessage = `YNAB Hatası: ${errorBody.error.name}`;
        }
      } catch (e) {
        // If response is not JSON or parsing fails, fall back to status text
        errorMessage = `Bağlantı Hatası: ${response.status} ${response.statusText}`;
      }

      if (response.status === 401) {
        throw new AuthError();
      }

      if (response.status === 404) {
        throw new NetworkError('YNAB proxy bulunamadı. Sunucu dağıtımını kontrol edin.', false, response.status);
      }

      if (response.status === 429) {
        throw new RateLimitError();
      }

      throw new NetworkError(errorMessage, response.status >= 500, response.status);
    }
    return response.json();
  }

  async getBudgets(options?: RequestOptions): Promise<YNABBudgetSummary[]> {
    return this.getCollectionWithDelta<YNABBudgetSummary>(
      'budgets',
      `${BASE_URL}/budgets`,
      'budgets',
      'budgets',
      options
    );
  }

  async getAccounts(budgetId: string, options?: RequestOptions): Promise<YNABAccount[]> {
    const accounts = await this.getCollectionWithDelta<YNABAccount>(
      `accounts:${budgetId}`,
      `${BASE_URL}/budgets/${budgetId}/accounts`,
      'accounts',
      'accounts',
      options
    );
    return accounts.filter((acc: YNABAccount) => !acc.closed && acc.on_budget);
  }

  async getBudgetCategories(budgetId: string, month: string, options?: RequestOptions): Promise<YNABBudgetCategory[]> {
    return this.getCollectionWithDelta<YNABBudgetCategory>(
      `categories:${budgetId}:${month}`,
      `${BASE_URL}/budgets/${budgetId}/months/${month}/categories`,
      'categories',
      'categories',
      options
    );
  }

  async getTransactions(
    budgetId: string,
    accountId: string,
    startDate: string,
    endDate: string,
    flagFilter: string | null = null,
    options?: RequestOptions
  ): Promise<YNABTransaction[]> {
    // Determine fetch URL based on account selection
    let url = `${BASE_URL}/budgets/${budgetId}/transactions`;

    // If a specific account is selected (not "all"), filter by it
    if (accountId !== 'all') {
      url = `${BASE_URL}/budgets/${budgetId}/accounts/${accountId}/transactions`;
    }

    const params = new URLSearchParams({
      since_date: startDate,
      until_date: endDate,
    });

    let transactions = await this.getCollectionWithDelta<YNABTransaction>(
      `transactions:${budgetId}:${accountId}:${startDate}:${endDate}`,
      `${url}?${params.toString()}`,
      'transactions',
      'transactions',
      options
    );

    // Client-side filtering
    return transactions.filter(t => {
      // YNAB dates are calendar-day keys; lexical comparison is inclusive and
      // avoids timezone-dependent parsing of YYYY-MM-DD strings.
      const isNotTransfer = !t.transfer_account_id;

      // Flag Filter Logic
      let matchesFlag = true;

      if (flagFilter === 'fatih') {
        // Special logic for "Fatih": Match flag NAMES "Bonus", "MasterCard", "AMEX"
        // Note: YNAB API returns flag_name if set. We check case-insensitive.
        const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
        matchesFlag = ['bonus', 'mastercard', 'amex'].includes(fName);
      } else if (flagFilter) {
        // Standard logic: Match by flag COLOR value (orange, purple, etc.)
        matchesFlag = t.flag_color === flagFilter;
      }

      return t.date >= startDate && t.date <= endDate && isNotTransfer && matchesFlag;
    });
  }

  async getScheduledTransactions(
    budgetId: string,
    accountId: string = 'all',
    flagFilter: string | null = null,
    options?: RequestOptions
  ): Promise<YNABScheduledTransaction[]> {
    let transactions = await this.getCollectionWithDelta<YNABScheduledTransaction>(
      `scheduled:${budgetId}`,
      `${BASE_URL}/budgets/${budgetId}/scheduled_transactions`,
      'scheduledTransactions',
      'scheduled_transactions',
      options
    );

    // Filter by Account
    if (accountId !== 'all') {
      transactions = transactions.filter(t => t.account_id === accountId);
    }

    // Filter out deleted and transfers
    return transactions.filter(t => {
      if (t.deleted) return false;
      if (t.transfer_account_id) return false;

      // Flag Filter Logic (same as regular transactions)
      let matchesFlag = true;

      if (flagFilter === 'fatih') {
        const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
        matchesFlag = ['bonus', 'mastercard', 'amex'].includes(fName);
      } else if (flagFilter) {
        matchesFlag = t.flag_color === flagFilter;
      }

      return matchesFlag;
    });
  }

  /**
   * Expands scheduled transactions into individual occurrences over a given number of months
   * This projects recurring payments into the future
   */
  expandScheduledTransactions(
    scheduledTransactions: YNABScheduledTransaction[],
    monthsAhead: number = 12
  ): ExpandedScheduledTransaction[] {
    const expanded: ExpandedScheduledTransaction[] = [];
    const today = new Date();
    const endDate = new Date(today.getFullYear(), today.getMonth() + monthsAhead, 0);

    for (const st of scheduledTransactions) {
      // Handle subtransactions (split transactions)
      if (st.subtransactions && st.subtransactions.length > 0) {
        for (const sub of st.subtransactions) {
          if (sub.deleted || sub.transfer_account_id) continue;

          const occurrences = this.getOccurrences(st.date_next, st.frequency, endDate);
          for (const date of occurrences) {
            expanded.push({
              id: `${sub.id}-${date}`,
              date,
              amount: sub.amount,
              payee_name: sub.payee_name || st.payee_name,
              category_name: sub.category_name,
              category_id: sub.category_id,
              memo: sub.memo || st.memo,
              flag_color: st.flag_color,
              flag_name: st.flag_name,
              frequency: st.frequency,
              isRecurring: st.frequency !== 'never',
            });
          }
        }
      } else {
        // Regular scheduled transaction
        const occurrences = this.getOccurrences(st.date_next, st.frequency, endDate);
        for (const date of occurrences) {
          expanded.push({
            id: `${st.id}-${date}`,
            date,
            amount: st.amount,
            payee_name: st.payee_name,
            category_name: st.category_name,
            category_id: st.category_id,
            memo: st.memo,
            flag_color: st.flag_color,
            flag_name: st.flag_name,
            frequency: st.frequency,
            isRecurring: st.frequency !== 'never',
          });
        }
      }
    }

    return expanded;
  }

  private getOccurrences(dateNext: string, frequency: string, endDate: Date): string[] {
    const occurrences: string[] = [];
    let currentDate = new Date(dateNext);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // For non-recurring, just add the single date if it's in the future
    if (frequency === 'never') {
      if (currentDate >= today && currentDate <= endDate) {
        occurrences.push(this.formatDate(currentDate));
      }
      return occurrences;
    }

    // For recurring, calculate all occurrences up to endDate
    while (currentDate <= endDate && occurrences.length < 100) { // Safety limit
      if (currentDate >= today) {
        occurrences.push(this.formatDate(currentDate));
      }
      currentDate = this.getNextOccurrence(currentDate, frequency);
    }

    return occurrences;
  }

  private getNextOccurrence(date: Date, frequency: string): Date {
    const next = new Date(date);

    switch (frequency) {
      case 'daily':
        next.setDate(next.getDate() + 1);
        break;
      case 'weekly':
        next.setDate(next.getDate() + 7);
        break;
      case 'everyOtherWeek':
        next.setDate(next.getDate() + 14);
        break;
      case 'twiceAMonth':
        // Approximate: add 15 days
        next.setDate(next.getDate() + 15);
        break;
      case 'every4Weeks':
        next.setDate(next.getDate() + 28);
        break;
      case 'monthly':
        next.setMonth(next.getMonth() + 1);
        break;
      case 'everyOtherMonth':
        next.setMonth(next.getMonth() + 2);
        break;
      case 'every3Months':
        next.setMonth(next.getMonth() + 3);
        break;
      case 'every4Months':
        next.setMonth(next.getMonth() + 4);
        break;
      case 'twiceAYear':
        next.setMonth(next.getMonth() + 6);
        break;
      case 'yearly':
        next.setFullYear(next.getFullYear() + 1);
        break;
      case 'everyOtherYear':
        next.setFullYear(next.getFullYear() + 2);
        break;
      default:
        // Unknown frequency, add a month as default
        next.setMonth(next.getMonth() + 1);
    }

    return next;
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
