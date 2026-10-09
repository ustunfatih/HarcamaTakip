import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { inflowTagOf, sumRefunds } from './inflowTags';
import { personKeyOf } from './people';

const inflows = [
  { id: 'a', date: '2026-10-01', payee: 'X', category: 'Market', amount: 100.1, kind: 'categorized' as const },
  { id: 'b', date: '2026-10-02', payee: 'Y', category: '', amount: 50.2, kind: 'unclassified' as const },
  { id: 'c', date: '2026-10-03', payee: 'Z', category: 'Giyim', amount: 25, kind: 'categorized' as const },
];

describe('inflow tags', () => {
  it('treats Inflow categories as income and everything else as refunds', () => {
    expect(inflowTagOf({ ...inflows[0], category: 'Inflow: Ready to Assign' })).toBe('income');
    expect(inflowTagOf(inflows[0])).toBe('refund');
    expect(inflowTagOf(inflows[1])).toBe('refund');
  });

  it('only refunds reduce net spending', () => {
    expect(sumRefunds([...inflows, { ...inflows[0], id: 'd', category: 'Inflow', amount: 40 }])).toBe(175.3);
    expect(sumRefunds(undefined)).toBe(0);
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
