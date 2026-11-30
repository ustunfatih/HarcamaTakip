import { parseLocalDate } from '../../utils/dates';

const amounts = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 3 });
const dates = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' });

export const formatLabMoney = (amount: number, symbol: string) =>
  (amount < 0 ? '−' : '') + symbol + (/\p{L}$/u.test(symbol) ? ' ' : '') + amounts.format(Math.abs(amount));

export const formatLabRange = (start: string, end: string) => {
  const first = dates.format(parseLocalDate(start));
  const last = dates.format(parseLocalDate(end));
  return first === last ? first : first + ' – ' + last;
};
