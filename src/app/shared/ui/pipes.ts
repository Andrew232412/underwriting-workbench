import { Pipe, type PipeTransform } from '@angular/core';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../util/format';

/** `{{ 2300000 | compactCurrency }}` → $2.3M */
@Pipe({ name: 'compactCurrency' })
export class CompactCurrencyPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '—' : formatCompactCurrency(value);
  }
}

/** `{{ 1150000 | usd }}` → $1,150,000 */
@Pipe({ name: 'usd' })
export class UsdPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '—' : formatCurrency(value);
  }
}

/** `{{ 48.2 | percent1 }}` → 48.2% */
@Pipe({ name: 'percent1' })
export class Percent1Pipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? 'N/A' : formatPercent(value);
  }
}
