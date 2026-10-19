import { describe, expect, it } from 'vitest';
import { throws } from 'node:assert/strict';
import { monthRange, parseGuessAmount, scoreGuess } from './gameLogic';

describe('HarcamaTakip 3 guessing game', () => {
  it('parses Turkish amounts without turning thousands into decimals', () => {
    expect(parseGuessAmount('45.000')).toBe(45000);
    expect(parseGuessAmount('45.000,50')).toBe(45000.5);
    expect(parseGuessAmount('45000.50')).toBe(45000.5);
    expect(parseGuessAmount('')).toBe(null);
    expect(parseGuessAmount('-10')).toBe(null);
    expect(parseGuessAmount('1e5')).toBe(null);
  });
  it('scores overestimates and underestimates symmetrically', () => {
    expect(scoreGuess(950, 1000).stars).toBe(3);
    expect(scoreGuess(1050, 1000).stars).toBe(3);
    expect(scoreGuess(850, 1000).stars).toBe(2);
    expect(scoreGuess(700, 1000).stars).toBe(1);
    expect(scoreGuess(2000, 1000).accuracy).toBe(0);
    expect(scoreGuess(10000, 1000).accuracy).toBe(0);
  });
  it('does not divide by zero for months without spending', () => {
    expect(scoreGuess(0, 0).accuracy).toBe(100);
    expect(scoreGuess(10, 0).errorPercent).toBe(null);
    expect(scoreGuess(10, 0).stars).toBe(0);
  });
  it('rejects invalid guesses', () => {
    throws(() => scoreGuess(-1, 100));
    throws(() => scoreGuess(Number.NaN, 100));
  });
  it('caps the current month at today and respects leap years', () => {
    expect(monthRange('2026-10', new Date(2026, 9, 4)).end).toBe('2026-10-04');
    expect(monthRange('2024-02', new Date(2026, 9, 4)).end).toBe('2024-02-29');
    expect(monthRange('2026-09', new Date(2026, 9, 4)).partial).toBe(false);
  });
  it('rejects future and malformed months', () => {
    throws(() => monthRange('2026-11', new Date(2026, 9, 4)));
    throws(() => monthRange('2026-13', new Date(2026, 9, 4)));
  });
});
