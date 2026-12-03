const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const wholeCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** $2.3M, $875K, $12M: the mockup's style for premiums and targets. */
export function formatCompactCurrency(value: number): string {
  return compactCurrency.format(value);
}

/** $1,150,000: full amounts in tables with totals. */
export function formatCurrency(value: number): string {
  return wholeCurrency.format(value);
}

/** 48.2% / 12%: one decimal only when it carries information. */
export function formatPercent(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

export type LossRatioTone = 'good' | 'watch' | 'poor';

/**
 * Colour band for a loss ratio badge. The mockup colours 22–32% green, 38–58% yellow and 67–78%
 * red without stating thresholds; these bounds are the simplest rule consistent with all of them.
 */
export function lossRatioTone(percent: number): LossRatioTone {
  if (percent < 35) return 'good';
  if (percent < 65) return 'watch';
  return 'poor';
}
