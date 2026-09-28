const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const daysInMonth = (year, month) => {
  if (month !== 2) return DAYS_IN_MONTH[month - 1];
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return isLeapYear ? 29 : 28;
};

/**
 * Parse a YYYY-MM-DD calendar key without interpreting it in the machine's
 * timezone. Invalid or normalized dates (such as February 30) return null.
 * @param {string} value
 * @returns {{ year: number, month: number, day: number } | null}
 */
export const parseCalendarDateKey = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
};

/**
 * Format a Date as the local calendar day, for values such as today and a
 * locally computed report horizon.
 * @param {Date} date
 * @returns {string | null}
 */
export const localDateKey = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Add whole calendar days to a date key in UTC, keeping the result independent
 * of local daylight-saving transitions.
 * @param {string} dateKey
 * @param {number} days
 * @returns {string | null}
 */
export const addCalendarDays = (dateKey, days) => {
  const parts = parseCalendarDateKey(dateKey);
  if (!parts || !Number.isInteger(days)) return null;

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day + days);
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
};

/**
 * Advance a recurring scheduled date. Month and year recurrences retain the
 * original anchor day and clamp to the destination month's final day.
 * @param {string} dateKey
 * @param {string} frequency
 * @param {number} anchorDay
 * @returns {string | null}
 */
export const advanceScheduledDate = (dateKey, frequency, anchorDay) => {
  const parts = parseCalendarDateKey(dateKey);
  if (!parts) return null;

  const dayIntervals = {
    daily: 1,
    weekly: 7,
    everyOtherWeek: 14,
    twiceAMonth: 15,
    every4Weeks: 28,
  };
  const dayInterval = dayIntervals[frequency];
  if (dayInterval) return addCalendarDays(dateKey, dayInterval);

  const monthIntervals = {
    monthly: 1,
    everyOtherMonth: 2,
    every3Months: 3,
    every4Months: 4,
    twiceAYear: 6,
    yearly: 12,
    everyOtherYear: 24,
  };
  const monthInterval = monthIntervals[frequency] ?? 1;
  const targetMonthIndex = parts.year * 12 + parts.month - 1 + monthInterval;
  const targetYear = Math.floor(targetMonthIndex / 12);
  const targetMonth = targetMonthIndex - targetYear * 12 + 1;
  const day = Math.min(anchorDay, daysInMonth(targetYear, targetMonth));

  return `${String(targetYear).padStart(4, '0')}-${String(targetMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};
