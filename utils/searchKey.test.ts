import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { searchKey } from './searchKey';

describe('searchKey', () => {
  it('folds Turkish dotted/dotless i to the same key', () => {
    // The bug: "ULAŞIM".toLowerCase() is "ulaşim" (dotted) while
    // "Ulaşım".toLowerCase() is "ulaşım" (dotless) — they never matched.
    expect(searchKey('ULAŞIM')).toBe(searchKey('Ulaşım'));
    expect(searchKey('İSTANBUL')).toBe(searchKey('istanbul'));
    expect(searchKey('ISPARTA')).toBe(searchKey('ısparta'));
  });

  it('folds diacritics so ASCII input finds accented text', () => {
    expect(searchKey('Ulaşım')).toBe('ulasim');
    expect(searchKey('Öğün')).toBe('ogun');
    expect(searchKey('ÇİÇEK')).toBe('cicek');
    expect(searchKey('Şişli')).toBe('sisli');
  });

  it('is locale-independent for the whole Turkish alphabet', () => {
    expect(searchKey('ÇĞİIÖŞÜ')).toBe(searchKey('çğiıöşü'));
  });

  it('leaves ASCII and digits alone', () => {
    expect(searchKey('Migros 123')).toBe('migros 123');
  });

  it('treats null and undefined as empty', () => {
    expect(searchKey(null)).toBe('');
    expect(searchKey(undefined)).toBe('');
    expect(searchKey('')).toBe('');
  });

  it('is idempotent', () => {
    expect(searchKey(searchKey('ULAŞIM'))).toBe(searchKey('ULAŞIM'));
  });
});
