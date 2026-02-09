"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.YNABService = exports.RateLimitError = exports.AuthError = exports.NetworkError = exports.TimeoutError = void 0;
const BASE_URL = '/api/ynab';
// Request configuration
const REQUEST_TIMEOUT_MS = 15000; // 15 seconds to avoid long hangs on mobile
const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [1000, 2000, 4000]; // Exponential backoff
// Custom error types for better error handling
class TimeoutError extends Error {
    constructor(message = 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.') {
        super(message);
        this.name = 'TimeoutError';
    }
}
exports.TimeoutError = TimeoutError;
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
    /**
     * Fetch with timeout using AbortController
     */
    async fetchWithTimeout(url, options, timeoutMs = REQUEST_TIMEOUT_MS) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal,
            });
            return response;
        }
        catch (error) {
            if (error.name === 'AbortError') {
                throw new TimeoutError();
            }
            throw new NetworkError('Bağlantı hatası oluştu. İnternet bağlantınızı kontrol edin.', true);
        }
        finally {
            clearTimeout(timeoutId);
        }
    }
    /**
     * Fetch with automatic retry for transient errors
     */
    async fetchWithRetry(url, options, retries = MAX_RETRIES) {
        let lastError = null;
        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                const response = await this.fetchWithTimeout(url, options);
                // Check for rate limiting
                if (response.status === 429) {
                    const retryAfter = parseInt(response.headers.get('Retry-After') || '60', 10);
                    throw new RateLimitError(retryAfter);
                }
                // Check for auth errors (non-retryable)
                if (response.status === 401) {
                    throw new AuthError();
                }
                // Check for server errors (retryable)
                if (response.status >= 500 && attempt < retries) {
                    const delay = RETRY_DELAYS_MS[attempt] || RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1];
                    console.log(`[YNAB] Server error (${response.status}), retrying in ${delay}ms... (attempt ${attempt + 1}/${retries})`);
                    await this.sleep(delay);
                    continue;
                }
                return response;
            }
            catch (error) {
                lastError = error;
                // Don't retry auth errors or rate limit errors
                if (error instanceof AuthError || error instanceof RateLimitError) {
                    throw error;
                }
                // Retry timeout and network errors
                if ((error instanceof TimeoutError || error instanceof NetworkError) && attempt < retries) {
                    const delay = RETRY_DELAYS_MS[attempt] || RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1];
                    console.log(`[YNAB] ${error.message}, retrying in ${delay}ms... (attempt ${attempt + 1}/${retries})`);
                    await this.sleep(delay);
                    continue;
                }
                throw error;
            }
        }
        throw lastError || new NetworkError('Bilinmeyen hata oluştu.');
    }
    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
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
    async getBudgets() {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets`, {
            headers: this.getHeaders(),
        });
        const data = await this.handleResponse(response);
        return data.data.budgets;
    }
    async getAccounts(budgetId) {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets/${budgetId}/accounts`, {
            headers: this.getHeaders(),
        });
        const data = await this.handleResponse(response);
        return data.data.accounts.filter((acc) => !acc.closed && acc.on_budget);
    }
    async getBudgetCategories(budgetId, month) {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets/${budgetId}/months/${month}/categories`, {
            headers: this.getHeaders(),
        });
        const data = await this.handleResponse(response);
        return data.data.categories || [];
    }
    async getTransactions(budgetId, accountId, startDate, endDate, flagFilter = null) {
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
        });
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
    async getScheduledTransactions(budgetId, accountId = 'all', flagFilter = null) {
        const response = await this.fetchWithRetry(`${BASE_URL}/budgets/${budgetId}/scheduled_transactions`, {
            headers: this.getHeaders(),
        });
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
