import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { YNABTransaction } from '../types';
import { buildSearchIndexEntry, matchSearchEntry } from './useTransactionSearch';
import { searchKey } from '../utils/searchKey';

const makeTransaction = (
  overrides: Partial<YNABTransaction> & { id: string }
): YNABTransaction => ({
  date: '2026-07-01',
  amount: -120000,
  memo: null,
  cleared: 'cleared',
  approved: true,
  flag_color: null,
  flag_name: null,
  account_id: 'acc',
  payee_id: null,
  category_id: 'cat-ulasim',
  transfer_account_id: null,
  import_id: null,
  deleted: false,
  account_name: 'Kart',
  payee_name: 'Metro İstanbul',
  category_name: 'Ulaşım',
  ...overrides,
});

// The whole point of the fold: users type in whatever case and without
// diacritics, and still have to reach the category named "Ulaşım".
const ULASIM_QUERIES = ['ULAŞIM', 'ulaşım', 'ULASIM', 'ulasim', 'Ulaşım', 'UlAsIm'];

describe('transaction search — Turkish case folding', () => {
  const entry = buildSearchIndexEntry(
    makeTransaction({ id: 'tx-1' }),
    'cat-ulasim',
    'Ulaşım'
  );

  ULASIM_QUERIES.forEach((query) => {
    it(`matches category "Ulaşım" when the user types "${query}"`, () => {
      const match = matchSearchEntry(entry, searchKey(query.trim()));
      expect(Boolean(match)).toBe(true);
      expect(match!.matchType).toBe('category');
      expect(match!.categoryId).toBe('cat-ulasim');
      // The display text stays the original, properly spelled name.
      expect(match!.matchedText).toBe('Ulaşım');
    });
  });

  it('matches an uppercase payee typed without diacritics', () => {
    const match = matchSearchEntry(entry, searchKey('METRO ISTANBUL'));
    expect(Boolean(match)).toBe(true);
    expect(match!.matchType).toBe('payee');
    expect(match!.matchedText).toBe('Metro İstanbul');
  });

  it('matches a memo regardless of case', () => {
    const withMemo = buildSearchIndexEntry(
      makeTransaction({ id: 'tx-2', memo: 'Aylık abonelik ödemesi' }),
      'cat-ulasim',
      'Ulaşım'
    );
    const match = matchSearchEntry(withMemo, searchKey('AYLIK ABONELIK'));
    expect(Boolean(match)).toBe(true);
    expect(match!.matchType).toBe('memo');
  });

  it('still rejects text that is genuinely absent', () => {
    expect(matchSearchEntry(entry, searchKey('MARKET'))).toBeNull();
  });

  it('prefers a payee match over a category match', () => {
    const match = matchSearchEntry(entry, searchKey('metro'));
    expect(match!.matchType).toBe('payee');
  });

  it('returns every entry when the query is empty', () => {
    const match = matchSearchEntry(entry, '');
    expect(Boolean(match)).toBe(true);
    expect(match!.matchType).toBe('payee');
  });

  it('folds the index keys, not just the query', () => {
    expect(entry.categoryKey).toBe('ulasim');
    expect(entry.payeeKey).toBe('metro istanbul');
  });
});
