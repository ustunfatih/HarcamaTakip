/** Shared money formatting for the redesigned mobile ledger. */
import { getCurrencySymbol } from '../../../utils';

export const formatWholeCurrency = (value: number, symbol = getCurrencySymbol()) =>
  `${symbol}${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

export const formatCompactCurrency = (value: number, symbol = getCurrencySymbol()) => {
  if (Math.abs(value) >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${symbol}${(value / 1_000).toFixed(1)}k`;
  return `${symbol}${Math.round(value)}`;
};
