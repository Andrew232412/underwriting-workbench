import { Component, computed, input, output } from '@angular/core';
import type { Loadable } from '../../../../core/api/loadable';
import { CompactCurrencyPipe } from '../../../../shared/ui/pipes';
import { StateMessage } from '../../../../shared/ui/state-message/state-message';
import { formatCompactCurrency, formatPercent } from '../../../../shared/util/format';
import type { ProgressView } from '../../data-access/insights.store';
import type { PortfolioGoals } from '../../data-access/models';
import { BulletGauge, type GaugeZone } from './bullet-gauge';

@Component({
  selector: 'app-portfolio-goals',
  imports: [BulletGauge, CompactCurrencyPipe, StateMessage],
  templateUrl: './portfolio-goals.html',
  styleUrl: './portfolio-goals.scss',
})
export class PortfolioGoalsCard {
  readonly goals = input.required<Loadable<PortfolioGoals>>();
  readonly lossRatioDelta = input.required<{ label: string; good: boolean } | null>();
  readonly retentionOnTarget = input.required<boolean | null>();
  readonly newBusiness = input.required<ProgressView | null>();
  readonly annualGwp = input.required<ProgressView | null>();
  readonly retry = output();

  protected readonly value = computed(() => {
    const goals = this.goals();
    return goals.status === 'success' ? goals.value : null;
  });

  /** Under target is good; up to 10 points over is a warning; beyond that is poor. */
  protected readonly lossRatioZones = computed<readonly GaugeZone[]>(() => {
    const target = this.value()?.lossRatio.target ?? 55;
    return [
      { to: target, tone: 'good' },
      { to: target + 10, tone: 'watch' },
      { to: 100, tone: 'poor' },
    ];
  });

  /** The target band is green, a band either side is a warning, far below is poor. */
  protected readonly retentionZones = computed<readonly GaugeZone[]>(() => {
    const band = this.value()?.renewalRetention ?? { targetMin: 85, targetMax: 90 };
    return [
      // Mockup proportions on a 60–100 scale: a short red zone, then amber up to the band.
      { to: band.targetMin - 18, tone: 'poor' },
      { to: band.targetMin, tone: 'watch' },
      { to: band.targetMax, tone: 'good' },
      { to: 100, tone: 'watch' },
    ];
  });

  protected readonly lossRatioLabel = computed(() => {
    const goals = this.value();
    const delta = this.lossRatioDelta();
    if (!goals || !delta) return '';
    return `Portfolio loss ratio ${formatPercent(goals.lossRatio.actual)}, target ${formatPercent(goals.lossRatio.target)}, ${delta.label} versus target, ${delta.good ? 'good' : 'above target'}.`;
  });

  protected readonly retentionLabel = computed(() => {
    const retention = this.value()?.renewalRetention;
    if (!retention) return '';
    return `Renewal retention ${formatPercent(retention.actual)}, target ${retention.targetMin} to ${retention.targetMax}%, ${this.retentionOnTarget() ? 'on target' : 'off target'}.`;
  });

  protected progressLabel(name: string, view: ProgressView): string {
    return `${name}: ${formatCompactCurrency(view.actual)} of ${formatCompactCurrency(view.target)}, ${view.percent}%.`;
  }
}
