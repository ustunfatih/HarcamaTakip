import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { sumRefunds, untaggedInflows } from './inflowTags';
import { personKeyOf } from './people';

const inflows = [
  { id: 'a', date: '2026-10-01', payee: 'X', category: 'Market', amount: 100.1, kind: 'categorized' as const },
  { id: 'b', date: '2026-10-02', payee: 'Y', category: '', amount: 50.2, kind: 'unclassified' as const },
  { id: 'c', date: '2026-10-03', payee: 'Z', category: 'Giyim', amount: 25, kind: 'categorized' as const },
];

describe('inflow tags', () => {
  it('only refunds reduce net spending', () => {
    expect(sumRefunds(inflows, { a: 'refund', b: 'income', c: 'refund' })).toBe(125.1);
    expect(sumRefunds(undefined, {})).toBe(0);
  });

  it('lists inflows that still need a decision', () => {
    expect(untaggedInflows(inflows, { a: 'refund' }).map((item) => item.id)).toEqual(['b', 'c']);
  });
});

describe('personKeyOf', () => {
  it('maps flags to household members', () => {
    expect(personKeyOf({ flag_color: 'orange', flag_name: null })).toBe('orange');
    expect(personKeyOf({ flag_color: 'purple', flag_name: null })).toBe('purple');
    expect(personKeyOf({ flag_color: 'blue', flag_name: 'Amex' })).toBe('fatih');
    expect(personKeyOf({ flag_color: null, flag_name: null })).toBe('none');
  });
});
