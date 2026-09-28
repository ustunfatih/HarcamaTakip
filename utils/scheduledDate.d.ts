export type CalendarDateParts = {
  year: number;
  month: number;
  day: number;
};

export function parseCalendarDateKey(value: string): CalendarDateParts | null;
export function localDateKey(date: Date): string | null;
export function addCalendarDays(dateKey: string, days: number): string | null;
export function advanceScheduledDate(dateKey: string, frequency: string, anchorDay: number): string | null;
