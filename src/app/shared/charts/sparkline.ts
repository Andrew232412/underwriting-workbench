import { Component, computed, input } from '@angular/core';
import { type SeriesPoint, linePath, plotPoints } from './sparkline-geometry';

const VIEW_WIDTH = 300;
const VIEW_HEIGHT = 64;

/**
 * Small line chart with labels underneath. One image for assistive technology: the label lists
 * every value, so nothing is conveyed by the line alone.
 */
@Component({
  selector: 'app-sparkline',
  template: `
    <figure class="sparkline" role="img" [attr.aria-label]="description()">
      <svg
        class="sparkline__svg"
        [attr.viewBox]="'0 0 ' + width + ' ' + height"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path class="sparkline__line" [attr.d]="path()" vector-effect="non-scaling-stroke" />
      </svg>
      <div class="sparkline__labels" aria-hidden="true">
        @for (point of series(); track point.label) {
          <span>{{ point.label }}</span>
        }
      </div>
    </figure>
  `,
  styles: `
    .sparkline {
      margin: 0;
    }

    .sparkline__svg {
      width: 100%;
      height: 4rem;
      overflow: visible;
    }

    .sparkline__line {
      fill: none;
      stroke: var(--color-primary);
      stroke-width: 3;
      stroke-linejoin: round;
      stroke-linecap: round;
    }

    .sparkline__labels {
      display: flex;
      justify-content: space-between;
      margin-block-start: var(--space-2);
      color: var(--color-text-muted);
      font-size: var(--text-sm);
    }
  `,
})
export class Sparkline {
  readonly series = input.required<readonly SeriesPoint[]>();
  /** Prefix for the text alternative, e.g. "Winnability score". */
  readonly label = input.required<string>();
  readonly unit = input('');

  protected readonly width = VIEW_WIDTH;
  protected readonly height = VIEW_HEIGHT;

  protected readonly path = computed(() =>
    linePath(plotPoints(this.series(), { width: VIEW_WIDTH, height: VIEW_HEIGHT, padding: 4 })),
  );

  protected readonly description = computed(
    () =>
      `${this.label()}: ${this.series()
        .map((p) => `${p.label} ${p.value}${this.unit()}`)
        .join(', ')}`,
  );
}
