import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { pickComparisonPoint } from './comparison';

const points = [
  { index: 1, label: '1', current: 10, previous: 8 },
  { index: 2, label: '2', current: 20, previous: 18 },
  { index: 3, label: '3', current: 30, previous: 28 },
  { index: 4, label: '4', current: null, previous: 40 },
];

describe('pickComparisonPoint', () => {
  it('uses the last point that has current data', () => {
    expect(pickComparisonPoint(points)?.index).toBe(3);
  });

  it('caps the comparison at the days both periods cover', () => {
    expect(pickComparisonPoint(points, 2)?.index).toBe(2);
  });

  it('returns undefined without usable points', () => {
    expect(pickComparisonPoint([])).toBe(undefined);
    expect(pickComparisonPoint(undefined)).toBe(undefined);
  });
});
