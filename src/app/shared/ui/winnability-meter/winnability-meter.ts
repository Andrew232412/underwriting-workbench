import { Component, computed, input } from '@angular/core';

export type WinnabilityLevel = 'Very Strong' | 'Strong' | 'Medium' | 'Weak';

const FILLED_DOTS: Readonly<Record<WinnabilityLevel, number>> = {
  'Very Strong': 4,
  Strong: 3,
  Medium: 2,
  Weak: 1,
};

/**
 * Four dots plus the level name. The number of filled dots encodes the level (the mockup fills
 * all four for every level, which makes the dots meaningless).
 */
@Component({
  selector: 'app-winnability-meter',
  template: `
    <span class="dots" aria-hidden="true">
      @for (dot of dots(); track $index) {
        <span class="dot" [class.dot--on]="dot"></span>
      }
    </span>
    @if (showLabel()) {
      <span class="label">{{ level() }}</span>
    } @else {
      <span class="visually-hidden">Winnability: {{ level() }}</span>
    }
  `,
  host: { class: 'winnability', '[class.winnability--outlined]': 'outlined()' },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      white-space: nowrap;
    }

    :host(.winnability--outlined) {
      padding: 0.125rem var(--space-3) 0.125rem var(--space-2);
      border: 1px solid var(--color-primary);
      border-radius: var(--radius-pill);
    }

    .dots {
      display: inline-flex;
      gap: 0.25rem;
    }

    .dot {
      width: 0.625rem;
      height: 0.625rem;
      border-radius: 50%;
      background: var(--color-border-strong);
    }

    .dot--on {
      background: var(--color-primary);
    }

    .label {
      color: var(--color-primary-text);
      font-size: var(--text-sm);
    }
  `,
})
export class WinnabilityMeter {
  readonly level = input.required<WinnabilityLevel>();
  readonly showLabel = input(true);
  readonly outlined = input(true);

  protected readonly dots = computed(() =>
    Array.from({ length: 4 }, (_, i) => i < FILLED_DOTS[this.level()]),
  );
}
