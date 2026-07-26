/** Shared money formatting for the redesigned mobile ledger. */

export const formatWholeCurrency = (value: number) =>
  `₺${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

export const formatCompactCurrency = (value: number) => {
  if (Math.abs(value) >= 1_000_000) return `₺${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `₺${(value / 1_000).toFixed(1)}k`;
  return `₺${Math.round(value)}`;
};
