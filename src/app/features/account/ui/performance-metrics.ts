import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MeterBar } from '../../../shared/charts/meter-bar';
import { CompactCurrencyPipe } from '../../../shared/ui/pipes';
import { WinnabilityMeter } from '../../../shared/ui/winnability-meter/winnability-meter';
import { formatPercent } from '../../../shared/util/format';
import type { ExposureShare } from '../data-access/policy-math';
import type { Account } from '../data-access/models';

@Component({
  selector: 'app-performance-metrics',
  imports: [CompactCurrencyPipe, MeterBar, RouterLink, WinnabilityMeter],
  template: `
    @let a = account();
    <div class="metrics">
      <article class="card metric">
        <h3 class="metric__title">
          Winnability
          <app-winnability-meter [level]="a.winnability" [showLabel]="false" [outlined]="false" />
        </h3>
        <p class="metric__value">{{ a.winnability }}</p>
        <a class="metric__link" [routerLink]="[]" fragment="account-details">
          See all factors <span aria-hidden="true">→</span>
        </a>
      </article>

      <article class="card metric">
        <h3 class="metric__title">Loss Ratio</h3>
        <p class="metric__value">
          {{ a.lossRatio }}% <span class="metric__context">vs {{ a.lossRatioTarget }}% target</span>
        </p>
        <a class="metric__link" [routerLink]="[]" fragment="policies-table">
          View history <span aria-hidden="true">→</span>
        </a>
      </article>

      <article class="card metric">
        <h3 class="metric__title">Premium Growth</h3>
        <p class="metric__value">
          {{ growth() }}
          <span class="metric__context"
            >YoY {{ a.premiumGrowthPct >= 0 ? 'increase' : 'decrease' }}</span
          >
        </p>
        <p class="metric__context">
          {{ a.premium | compactCurrency }} vs {{ a.premiumTarget | compactCurrency }} Target
        </p>
        <a class="metric__link" [routerLink]="[]" fragment="account-details">
          View trend <span aria-hidden="true">→</span>
        </a>
      </article>

      <article class="card metric metric--exposure" [attr.aria-busy]="exposureLoading()">
        <h3 class="metric__title">Exposure Distribution</h3>
        @if (exposureLoading()) {
          <span class="skeleton exposure__skeleton" aria-hidden="true"></span>
        } @else if (exposure().length === 0) {
          <p class="metric__context">No primary policies yet.</p>
        } @else {
          <ul class="exposure" role="list">
            @for (share of exposure(); track share.line) {
              <li class="exposure__row">
                <app-meter-bar [value]="share.share" />
                <span>{{ share.line }}: {{ format(share.share) }}</span>
              </li>
            }
          </ul>
        }
      </article>
    </div>
  `,
  styles: `
    .metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.25fr);
      align-items: start;
      gap: var(--space-4);
    }

    // Each card is a size container: the large figures scale with the card, so they keep the
    // mockup size on wide screens and stop wrapping when four cards share a 1440 px row.
    .metric {
      container-type: inline-size;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      min-height: 15rem;
      border-radius: var(--radius-xl);
    }

    .metric--exposure {
      min-height: 0;
    }

    .metric__title {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      font-size: var(--text-2xl);
    }

    .metric__value {
      font-size: clamp(2.25rem, 17.5cqi, var(--text-display));
      font-weight: var(--weight-light);
      line-height: 1.1;
    }

    .metric__context {
      color: var(--color-text-subtle);
      font-size: clamp(1.125rem, 8cqi, var(--text-2xl));
      font-weight: var(--weight-light);
    }

    .metric__link {
      margin-block-start: auto;
    }

    // Rows share the list's columns (subgrid), so every bar has the same length whatever the
    // label width.
    .exposure {
      display: grid;
      grid-template-columns: minmax(6rem, 1fr) auto;
      gap: var(--space-2) var(--space-4);
      margin: 0;
    }

    .exposure__row {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      align-items: center;
      font-size: var(--text-lg);
      white-space: nowrap;
    }

    .exposure__skeleton {
      height: 6rem;
    }

    @media (width < 80rem) {
      .metrics {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (width < 40rem) {
      .metrics {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class PerformanceMetrics {
  readonly account = input.required<Account>();
  readonly exposure = input.required<readonly ExposureShare[]>();
  readonly exposureLoading = input(false);

  protected readonly growth = computed(() => formatPercent(this.account().premiumGrowthPct));

  protected format(share: number): string {
    return formatPercent(Number(share.toFixed(1)));
  }
}
