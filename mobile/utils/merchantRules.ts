/**
 * Merchant rule engine for automatic categorization and aliasing
 * Ported from /utils/merchantRules.ts with AsyncStorage support
 */

import { YNABTransaction, YNABSubtransaction } from '../types/ynab';
import storage from './storage';

export type MerchantMatchType = 'contains' | 'startsWith' | 'exact';

export interface MerchantRule {
  id: string;
  match: string;
  matchType: MerchantMatchType;
  categoryId?: string;
  categoryName?: string;
  merchantAlias?: string;
  enabled: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'merchantRules';

const normalize = (value: string | null | undefined) => (value || '').trim().toLowerCase();

export const loadMerchantRules = async (): Promise<MerchantRule[]> => {
  try {
    const raw = await storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MerchantRule[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('Unable to read merchant rules from storage', e);
    return [];
  }
};

export const saveMerchantRules = async (rules: MerchantRule[]): Promise<MerchantRule[]> => {
  try {
    await storage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch (e) {
    console.warn('Unable to persist merchant rules', e);
  }
  return rules;
};

export const createMerchantRule = (partial: Omit<MerchantRule, 'id' | 'createdAt'>): MerchantRule => ({
  ...partial,
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  createdAt: new Date().toISOString(),
});

const matchesRule = (payee: string | null | undefined, rule: MerchantRule): boolean => {
  const target = normalize(payee);
  const pattern = normalize(rule.match);
  if (!target || !pattern) return false;
  if (rule.matchType === 'exact') return target === pattern;
  if (rule.matchType === 'startsWith') return target.startsWith(pattern);
  return target.includes(pattern);
};

const applyRuleToFields = (
  payeeName: string | null | undefined,
  categoryId: string | null | undefined,
  categoryName: string | null | undefined,
  rules: MerchantRule[]
) => {
  let updatedPayee = payeeName || '';
  let updatedCategoryId = categoryId || '';
  let updatedCategoryName = categoryName || '';

  for (const rule of rules) {
    if (!rule.enabled || !matchesRule(updatedPayee, rule)) continue;
    if (rule.merchantAlias) {
      updatedPayee = rule.merchantAlias;
    }
    if (rule.categoryId || rule.categoryName) {
      updatedCategoryId = rule.categoryId || updatedCategoryId;
      updatedCategoryName = rule.categoryName || updatedCategoryName;
    }
    break;
  }

  return {
    payeeName: updatedPayee || payeeName || '',
    categoryId: updatedCategoryId || categoryId || '',
    categoryName: updatedCategoryName || categoryName || '',
  };
};

const applyRulesToSubtransaction = (
  sub: YNABSubtransaction,
  rules: MerchantRule[]
): YNABSubtransaction => {
  const updated = applyRuleToFields(sub.payee_name, sub.category_id, sub.category_name, rules);
  return {
    ...sub,
    payee_name: updated.payeeName || sub.payee_name,
    category_id: updated.categoryId || sub.category_id,
    category_name: updated.categoryName || sub.category_name,
  };
};

export const applyMerchantRules = (
  transactions: YNABTransaction[],
  rules: MerchantRule[]
): YNABTransaction[] => {
  if (!rules.length) return transactions;

  return transactions.map((tx) => {
    const updated = applyRuleToFields(tx.payee_name, tx.category_id, tx.category_name, rules);
    const subtransactions = tx.subtransactions
      ? tx.subtransactions.map((sub) => applyRulesToSubtransaction(sub, rules))
      : undefined;

    return {
      ...tx,
      payee_name: updated.payeeName || tx.payee_name,
      category_id: updated.categoryId || tx.category_id,
      category_name: updated.categoryName || tx.category_name,
      subtransactions,
    };
  });
};
