/**
 * Core utilities for mobile app
 * Ported from /utils.ts with React Native adaptations
 */

import LZString from 'lz-string';
import { ReportData, CategorySpending, YNABTransaction } from '../types/ynab';

// Currency symbols map for common currencies
export const CURRENCY_SYMBOLS: Record<string, string> = {
  TRY: '₺',
  USD: '$',
  EUR: '€',
  GBP: '£',
  QAR: 'ر.ق',  // Qatari Riyal
  AED: 'د.إ',  // UAE Dirham
  SAR: 'ر.س',  // Saudi Riyal
  JPY: '¥',
  KWD: 'د.ك',  // Kuwaiti Dinar
  BHD: 'د.ب',  // Bahraini Dinar
  OMR: 'ر.ع',  // Omani Rial
};

// Global currency state (set from App.tsx when budget changes)
let currentCurrencySymbol = '₺';
let currentCurrencyCode = 'TRY';

const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const dateRangeFormatter = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' });

/**
 * Allowlist of valid currency symbols
 * If user provides a code, we map to canonical symbol
 */
const VALID_CURRENCY_SYMBOLS: Record<string, string> = {
  'USD': '$',
  'EUR': '€',
  'GBP': '£',
  'TRY': '₺',
  'JPY': '¥',
  'CNY': '¥',
  'KRW': '₩',
  'INR': '₹',
  'RUB': '₽',
  'BRL': 'R$',
  'CAD': 'CA$',
  'AUD': 'A$',
  'CHF': 'CHF',
  'SEK': 'kr',
  'NOK': 'kr',
  'DKK': 'kr',
  'PLN': 'zł',
  'CZK': 'Kč',
  'HUF': 'Ft',
};

