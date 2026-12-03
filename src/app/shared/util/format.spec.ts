import { formatCompactCurrency, formatCurrency, formatPercent, lossRatioTone } from './format';

describe('formatting helpers', () => {
  it.each([
    [2_300_000, '$2.3M'],
    [875_000, '$875K'],
    [12_000_000, '$12M'],
    [28_400_000, '$28.4M'],
    [950, '$950'],
  ])('formats %d compactly as %s', (value, expected) => {
    expect(formatCompactCurrency(value)).toBe(expected);
  });

  it('formats full currency amounts and percents', () => {
    expect(formatCurrency(1_150_000)).toBe('$1,150,000');
    expect(formatPercent(48.2)).toBe('48.2%');
    expect(formatPercent(12)).toBe('12%');
  });

  it.each([
    [22, 'good'],
    [34.9, 'good'],
    [38, 'watch'],
    [58.3, 'watch'],
    [65, 'poor'],
    [78, 'poor'],
  ] as const)('classifies a %d%% loss ratio as %s', (value, tone) => {
    expect(lossRatioTone(value)).toBe(tone);
  });
});
