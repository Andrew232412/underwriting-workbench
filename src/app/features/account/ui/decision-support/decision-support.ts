import { Tab, TabList, TabPanel, Tabs } from '@angular/aria/tabs';
import { Component, computed, input, output, signal } from '@angular/core';
import type { Loadable } from '../../../../core/api/loadable';
import { MeterBar } from '../../../../shared/charts/meter-bar';
import { Sparkline } from '../../../../shared/charts/sparkline';
import { Icon, type IconName } from '../../../../shared/ui/icon/icon';
import { StateMessage } from '../../../../shared/ui/state-message/state-message';
import { WinnabilityMeter } from '../../../../shared/ui/winnability-meter/winnability-meter';
import type {
  Account,
  Recommendation,
  Winnability,
  WinnabilityFactor,
} from '../../data-access/models';

interface Section {
  readonly value: string;
  readonly label: string;
  readonly group: 'decision' | 'risk' | 'documents';
}

interface FactorColumn {
  readonly title: string;
  readonly icon: IconName;
  readonly tone: 'success' | 'warning';
  readonly sign: '+' | '-';
  readonly items: readonly WinnabilityFactor[];
}

const SECTIONS: readonly Section[] = [
  { value: 'winnability', label: 'Winnability', group: 'decision' },
  { value: 'exposure', label: 'Exposure Review & Suggested Coverage', group: 'decision' },
  { value: 'strategy', label: 'Portfolio Strategy Alignment', group: 'decision' },
  { value: 'brokers', label: 'Broker Analytics', group: 'decision' },
  { value: 'risk', label: 'Risk Assessment', group: 'risk' },
  { value: 'documents', label: 'Documents and Compliance', group: 'documents' },
];

@Component({
  selector: 'app-decision-support',
  imports: [
    Icon,
    MeterBar,
    Sparkline,
    StateMessage,
    Tab,
    TabList,
    TabPanel,
    Tabs,
    WinnabilityMeter,
  ],
  templateUrl: './decision-support.html',
  styleUrl: './decision-support.scss',
})
export class DecisionSupport {
  readonly counts = input.required<Account['sectionCounts']>();
  readonly winnability = input.required<Loadable<Winnability>>();
  readonly recommendations = input.required<readonly Recommendation[]>();
  readonly recommendationsStatus = input.required<'loading' | 'success' | 'error'>();
  readonly canApply = input(false);

  readonly apply = output<Recommendation>();
  readonly retryWinnability = output();
  readonly retryRecommendations = output();

  protected readonly sections = SECTIONS;
  protected readonly selected = signal('winnability');

  protected readonly data = computed(() => {
    const w = this.winnability();
    return w.status === 'success' ? w.value : null;
  });
  protected readonly factorColumns = computed<readonly FactorColumn[]>(() => [
    {
      title: 'Increasing Winnability',
      icon: 'arrow-up-circle',
      tone: 'success',
      sign: '+',
      items: this.factors('increasing'),
    },
    {
      title: 'Decreasing Winnability',
      icon: 'arrow-down-circle',
      tone: 'warning',
      sign: '-',
      items: this.factors('decreasing'),
    },
  ]);
  protected readonly maxImpact = computed(() =>
    Math.max(1, ...(this.data()?.factors.map((f) => f.impact) ?? [])),
  );
  protected readonly trend = computed(
    () => this.data()?.history.map((h) => ({ label: h.label, value: h.score })) ?? [],
  );

  protected countFor(section: Section): number | null {
    if (section.group === 'risk') return this.counts().riskAssessment;
    if (section.group === 'documents') return this.counts().documentsAndCompliance;
    return null;
  }

  protected onSelect(value: string | undefined): void {
    if (value) this.selected.set(value);
  }

  private factors(direction: WinnabilityFactor['direction']): WinnabilityFactor[] {
    return (this.data()?.factors ?? [])
      .filter((f) => f.direction === direction)
      .sort((a, b) => b.impact - a.impact);
  }
}
