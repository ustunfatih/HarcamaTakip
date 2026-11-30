import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { YNABTransaction } from '../../types';
import { YNABService } from '../../services/ynabService';
import { applyMerchantRules, loadMerchantRules } from '../../utils/merchantRules';
import { isExpenseTransaction, normalizeReportTransactions, payeeIdentityKey } from '../../utils/transactionSemantics.js';
import { personKeyOf } from '../../utils/people';
import { getStableCategoryColor } from '../report/mobile/categoryColors';
import type { DayTotal, Expense } from './ChartLab';

/*
 * Long-window data for the few lab cards that look past the selected range
 * (loyalty: last 12 months; badges and streak records: all time). Read-only:
 * one GET of every transaction up to the range's end, for the same budget,
 * account and person as the report, fetched only once such a card scrolls
 * into view and shared between them.
 */

export interface LabHistorySource {
  budgetId: string;
  accountId: string;
  flag: string;
  endDate: string;
}

export const LabHistoryContext = createContext<LabHistorySource | null>(null);

const ALL_TIME_START = '2000-01-01';
const EMPTY_EXPENSES: Expense[] = [];
const cache = new Map<string, Promise<Expense[]>>();

const toExpenses = (transactions: YNABTransaction[]): Expense[] =>
  normalizeReportTransactions(applyMerchantRules(transactions, loadMerchantRules()))
    .filter(isExpenseTransaction)
    .map((item) => {
      const categoryName = item.category_name || 'Kategorisiz';
      const categoryId = item.category_id || categoryName;
      return {
        date: item.date,
        amount: Math.abs(item.amount) / 1000,
        payee: item.payee_name || 'Bilinmeyen',
        account: item.account_name || 'Hesap',
        accountId: item.account_id,
        payeeKey: item.payee_name ? payeeIdentityKey(item) : undefined,
        person: personKeyOf(item),
        categoryId,
        categoryName,
        color: getStableCategoryColor(categoryId, categoryName),
      };
    });

const load = (source: LabHistorySource) => {
  const key = `${source.budgetId}:${source.accountId}:${source.flag}:${source.endDate}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = new YNABService()
      .getTransactions(source.budgetId, source.accountId, ALL_TIME_START, source.endDate, source.flag || null)
      .then(toExpenses);
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
};

export type LabHistoryStatus = 'idle' | 'loading' | 'ready' | 'error' | 'unavailable';

/** Every expense up to the range's end once the card holding `ref` is on screen; empty until then. */
export const useLabHistory = <T extends Element>() => {
  const source = useContext(LabHistoryContext);
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const sourceKey = source ? `${source.budgetId}:${source.accountId}:${source.flag}:${source.endDate}` : '';
  const [result, setResult] = useState<{ sourceKey: string; status: 'ready' | 'error'; expenses: Expense[] }>();

  useEffect(() => {
    if (!source || visible) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '200px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [source, visible]);

  useEffect(() => {
    if (!source || !visible) return undefined;
    let live = true;
    load(source)
      .then((expenses) => {
        if (live) setResult({ sourceKey, status: 'ready', expenses });
      })
      .catch(() => {
        if (live) setResult({ sourceKey, status: 'error', expenses: [] });
      });
    return () => {
      live = false;
    };
    // sourceKey stands in for the source object, which is rebuilt on every render.
  }, [sourceKey, visible]);

  const state = result?.sourceKey === sourceKey ? result : undefined;
  const status: LabHistoryStatus = state?.status ?? (!source ? 'unavailable' : visible ? 'loading' : 'idle');
  return { ref, status, expenses: state?.expenses ?? EMPTY_EXPENSES };
};

const addDay = (date: string) => {
  const next = new Date(`${date}T12:00:00`);
  next.setDate(next.getDate() + 1);
  return next.toISOString().slice(0, 10);
};

/** Daily totals from the first expense to `end`, zero-filled. */
export const dailyTotals = (expenses: Expense[], end: string): DayTotal[] => {
  if (!expenses.length) return [];
  const totals = new Map<string, number>();
  let first = end;
  expenses.forEach((item) => {
    totals.set(item.date, (totals.get(item.date) || 0) + item.amount);
    if (item.date < first) first = item.date;
  });
  const list: DayTotal[] = [];
  for (let date = first; date <= end; date = addDay(date)) list.push({ date, total: totals.get(date) || 0 });
  return list;
};
