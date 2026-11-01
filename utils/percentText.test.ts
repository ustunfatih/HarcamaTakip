import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { percentPossessive, possessiveSuffix } from './percentText';

describe('Turkish percent suffix', () => {
  it('follows the spoken last digit', () => {
    const expected = ["'i", "'si", "'ü", "'ü", "'i", "'sı", "'si", "'i", "'u"];
    expected.forEach((suffix, index) => expect(possessiveSuffix(index + 1)).toBe(suffix));
  });

  it('follows the spoken tens', () => {
    const expected = ["'u", "'si", "'u", "'ı", "'si", "'ı", "'i", "'i", "'ı"];
    expected.forEach((suffix, index) => expect(possessiveSuffix((index + 1) * 10)).toBe(suffix));
  });

  it('handles zero, hundreds and thousands', () => {
    expect(possessiveSuffix(0)).toBe("'ı");
    expect(possessiveSuffix(100)).toBe("'ü");
    expect(possessiveSuffix(300)).toBe("'ü");
    expect(possessiveSuffix(1000)).toBe("'i");
    expect(possessiveSuffix(2000000)).toBe("'u");
  });

  it('reads the last non-zero part of larger numbers', () => {
    expect(percentPossessive(310)).toBe("%310'u");
    expect(percentPossessive(242)).toBe("%242'si");
    expect(percentPossessive(74)).toBe("%74'ü");
    expect(percentPossessive(59.6)).toBe("%60'ı");
  });
});
