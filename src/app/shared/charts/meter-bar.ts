import { Component, input } from '@angular/core';

/**
 * A horizontal bar showing a 0–100 value. Decorative: the value is always printed next to it by
 * the parent, so the bar itself is hidden from assistive technology.
 */
@Component({
  selector: 'app-meter-bar',
  template: `<span class="meter__fill" [style.width.%]="clamp(value())"></span>`,
  host: {
    class: 'meter',
    'aria-hidden': 'true',
    '[class.meter--success]': "tone() === 'success'",
    '[class.meter--warning]': "tone() === 'warning'",
    '[class.meter--track]': 'track()',
  },
  styles: `
    :host {
      display: block;
      height: 1.375rem;
      overflow: hidden;
      border-radius: var(--radius-sm);
    }

    :host(.meter--track) {
      background: var(--color-border-strong);
    }

    .meter__fill {
      display: block;
      height: 100%;
      border-radius: var(--radius-sm);
      background: linear-gradient(90deg, var(--color-primary-deep), var(--color-primary));
    }

    :host(.meter--success) .meter__fill {
      background: linear-gradient(90deg, transparent, var(--color-success));
    }

    :host(.meter--warning) .meter__fill {
      background: linear-gradient(90deg, transparent, var(--color-warning));
    }
  `,
})
export class MeterBar {
  /** 0–100 */
  readonly value = input.required<number>();
  readonly tone = input<'primary' | 'success' | 'warning'>('primary');
  /** Show the empty part of the bar. */
  readonly track = input(true);

  protected clamp(value: number): number {
    return Math.max(0, Math.min(100, value));
  }
}
