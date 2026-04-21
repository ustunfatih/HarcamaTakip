import { describe, it, expect } from '../../../scripts/vitest-lite.cjs';
import {
  xCoord,
  yCoord,
  getDayFromSvgX,
  getCapDay,
  CHART_W,
  CHART_H,
  CHART_PAD,
  CHART_TOTAL_DAYS,
} from './kumulatifUtils';

declare const require: any;

// ── xCoord ────────────────────────────────────────────────────────────────────

describe('xCoord', () => {
  it('places day 1 at the left edge (PAD.l)', () => {
    expect(xCoord(1)).toBe(CHART_PAD.l);
  });

  it('places day 31 at the right edge (W - PAD.r)', () => {
    expect(xCoord(CHART_TOTAL_DAYS)).toBe(CHART_W - CHART_PAD.r);
  });

  it('places day 16 at the exact midpoint of the chart area', () => {
    const expected = CHART_PAD.l + 0.5 * (CHART_W - CHART_PAD.l - CHART_PAD.r);
    expect(xCoord(16)).toBe(expected);
  });
});

// ── yCoord ────────────────────────────────────────────────────────────────────

describe('yCoord', () => {
  it('places the maximum value at the top of the chart (PAD.t)', () => {
    expect(yCoord(1000, 1000)).toBe(CHART_PAD.t);
  });

  it('places zero at the bottom of the chart (H - PAD.b)', () => {
    expect(yCoord(0, 1000)).toBe(CHART_H - CHART_PAD.b);
  });

  it('places half the max value at the vertical midpoint', () => {
    const expected = CHART_PAD.t + (CHART_H - CHART_PAD.t - CHART_PAD.b) / 2;
    expect(yCoord(500, 1000)).toBe(expected);
  });
});

// ── getDayFromSvgX ────────────────────────────────────────────────────────────

describe('getDayFromSvgX', () => {
  it('returns 1 at the left chart edge', () => {
    expect(getDayFromSvgX(CHART_PAD.l)).toBe(1);
  });

  it('returns 31 at the right chart edge', () => {
    expect(getDayFromSvgX(CHART_W - CHART_PAD.r)).toBe(CHART_TOTAL_DAYS);
  });

  it('clamps to 1 when x is left of the chart area', () => {
    expect(getDayFromSvgX(0)).toBe(1);
  });

  it('clamps to 31 when x is right of the chart area', () => {
    expect(getDayFromSvgX(CHART_W)).toBe(CHART_TOTAL_DAYS);
  });
});

// ── xCoord / getDayFromSvgX roundtrip ─────────────────────────────────────────

describe('xCoord / getDayFromSvgX roundtrip', () => {
  const days = [1, 5, 10, 15, 16, 20, 25, 30, 31];
  days.forEach((day) => {
    it(`roundtrips day ${day} correctly`, () => {
      expect(getDayFromSvgX(xCoord(day))).toBe(day);
    });
  });
});

// ── getCapDay ─────────────────────────────────────────────────────────────────

describe('getCapDay', () => {
  it('returns today\'s day-of-month for an ongoing period', () => {
    const today = new Date(2026, 3, 21); // April 21 (local time)
    expect(getCapDay('2026-04-01', '2026-04-30', today)).toBe(21);
  });

  it('returns 31 for a completed past period', () => {
    const today = new Date(2026, 3, 21); // April 21
    expect(getCapDay('2026-03-01', '2026-03-31', today)).toBe(31);
  });

  it('returns 31 for a future period', () => {
    const today = new Date(2026, 3, 21); // April 21
    expect(getCapDay('2026-05-01', '2026-05-31', today)).toBe(31);
  });

  it('returns 1 when today is exactly the start of the period', () => {
    const today = new Date(2026, 3, 1); // April 1
    expect(getCapDay('2026-04-01', '2026-04-30', today)).toBe(1);
  });

  it('returns today\'s day when today is exactly the end of the period', () => {
    const today = new Date(2026, 3, 30); // April 30
    expect(getCapDay('2026-04-01', '2026-04-30', today)).toBe(30);
  });

  it('falls back to real Date when no today arg is provided', () => {
    const result = getCapDay('1970-01-01', '2099-12-31');
    expect(result >= 1).toBeTruthy();
    expect(result <= 31).toBeTruthy();
  });
});
