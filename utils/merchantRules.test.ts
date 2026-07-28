import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { YNABTransaction } from '../types';
import { applyMerchantRules, MerchantRule } from './merchantRules';

const makeTransaction = (payee_name: string): YNABTransaction => ({
  id: 'tx-1',
  date: '2026-07-01',
  amount: -50000,
  memo: null,
  cleared: 'cleared',
  approved: true,
  flag_color: null,
  flag_name: null,
  account_id: 'acc',
  payee_id: null,
  category_id: 'cat-other',
  transfer_account_id: null,
  import_id: null,
  deleted: false,
  account_name: 'Kart',
  payee_name,
  category_name: 'Diğer',
});

const makeRule = (match: string, matchType: MerchantRule['matchType'] = 'contains'): MerchantRule => ({
  id: 'rule-1',
  match,
  matchType,
  categoryId: 'cat-ulasim',
  categoryName: 'Ulaşım',
  merchantAlias: 'Metro İstanbul',
  enabled: true,
  createdAt: '2026-07-01T00:00:00.000Z',
});

describe('merchantRules — Turkish case folding', () => {
  // A rule saved in one casing has to keep matching payees in another; invariant
  // lowercasing broke this for the dotted/dotless i.
  ['ULAŞIM', 'ulaşım', 'ULASIM', 'ulasim'].forEach((pattern) => {
    it(`matches payee "Ulaşım Kart" with a rule written as "${pattern}"`, () => {
      const [tx] = applyMerchantRules([makeTransaction('Ulaşım Kart')], [makeRule(pattern)]);
      expect(tx.category_name).toBe('Ulaşım');
      expect(tx.payee_name).toBe('Metro İstanbul');
    });
  });

  it('matches an accented payee from an ASCII rule with startsWith', () => {
    const [tx] = applyMerchantRules(
      [makeTransaction('ULAŞIM KART A.Ş.')],
      [makeRule('ulasim', 'startsWith')]
    );
    expect(tx.category_name).toBe('Ulaşım');
  });

  it('matches an exact rule across casing and diacritics', () => {
    const [tx] = applyMerchantRules([makeTransaction('ULASIM')], [makeRule('Ulaşım', 'exact')]);
    expect(tx.category_name).toBe('Ulaşım');
  });

  it('leaves unrelated payees untouched', () => {
    const [tx] = applyMerchantRules([makeTransaction('Migros')], [makeRule('ulasim')]);
    expect(tx.category_name).toBe('Diğer');
    expect(tx.payee_name).toBe('Migros');
  });

  it('ignores disabled rules', () => {
    const rule = { ...makeRule('ULAŞIM'), enabled: false };
    const [tx] = applyMerchantRules([makeTransaction('Ulaşım Kart')], [rule]);
    expect(tx.category_name).toBe('Diğer');
  });
});