export const setCurrency = (symbol: string, code: string) => {
  // Security: Validate and sanitize currency symbol to prevent XSS
  let safeSymbol = symbol;

  // If code is provided and valid, use canonical symbol (most secure)
  if (code && VALID_CURRENCY_SYMBOLS[code.toUpperCase()]) {
    safeSymbol = VALID_CURRENCY_SYMBOLS[code.toUpperCase()];
  } else if (symbol) {
    // Sanitize symbol: remove dangerous characters
    // Only allow: letters, currency symbols, and safe punctuation
    safeSymbol = symbol.replace(/[<>"'&/\\]/g, '');

    // If sanitization removed everything, use fallback
    if (!safeSymbol || safeSymbol.length === 0) {
      console.warn('[Security] Invalid currency symbol provided, using default');
      safeSymbol = code ? (CURRENCY_SYMBOLS[code] || code) : '$';
    }

    // Length limit (currency symbols are typically 1-3 chars)
    if (safeSymbol.length > 5) {
      console.warn('[Security] Currency symbol too long, truncating');
      safeSymbol = safeSymbol.substring(0, 5);
    }
  } else {
    // No symbol or code provided, use fallback
    safeSymbol = code ? (CURRENCY_SYMBOLS[code] || code) : '$';
  }

  currentCurrencySymbol = safeSymbol;
  currentCurrencyCode = code;
};

export const getCurrencySymbol = () => currentCurrencySymbol;
export const getCurrencyCode = () => currentCurrencyCode;

export const formatCurrency = (amount: number, customSymbol?: string): string => {
  const symbol = customSymbol || currentCurrencySymbol;
  const formatted = currencyFormatter.format(amount);
  return `${symbol}${formatted}`;
};

export const formatDateRange = (start: string, end: string): string => {
  // Parsing YYYY-MM-DD manually to avoid timezone issues
  const parseDate = (dStr: string) => {
    const [year, month, day] = dStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const s = parseDate(start);
  const e = parseDate(end);

  const sStr = dateRangeFormatter.format(s);
  const eStr = dateRangeFormatter.format(e);

  return `${sStr} - ${eStr}`;
};

/**
 * Get color hex value for category visualization
 * Replaces web's Tailwind color classes with actual hex colors
 */
export const getCategoryColor = (index: number): string => {
  const colors = [
    '#22c55e', // green-500
    '#ec4899', // pink-500
    '#2dd4bf', // teal-400
    '#fb923c', // orange-400
    '#14b8a6', // teal-500
  ];
  return colors[index % colors.length];
};

// --- Data Compression/Decompression for Sharing ---

// Minified types for URL compression
type MinifiedTransaction = [string, number]; // [payee, amount]
type MinifiedCategory = [string, number, MinifiedTransaction[]]; // [name, total, top_payees]
type MinifiedDataV1 = [number, string, string, MinifiedCategory[], number[]]; // [total, start, end, categories, dayOfWeekStats]
type MinifiedDataV2 = [number, string, string, MinifiedCategory[], number[], string, string]; // + currencySymbol, currencyCode
type MinifiedDataV3 = [number, string, string, MinifiedCategory[], number[], string, string, 'full' | 'summary']; // + shareMode
type MinifiedData = MinifiedDataV1 | MinifiedDataV2 | MinifiedDataV3;

export const compressData = (data: ReportData, options?: { summaryOnly?: boolean }): string => {
  const currencySymbol = data.currencySymbol || getCurrencySymbol();
  const currencyCode = data.currencyCode || getCurrencyCode();
  const summaryOnly = options?.summaryOnly === true;
  const shareMode: 'full' | 'summary' = summaryOnly ? 'summary' : 'full';
  const minified: MinifiedData = [
    data.totalSpent,
    data.startDate,
    data.endDate,
    data.categories.map(c => {
      // 1. Aggregate payees first to ensure we sort correctly
      const payeeMap: Record<string, number> = {};
      c.transactions.forEach(t => {
        const p = t.payee_name || 'Bilinmeyen';
        const amt = -t.amount / 1000;
        payeeMap[p] = (payeeMap[p] || 0) + amt;
      });

      // 2. Convert to array and Sort by amount desc
      const sortedPayees = Object.entries(payeeMap)
        .map(([name, total]) => ({ name, total }))
        .sort((a, b) => b.total - a.total);

      // 3. LIMIT TO TOP 10 Payees to save URL space
      const topPayees = summaryOnly
        ? []
        : sortedPayees.slice(0, 10).map(p => [
          p.name,
          p.total
        ] as MinifiedTransaction);

      return [
        c.categoryName,
        c.totalAmount,
        topPayees
      ] as MinifiedCategory;
    }),
    (() => {
      if (data.dayOfWeekStats && data.dayOfWeekStats.length === 7) {
        return data.dayOfWeekStats;
      }
      const dayStats = Array(7).fill(0);
      data.categories.forEach(c => {
        c.transactions.forEach(t => {
          const dateParts = t.date.split('-').map(Number);
          if (dateParts.length === 3) {
            const d = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
            if (!isNaN(d.getTime())) {
              dayStats[d.getDay()] += (-t.amount / 1000);
            }
          }
        });
      });
      return dayStats;
    })(),
    currencySymbol,
    currencyCode,
    shareMode
  ];

  const json = JSON.stringify(minified);
  return LZString.compressToEncodedURIComponent(json);
};

export const decompressData = (compressed: string): ReportData | null => {
  try {
    const json = LZString.decompressFromEncodedURIComponent(compressed);
    if (!json) return null;
    const minified: MinifiedData = JSON.parse(json);

    const [totalSpent, startDate, endDate, minCategories, dayOfWeekStats, currencySymbol, currencyCode, shareMode] = minified;

    const categories: CategorySpending[] = minCategories.map((mc) => {
      const [name, total, minTrans] = mc;

      // Reconstruct transactions object for CategoryCard compatibility
      const transactions = minTrans.map((mt) => ({
        payee_name: mt[0],
        amount: mt[1] * 1000 * -1,

        // Dummy fields
        id: 'share', date: '', memo: null, cleared: '', approved: true,
        flag_color: null, account_id: '', payee_id: null, category_id: null,
        transfer_account_id: null, import_id: null, deleted: false,
        account_name: '', category_name: name,
        flag_name: null,
      } as YNABTransaction));

      return {
        categoryId: name,
        categoryName: name,
        totalAmount: total,
        transactions: transactions,
        color: ''
      };
    });

    return {
      totalSpent,
      startDate,
      endDate,
      categories,
      dayOfWeekStats,
      currencySymbol,
      currencyCode,
      sharedMode: shareMode || 'full'
    };
  } catch (e) {
    console.error("Decompression failed", e);
    return null;
  }
};
