import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { isMissingPayee, filterMissingPayee } from './missingPayee';

const tx = (payee_name: string | null, transfer_account_id: string | null = null) => ({
  payee_name,
  transfer_account_id,
});

describe('isMissingPayee', () => {
  it('flags null payee_name as missing', () => {
    expect(isMissingPayee(tx(null))).toBe(true);
  });

  it('flags empty string payee_name as missing', () => {
    expect(isMissingPayee(tx(''))).toBe(true);
  });

  it('flags whitespace-only payee_name as missing', () => {
    expect(isMissingPayee(tx('   '))).toBe(true);
  });

  it('does not flag a normal payee', () => {
    expect(isMissingPayee(tx('Migros'))).toBe(false);
  });

  it('excludes transfers even with an empty payee_name', () => {
    expect(isMissingPayee(tx(null, 'account-123'))).toBe(false);
  });

  it('excludes payee names starting with "Transfer"', () => {
    expect(isMissingPayee(tx('Transfer : Kredi Kartı'))).toBe(false);
  });
});

describe('filterMissingPayee', () => {
  it('keeps only missing-payee, non-transfer transactions', () => {
    const transactions = [tx('Migros'), tx(null), tx(''), tx(null, 'acc-1'), tx('   ')];
    expect(filterMissingPayee(transactions)).toEqual([tx(null), tx(''), tx('   ')]);
  });
});
