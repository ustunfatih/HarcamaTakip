import type { InflowItem } from '../types';

export type InflowTag = 'refund' | 'income';
export type InflowTags = Record<string, InflowTag>;

const STORAGE_KEY = 'ht:inflow-tags:v1';

export const loadInflowTags = (): InflowTags => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const saveInflowTags = (tags: InflowTags): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tags));
  } catch {
    // Private mode or full storage: tags simply won't persist.
  }
};

/** Sum of positive transactions the user marked as refunds; these reduce net spending. */
export const sumRefunds = (inflows: InflowItem[] | undefined, tags: InflowTags): number =>
  Math.round(
    (inflows || []).reduce((sum, item) => sum + (tags[item.id] === 'refund' ? item.amount : 0), 0) * 100,
  ) / 100;

/** Positive transactions the user has not yet marked as refund or income. */
export const untaggedInflows = (inflows: InflowItem[] | undefined, tags: InflowTags): InflowItem[] =>
  (inflows || []).filter((item) => !tags[item.id]);
