import { Component, computed, input } from '@angular/core';

export type GaugeTone = 'good' | 'watch' | 'poor';

export interface GaugeZone {
  /** Upper bound of the zone, in the gauge's units. */
  readonly to: number;
  readonly tone: GaugeTone;
}

/**
 * Horizontal bar split into coloured zones, with a target label on top and a pointer under the
 * actual value. The whole gauge is one image for assistive technology, described by `label`.
 */
@Component({
  selector: 'app-bullet-gauge',
  template: `
    <div class="gauge" role="img" [attr.aria-label]="label()">
      <span class="gauge__target" [style.left.%]="targetPosition()" aria-hidden="true">
        {{ targetLabel() }}
        <span class="gauge__target-mark"></span>
      </span>
      <span class="gauge__track" aria-hidden="true">
        @for (zone of zoneWidths(); track $index) {
          <span
            class="gauge__zone"
            [class]="'gauge__zone--' + zone.tone"
            [style.width.%]="zone.width"
          ></span>
        }
        <span class="gauge__value" [style.left.%]="valuePosition()">{{ valueLabel() }}</span>
      </span>
      <span class="gauge__pointer" [style.left.%]="valuePosition()" aria-hidden="true">
        <span class="gauge__pointer-mark"></span>
        <span class="gauge__caption" [class.gauge__caption--good]="captionGood()">{{
          caption()
        }}</span>
      </span>
    </div>
  `,
  styleUrl: './bullet-gauge.scss',
})
export class BulletGauge {
  readonly min = input(0);
  readonly max = input(100);
  readonly value = input.required<number>();
  readonly target = input.required<number>();
  readonly zones = input.required<readonly GaugeZone[]>();
  readonly valueLabel = input.required<string>();
  readonly targetLabel = input.required<string>();
  readonly caption = input('');
  readonly captionGood = input(true);
  /** Full text alternative, e.g. "Loss ratio 48.2%, target 55%, 6.8 points better than target". */
  readonly label = input.required<string>();

  protected readonly valuePosition = computed(() => this.position(this.value()));
  protected readonly targetPosition = computed(() => this.position(this.target()));
  protected readonly zoneWidths = computed(() => {
    let from = this.min();
    return this.zones().map((zone) => {
      const width = this.position(zone.to) - this.position(from);
      from = zone.to;
      return { tone: zone.tone, width };
    });
  });

  private position(value: number): number {
    const span = this.max() - this.min();
    return Math.min(100, Math.max(0, ((value - this.min()) / span) * 100));
  }
}
