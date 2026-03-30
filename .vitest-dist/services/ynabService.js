"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.YNABService = exports.RateLimitError = exports.AuthError = exports.NetworkError = exports.RequestAbortedError = exports.TimeoutError = void 0;
const BASE_URL = '/api/ynab';
const ENDPOINT_POLICIES = {
    budgets: { timeoutMs: 10000, retries: 1, retryDelaysMs: [400], jitterRatio: 0.25 },
    accounts: { timeoutMs: 12000, retries: 1, retryDelaysMs: [500], jitterRatio: 0.25 },
    categories: { timeoutMs: 15000, retries: 1, retryDelaysMs: [600], jitterRatio: 0.25 },
    transactions: { timeoutMs: 20000, retries: 2, retryDelaysMs: [700, 1500], jitterRatio: 0.25 },
    scheduledTransactions: { timeoutMs: 18000, retries: 2, retryDelaysMs: [700, 1400], jitterRatio: 0.25 },
};
// Custom error types for better error handling
class TimeoutError extends Error {
    constructor(message = 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.') {
        super(message);
        this.name = 'TimeoutError';
    }
}
exports.TimeoutError = TimeoutError;
class RequestAbortedError extends Error {
    constructor(message = 'İstek iptal edildi.') {
        super(message);
        this.name = 'RequestAbortedError';
    }
}
exports.RequestAbortedError = RequestAbortedError;
class NetworkError extends Error {
    constructor(message, isRetryable = true, statusCode) {
        super(message);
        this.name = 'NetworkError';
        this.isRetryable = isRetryable;
        this.statusCode = statusCode;
    }
}
exports.NetworkError = NetworkError;
class AuthError extends Error {
    constructor(message = 'Yetkisiz erişim. Sunucu yapılandırmasını kontrol edin.') {
        super(message);
        this.name = 'AuthError';
    }
}
exports.AuthError = AuthError;
class RateLimitError extends Error {
    constructor(retryAfter = 60) {
        super(`Çok fazla istek gönderildi. ${retryAfter} saniye sonra tekrar deneyin.`);
        this.name = 'RateLimitError';
        this.retryAfter = retryAfter;
    }
}
exports.RateLimitError = RateLimitError;
class YNABService {
    getHeaders() {
        return {
            'Content-Type': 'application/json',
        };
    }
    resolvePolicy(endpoint, override) {
        const base = ENDPOINT_POLICIES[endpoint];
        return {
            timeoutMs: override?.timeoutMs ?? base.timeoutMs,
            retries: override?.retries ?? base.retries,
            retryDelaysMs: override?.retryDelaysMs ?? base.retryDelaysMs,
            jitterRatio: override?.jitterRatio ?? base.jitterRatio,
        };
    }
    toAbortError(callerSignal, timeoutSignal) {
        if (callerSignal?.aborted && !timeoutSignal.aborted) {
            return new RequestAbortedError();
        }
        return new TimeoutError();
    }
    async sleep(ms, signal) {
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
    async fetchWithTimeout(url, options, timeoutMs, callerSignal) {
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
        }
        catch (error) {
            if (error?.name === 'AbortError') {
                throw this.toAbortError(callerSignal, timeoutController.signal);
            }
            throw new NetworkError('Bağlantı hatası oluştu. İnternet bağlantınızı kontrol edin.', true);
        }
        finally {
            clearTimeout(timeoutId);
            timeoutController.signal.removeEventListener('abort', abortOnTimeout);
            callerSignal?.removeEventListener('abort', abortOnCaller);
        }
    }
    async fetchWithRetry(url, options, endpoint, requestOptions) {
        const policy = this.resolvePolicy(endpoint, requestOptions?.policy);
        let lastError = null;
        for (let attempt = 0; attempt <= policy.retries; attempt++) {
            if (requestOptions?.signal?.aborted) {
                throw new RequestAbortedError();
            }
            try {
                const response = await this.fetchWithTimeout(url, options, policy.timeoutMs, requestOptions?.signal);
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
            }
            catch (error) {
                const resolvedError = error instanceof Error ? error : new Error('Bilinmeyen hata oluştu.');
                lastError = resolvedError;
                if (resolvedError instanceof AuthError ||
                    resolvedError instanceof RateLimitError ||
                    resolvedError instanceof RequestAbortedError) {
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
    async handleResponse(response) {
        if (!response.ok) {
            let errorMessage = `Hata kodu: ${response.status}`;
            try {
                const errorBody = await response.json();
                if (errorBody.error && errorBody.error.detail) {
                    errorMessage = `YNAB Hatası: ${errorBody.error.detail}`;
                }
                else if (errorBody.error && errorBody.error.name) {
                    errorMessage = `YNAB Hatası: ${errorBody.error.name}`;
                }
            }
            catch (e) {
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
    async getBudgets(options) {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets`, {
            headers: this.getHeaders(),
        }, 'budgets', options);
        const data = await this.handleResponse(response);
        return data.data.budgets;
    }
    async getAccounts(budgetId, options) {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets/${budgetId}/accounts`, {
            headers: this.getHeaders(),
        }, 'accounts', options);
        const data = await this.handleResponse(response);
        return data.data.accounts.filter((acc) => !acc.closed && acc.on_budget);
    }
    async getBudgetCategories(budgetId, month, options) {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets/${budgetId}/months/${month}/categories`, {
            headers: this.getHeaders(),
        }, 'categories', options);
        const data = await this.handleResponse(response);
        return data.data.categories || [];
    }
    async getTransactions(budgetId, accountId, startDate, endDate, flagFilter = null, options) {
        // Determine fetch URL based on account selection
        let url = `${BASE_URL}/budgets/${budgetId}/transactions`;
        // If a specific account is selected (not "all"), filter by it
        if (accountId !== 'all') {
            url = `${BASE_URL}/budgets/${budgetId}/accounts/${accountId}/transactions`;
        }
        const params = new URLSearchParams({
            since_date: startDate,
        });
        const response = await this.fetchWithRetry(`${url}?${params.toString()}`, {
            headers: this.getHeaders(),
        }, 'transactions', options);
        const data = await this.handleResponse(response);
        let transactions = data.data.transactions;
        // Client-side filtering
        return transactions.filter(t => {
            const tDate = new Date(t.date);
            const start = new Date(startDate);
            const end = new Date(endDate);
            // Removed 'isSpending = t.amount < 0' to allow inflows (refunds/income)
            // Strictly exclude transfers between accounts
            const isNotTransfer = !t.transfer_account_id;
            // Flag Filter Logic
            let matchesFlag = true;
            if (flagFilter === 'fatih') {
                // Special logic for "Fatih": Match flag NAMES "Bonus", "MasterCard", "AMEX"
                // Note: YNAB API returns flag_name if set. We check case-insensitive.
                const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
                matchesFlag = ['bonus', 'mastercard', 'amex'].includes(fName);
            }
            else if (flagFilter) {
                // Standard logic: Match by flag COLOR value (orange, purple, etc.)
                matchesFlag = t.flag_color === flagFilter;
            }
            return tDate >= start && tDate <= end && isNotTransfer && matchesFlag;
        });
    }
    async getScheduledTransactions(budgetId, accountId = 'all', flagFilter = null, options) {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets/${budgetId}/scheduled_transactions`, {
            headers: this.getHeaders(),
        }, 'scheduledTransactions', options);
        const data = await this.handleResponse(response);
        let transactions = data.data.scheduled_transactions;
        // Filter by Account
        if (accountId !== 'all') {
            transactions = transactions.filter(t => t.account_id === accountId);
        }
        // Filter out deleted and transfers
        return transactions.filter(t => {
            if (t.deleted)
                return false;
            if (t.transfer_account_id)
                return false;
            // Flag Filter Logic (same as regular transactions)
            let matchesFlag = true;
            if (flagFilter === 'fatih') {
                const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
                matchesFlag = ['bonus', 'mastercard', 'amex'].includes(fName);
            }
            else if (flagFilter) {
                matchesFlag = t.flag_color === flagFilter;
            }
            return matchesFlag;
        });
    }
    /**
     * Expands scheduled transactions into individual occurrences over a given number of months
     * This projects recurring payments into the future
     */
    expandScheduledTransactions(scheduledTransactions, monthsAhead = 12) {
        const expanded = [];
        const today = new Date();
        const endDate = new Date(today.getFullYear(), today.getMonth() + monthsAhead, 0);
        for (const st of scheduledTransactions) {
            // Handle subtransactions (split transactions)
            if (st.subtransactions && st.subtransactions.length > 0) {
                for (const sub of st.subtransactions) {
                    if (sub.deleted || sub.transfer_account_id)
                        continue;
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
            }
            else {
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
    getOccurrences(dateNext, frequency, endDate) {
        const occurrences = [];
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
    getNextOccurrence(date, frequency) {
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
    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}
exports.YNABService = YNABService;
